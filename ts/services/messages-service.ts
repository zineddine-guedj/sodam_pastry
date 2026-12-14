(function () {
  const key = window.SodamConstants.keys.messages;
  function create(message: ContactMessageInput) {
    const record: ContactMessage = { ...message, id: `MSG-${Date.now()}`, createdAt: new Date().toISOString() };
    const saved = window.SodamStorage.read<ContactMessage[]>(key, []);
    window.SodamStorage.write(key, [record, ...(Array.isArray(saved) ? saved : [])]);
    return record;
  }
  window.MessagesStore = { create };
})();
