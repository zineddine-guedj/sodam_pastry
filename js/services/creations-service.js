"use strict";
/* Browser-only creation storage for the prototype. Replace with an API/database for shared publishing. */
(function () {
    const KEY = window.SodamConstants.keys.creations;
    function all() {
        const items = window.SodamStorage.read(KEY, []);
        return Array.isArray(items) ? items : [];
    }
    function save(items) {
        try {
            window.SodamStorage.write(KEY, items);
        }
        catch (error) {
            throw new Error('Could not save. The browser storage is full; use fewer or smaller photos.');
        }
    }
    const maxSignatures = 3;
    function published() {
        return all().filter(item => item.status === 'published').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }
    function signatures() {
        const items = published();
        const chosen = items.filter(item => item.signature);
        return (chosen.length ? chosen : items).slice(0, maxSignatures);
    }
    function upsert(creation) {
        const items = all();
        const index = items.findIndex(item => item.id === creation.id);
        if (index === -1)
            items.unshift(creation);
        else
            items[index] = creation;
        save(items);
    }
    function remove(id) { save(all().filter(item => item.id !== id)); }
    function find(id) { return all().find(item => item.id === id) || null; }
    function slugify(value) {
        return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `creation-${Date.now()}`;
    }
    window.CreationsStore = { all, published, signatures, maxSignatures, upsert, remove, find, slugify, key: KEY };
})();
