"use strict";
(function () {
    const key = window.SodamConstants.keys.messages;
    function create(message) {
        const record = { ...message, id: `MSG-${Date.now()}`, createdAt: new Date().toISOString() };
        const saved = window.SodamStorage.read(key, []);
        window.SodamStorage.write(key, [record, ...(Array.isArray(saved) ? saved : [])]);
        return record;
    }
    window.MessagesStore = { create };
})();
