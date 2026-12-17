export const validId = value => Number.isSafeInteger(value) && value > 0;

export function contextFrom(event, parent, origin) {
  if (event.source !== parent || event.origin !== origin) return;
  let message = event.data;
  if (typeof message === 'string') {
    try { message = JSON.parse(message); } catch { return; }
  }
  if (message?.event !== 'appContext') return;
  const { conversation, contact, currentAgent } = message.data ?? {};
  const sender = conversation?.meta?.sender;
  if (!validId(conversation?.id) || !validId(currentAgent?.id) ||
      !validId(contact?.id ?? sender?.id) ||
      (contact?.id && sender?.id && contact.id !== sender.id)) return null;

  return { conversation, contact: contact ?? sender, currentAgent };
}

export function identifiers({ conversation, contact, currentAgent }) {
  return { conversationId: conversation.id, accountId: conversation.account_id,
    contactId: contact.id, agentId: currentAgent.id };
}

export function summary(conversation, contact, agent) {
  return {
    id: conversation.id, status: conversation.status, name: contact.name,
    phone: contact.phone_number, email: contact.email, agent: agent.name,
    channel: conversation.meta?.channel,
  };
}
