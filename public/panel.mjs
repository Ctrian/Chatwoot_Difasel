import { contextFrom, identifiers, summary } from './context.mjs';

const $ = selector => document.querySelector(selector);
const notice = $('#notice');
const form = $('form');
const section = $('section');
let context, config, revision = 0, timeout;

function clear(message) {
  clearTimeout(timeout);
  revision++;
  context = undefined;
  section.hidden = true;
  for (const field of section.querySelectorAll('[id]')) field.textContent = '';
  notice.hidden = false;
  notice.textContent = message;
  form.hidden = true;
  form.reset();
}

function display(data) {
  const name = data.name || 'Sin nombre';
  $('#avatar').textContent = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  $('#name').textContent = name;
  $('#phone').textContent = data.phone || 'Sin registrar';
  $('#email').textContent = data.email || 'Sin registrar';
  $('#conversation').textContent = 'Conversación #' + data.id;
  $('#status').textContent = ({ open: 'Abierta', pending: 'Pendiente', resolved: 'Resuelta', snoozed: 'Pospuesta' })[data.status] || 'Sin estado';
  $('#agent').textContent = data.agent || 'Sin nombre';
  $('#channel').textContent = data.channel === 'Channel::WebWidget' ? 'Chat web' : data.channel?.replace(/^Channel::/, '') || 'Sin canal';
  notice.hidden = true;
  section.hidden = false;
}

async function post(path, body = {}) {
  return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
}

async function receive(event) {
  const next = contextFrom(event, window.parent, config.origin);
  if (next === undefined) return;
  if (!next) return clear('Selecciona una conversación con contacto y agente.');
  clear('Verificando la conversación…');
  context = identifiers(next);
  if (config.demo) return display(summary(next.conversation, next.contact, next.currentAgent));
  const current = revision;
  try {
    const response = await post('/context', context);
    const data = await response.json();
    if (current !== revision) return;
    $('#logout').hidden = response.status === 401;
    if (response.status === 401) {
      form.hidden = false;
      notice.textContent = 'Acceso reservado al agente piloto.';
    } else if (response.status === 403) {
      clear('No se pudo validar el agente, la cuenta o el contacto en Chatwoot.');
    } else if (!response.ok) {
      clear('Chatwoot no está disponible. Vuelve a intentarlo.');
    } else {
      display(data);
      timeout = setTimeout(refresh, 300000);
    }
  } catch {
    if (current === revision) clear('No se pudo conectar con el servidor.');
  }
}

function refresh() {
  clear('Esperando el contexto de Chatwoot…');
  if (window.parent === window) return clear('Abre esta pestaña desde una conversación de Chatwoot.');
  window.parent.postMessage('chatwoot-dashboard-app:fetch-info', config.origin);
  timeout = setTimeout(() => clear('Sin respuesta. Comprueba el origen de Chatwoot y vuelve a intentar.'), 8000);
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const current = revision;
  const code = $('#code').value;
  form.reset();
  try {
    const response = await post('/login', { code });
    if (response.ok) return refresh();
    if (current === revision) notice.textContent = 'Acceso denegado. Revisa el código del piloto.';
  } catch {
    if (current === revision) notice.textContent = 'No se pudo iniciar sesión.';
  }
});

$('#logout').addEventListener('click', async () => {
  clear('Cerrando sesión…');
  try {
    const response = await post('/logout');
    if (!response.ok && response.status !== 401) throw Error();
    $('#logout').hidden = true;
    clear('Sesión cerrada. Pulsa Actualizar datos para volver a entrar.');
  } catch { clear('No se pudo confirmar el cierre. Inténtalo de nuevo.'); }
});

try {
  config = await (await fetch('/config')).json();
  if (config.demo) {
    config.origin = location.origin;
    $('#mode').textContent = 'Demo local';
  }
  window.addEventListener('message', receive);
  $('#refresh').addEventListener('click', refresh);
  refresh();
} catch { clear('Error de configuración. Vuelve a cargar la pestaña.'); }
