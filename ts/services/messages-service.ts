(function () {
  const key = window.SodamConstants?.keys.messages || 'sodam:messages';
  const storage = window.SodamStorage;
  function all(): ContactMessage[] { const items = storage ? storage.read<ContactMessage[]>(key, []) : []; return Array.isArray(items) ? items : []; }
  function create(message: ContactMessageInput) {
    const record: ContactMessage = { ...message, id: `MSG-${Date.now()}`, createdAt: new Date().toISOString() };
    const messages = all(); messages.unshift(record);
    if (storage) storage.write(key, messages); else localStorage.setItem(key, JSON.stringify(messages));
    return record;
  }
  function remove(id: string) {
    const messages = all().filter(item => item.id !== id);
    if (storage) storage.write(key, messages); else localStorage.setItem(key, JSON.stringify(messages));
  }
  window.MessagesStore = { all, create, remove, key };
})();
