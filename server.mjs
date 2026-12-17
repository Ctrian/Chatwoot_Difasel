import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { summary, validId } from './public/context.mjs';

function httpsOrigin(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.origin !== value) throw Error('Se requiere un origen HTTPS sin ruta.');
  return value;
}

export function configuration(env) {
  if (!env.MODE || env.MODE === 'demo') return { demo: true };
  if (env.MODE !== 'pilot') throw Error('MODE debe ser demo o pilot.');
  const account = Number(env.CHATWOOT_ACCOUNT_ID);
  const code = env.PILOT_CODE;
  const token = env.CHATWOOT_API_TOKEN;
  if (!validId(account) || !token?.trim() || !/^[a-f0-9]{64}$/.test(code ?? '')) {
    throw Error('Revisa la cuenta, el token y el código de acceso del piloto.');
  }
  const origin = httpsOrigin(env.CHATWOOT_ORIGIN);
  const app = httpsOrigin(env.APP_ORIGIN);
  if (app === origin) throw Error('Usa un subdominio distinto para el panel.');
  return { demo: false, account, token, code, origin, app };
}

async function verifiedContact(cfg, ids, request) {
  const { agentId, contactId, conversationId, accountId } = ids;
  if (![agentId, contactId, conversationId].every(validId) ||
      (accountId !== undefined && accountId !== cfg.account)) return;
  async function get(path) {
    const response = await request(cfg.origin + '/api/v1/' + path, {
      headers: { api_access_token: cfg.token }, redirect: 'error', signal: AbortSignal.timeout(6000)
    });
    if ([401, 403, 404].includes(response.status)) return;
    if (!response.ok) throw Error('Chatwoot no disponible');
    return response.json();
  }
  const agent = await get('profile');
  if (agent?.id !== agentId) return;
  const conversation = await get('accounts/' + cfg.account + '/conversations/' + conversationId);
  const sender = conversation?.meta?.sender;
  if (conversation?.id !== conversationId || sender?.id !== contactId ||
      (conversation.account_id !== undefined && conversation.account_id !== cfg.account)) return;
  return summary(conversation, sender, agent);
}

export function createApp(cfg, request = fetch) {
  const files = new Map();
  function asset(route, file, mime) {
    files.set(route, [mime + '; charset=utf-8', readFileSync(new URL('./public/' + file, import.meta.url))]);
  }
  asset('/panel', 'panel.html', 'text/html');
  asset('/app.css', 'app.css', 'text/css');
  for (const name of ['context', 'panel']) asset('/' + name + '.mjs', name + '.mjs', 'text/javascript');
  if (cfg.demo) {
    asset('/', 'demo.html', 'text/html');
    asset('/demo.mjs', 'demo.mjs', 'text/javascript');
  }

  // Un único agente piloto. Un nuevo inicio invalida la sesión anterior.
  let session;
  const cookie = '__Host-difasel';
  const lifetime = 1800;
  return createServer(async (req, res) => {
    const parent = cfg.demo ? "'self'" : cfg.origin;
    res.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; frame-ancestors " + parent);
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (status, data = {}) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    if (req.method === 'GET') {
      if (req.url === '/healthz') return send(200, { ok: true });
      if (req.url === '/config') return send(200, { demo: cfg.demo, origin: cfg.origin });
      const file = files.get(req.url);
      if (!file) return send(404);
      res.writeHead(200, { 'Content-Type': file[0] });
      return res.end(file[1]);
    }
    if (cfg.demo || !['/login', '/logout', '/context'].includes(req.url)) return send(404);
    if (req.method !== 'POST' || req.headers.origin !== cfg.app ||
        req.headers['content-type'] !== 'application/json') return send(403);
    let data;
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2048) return send(413);
      }
      data = JSON.parse(body);
      if (!data || typeof data !== 'object') return send(400);
    } catch { return send(400); }

    function setCookie(value, seconds) {
      res.setHeader('Set-Cookie', cookie + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + seconds);
    }
    if (req.url === '/login') {
      if (typeof data.code !== 'string' || !/^[a-f0-9]{64}$/.test(data.code) ||
          !timingSafeEqual(Buffer.from(data.code), Buffer.from(cfg.code))) return send(401);
      session = { key: randomBytes(32).toString('hex'), expires: Date.now() + lifetime * 1000 };
      setCookie(session.key, lifetime);
      return send(200);
    }
    if (!session || session.expires <= Date.now() ||
        !req.headers.cookie?.split(/;\s*/).includes(cookie + '=' + session.key)) return send(401);
    if (req.url === '/logout') {
      session = undefined;
      setCookie('', 0);
      return send(200);
    }
    try {
      const active = session;
      const result = await verifiedContact(cfg, data, request);
      if (session !== active || active.expires <= Date.now()) return send(401);
      return result ? send(200, result) : send(403);
    } catch { return send(502); }
  });
}

if (import.meta.main) {
  const config = configuration(process.env);
  const port = Number(process.env.PORT || 4173);
  const host = config.demo ? '127.0.0.1' : '0.0.0.0';
  createApp(config).listen(port, host, () => {
    console.log(config.demo ? 'Demo en http://127.0.0.1:' + port : 'Piloto en puerto ' + port);
  });
}
