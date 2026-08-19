const inbox = [];

class EmailAdapter {
  async send({ to, subject, body, meta }) {
    const message = {
      id: `mail-${Date.now()}`,
      to,
      subject,
      body,
      meta: meta || {},
      sentAt: new Date().toISOString(),
    };
    inbox.unshift(message);
    if (inbox.length > 50) inbox.pop();
    console.log(`[email] to=${to} subject="${subject}"`);
    return message;
  }

  list(limit = 20) {
    return inbox.slice(0, limit);
  }
}

module.exports = new EmailAdapter();
