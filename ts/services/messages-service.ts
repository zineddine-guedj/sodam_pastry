(function () {
  const key = window.SodamConstants.keys.messages;
  function all(): ContactMessage[] {
    const saved = window.SodamStorage.read<ContactMessage[]>(key, []);
    return Array.isArray(saved) ? saved : [];
  }
  function create(message: ContactMessageInput) {
    const record: ContactMessage = { ...message, id: `MSG-${Date.now()}`, createdAt: new Date().toISOString() };
    window.SodamStorage.write(key, [record, ...all()]);
    return record;
  }
  function update(id: string, changes: Partial<ContactMessage>) {
    window.SodamStorage.write(key, all().map(item => (item.id === id ? { ...item, ...changes } : item)));
  }
  function remove(id: string) {
    window.SodamStorage.write(key, all().filter(item => item.id !== id));
  }
  window.MessagesStore = { create, all, update, remove, key };
})();
