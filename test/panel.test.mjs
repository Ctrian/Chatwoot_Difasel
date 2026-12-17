import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { configuration, createApp } from '../server.mjs';
import { contextFrom, identifiers } from '../public/context.mjs';

const env = {
  MODE: 'pilot', CHATWOOT_ACCOUNT_ID: '4', CHATWOOT_ORIGIN: 'https://chat.example.com',
  APP_ORIGIN: 'https://ventas.example.com', CHATWOOT_API_TOKEN: 'test-token', PILOT_CODE: 'a'.repeat(64)
};
const config = configuration(env);
const contact = { id: 8, name: 'Prueba' };
const conversation = { id: 6, account_id: 4, meta: { sender: contact }, messages: ['privado'] };
const currentAgent = { id: 2, name: 'Agente' };
const payload = { event: 'appContext', data: { conversation, contact, currentAgent } };
const ids = { accountId: 4, contactId: 8, agentId: 2, conversationId: 6 };

test('acepta appContext en objeto y JSON y solo extrae identificadores', () => {
  const source = {};
  for (const data of [payload, JSON.stringify(payload)]) {
    assert.deepEqual(identifiers(contextFrom({ data, source, origin: config.origin }, source, config.origin)), ids);
  }
});

test('ignora otra ventana, otro origen y eventos ajenos, limpia el contacto incoherente', () => {
  const event = { data: payload, source: {}, origin: config.origin };
  const read = patch => contextFrom({ ...event, ...patch }, event.source, config.origin);
  assert.equal(read({ source: {} }), undefined);
  assert.equal(read({ origin: 'https://externo.example.com' }), undefined);
  assert.equal(read({ data: 'texto' }), undefined);
  assert.equal(read({ data: { event: 'appContext' } }), null);
  assert.equal(read({ data: { ...payload, data: { ...payload.data, contact: { id: 7 } } } }), null);
});

test('el piloto rechaza secretos ausentes y orígenes inseguros o con rutas', () => {
  for (const patch of [{ PILOT_CODE: '123' }, { CHATWOOT_API_TOKEN: '' }, { CHATWOOT_ORIGIN: 'http://chat.example.com' },
    { APP_ORIGIN: config.origin }, { APP_ORIGIN: config.app + '/panel' }]) {
    assert.throws(() => configuration({ ...env, ...patch }));
  }
});

async function start(t, cfg = config, request = () => { throw Error('sin conexión'); }) {
  const server = createApp(cfg, request);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port;
  const get = path => fetch(url + path);
  const post = (path, data, cookie = '', origin = cfg.app) => fetch(url + path, {
    method: 'POST', headers: { origin, cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  const login = async () => {
    const res = await post('/login', { code: cfg.code });
    assert.equal(res.status, 200);
    const header = res.headers.get('set-cookie');
    assert.match(header, /Secure; HttpOnly; SameSite=Strict/);
    return header.split(';')[0];
  };
  return { get, post, login };
}

test('la demo funciona sin credenciales y no admite el modo piloto', async t => {
  const { get, post } = await start(t, configuration({}));
  assert.equal((await get('/')).status, 200);
  assert.deepEqual(await (await get('/config')).json(), { demo: true });
  assert.equal((await post('/login', {})).status, 404);
});

test('el piloto no expone secretos, archivos privados ni el simulador', async t => {
  const { get } = await start(t);
  for (const path of ['/', '/demo.mjs', '/.env', '/server.mjs']) assert.equal((await get(path)).status, 404);
  assert.deepEqual(await (await get('/config')).json(), { demo: false, origin: config.origin });
  const panel = await get('/panel');
  assert.equal(panel.status, 200);
  assert.ok(panel.headers.get('content-security-policy').includes('frame-ancestors ' + config.origin));
});

test('requiere origen y sesión, invalida sesiones anteriores y permite salir', async t => {
  const { post, login } = await start(t);
  assert.equal((await post('/login', { code: config.code }, '', 'https://otro.example.com')).status, 403);
  assert.equal((await post('/login', { code: 'b'.repeat(64) })).status, 401);
  assert.equal((await post('/context', ids)).status, 401);
  const first = await login();
  const next = await login();
  assert.equal((await post('/context', ids, first)).status, 401);
  assert.equal((await post('/logout', {}, next)).status, 200);
  assert.equal((await post('/context', ids, next)).status, 401);
});

test('solo consulta perfil y conversación, omite mensajes y rechaza datos que no coincidan', async t => {
  const paths = [];
  const { post, login } = await start(t, config, async (url, options) => {
    assert.equal(options.headers.api_access_token, config.token);
    assert.equal(options.redirect, 'error');
    paths.push(url);
    return Response.json(url.endsWith('profile') ? currentAgent : conversation);
  });
  const cookie = await login();
  const response = await post('/context', ids, cookie);
  assert.deepEqual(await response.json(), { name: contact.name, agent: currentAgent.name, id: 6 });
  assert.deepEqual(paths, [config.origin + '/api/v1/profile', config.origin + '/api/v1/accounts/4/conversations/6']);
  for (const patch of [{ accountId: 1 }, { agentId: 9 }, { conversationId: 7 }, { contactId: 9 }, { conversationId: '../' }]) {
    assert.equal((await post('/context', { ...ids, ...patch }, cookie)).status, 403);
  }
});

test('un fallo de Chatwoot no expone detalles del servidor ni datos de la demo', async t => {
  const { post, login } = await start(t);
  const res = await post('/context', ids, await login());
  assert.equal(res.status, 502);
  assert.deepEqual(await res.json(), {});
});
