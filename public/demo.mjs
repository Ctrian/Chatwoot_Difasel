const frame = document.querySelector('iframe');
const select = document.querySelector('select');
const contacts = [
  { id: 22, name: 'Lucía Torres', email: 'lucia@example.com', phone_number: '+1 202 555 0143' },
  { id: 27, name: 'Diego Paredes', email: 'diego@example.org' }
];

function sendContext() {
  const contact = contacts[select.value];
  const data = contact ? {
    conversation: { id: contact.id === 22 ? 1048 : 1052, account_id: 1,
      status: contact.id === 22 ? 'open' : 'pending',
      meta: { channel: 'Channel::WebWidget', sender: contact } },
    contact, currentAgent: { id: 3, name: 'Ana Ruiz' }
  } : {};
  frame.contentWindow.postMessage(JSON.stringify({ event: 'appContext', data }), location.origin);
}

select.addEventListener('change', sendContext);
window.addEventListener('message', event => {
  if (event.origin === location.origin && event.source === frame.contentWindow &&
      event.data === 'chatwoot-dashboard-app:fetch-info') sendContext();
});
frame.addEventListener('load', sendContext);
