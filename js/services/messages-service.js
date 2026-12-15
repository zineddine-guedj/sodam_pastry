"use strict";
(function () {
    const key = window.SodamConstants.keys.messages;
    function all() {
        const saved = window.SodamStorage.read(key, []);
        return Array.isArray(saved) ? saved : [];
    }
    function create(message) {
        const record = { ...message, id: `MSG-${Date.now()}`, createdAt: new Date().toISOString() };
        window.SodamStorage.write(key, [record, ...all()]);
        return record;
    }
    function update(id, changes) {
        window.SodamStorage.write(key, all().map(item => (item.id === id ? { ...item, ...changes } : item)));
    }
    function remove(id) {
        window.SodamStorage.write(key, all().filter(item => item.id !== id));
    }
    window.MessagesStore = { create, all, update, remove, key };
})();
