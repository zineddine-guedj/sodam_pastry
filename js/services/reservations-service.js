"use strict";
/* Browser-only reservation storage for the prototype. */
(function () {
    const KEY = window.SodamConstants.keys.reservations;
    function all() {
        const value = window.SodamStorage.read(KEY, []);
        return Array.isArray(value) ? value : [];
    }
    function saveAll(items) { return window.SodamStorage.write(KEY, items); }
    function create(record) {
        const items = all();
        let id;
        do {
            id = window.SodamFormat.reference();
        } while (items.some(item => item.id === id));
        const item = { ...record, id, status: 'new', createdAt: new Date().toISOString() };
        items.unshift(item);
        saveAll(items);
        return item;
    }
    function update(id, changes) {
        const items = all();
        const index = items.findIndex(item => item.id === id);
        const existing = items[index];
        if (!existing)
            return null;
        const updated = { ...existing, ...changes, updatedAt: new Date().toISOString() };
        items[index] = updated;
        saveAll(items);
        return updated;
    }
    function find(id) { return all().find(item => item.id === id) || null; }
    function remove(ids) { saveAll(all().filter(item => !ids.includes(item.id))); }
    // Only sees reservations made in this browser. The backend has to answer this for all customers.
    function fullDays() {
        const orders = new Map();
        all().forEach(item => {
            if (item.date && item.status !== 'cancelled')
                orders.set(item.date, (orders.get(item.date) || 0) + 1);
        });
        const limit = window.SodamConfig.get('dailyLimit');
        return new Set([...orders].filter(([, count]) => count >= limit).map(([date]) => date));
    }
    window.ReservationsStore = { all, create, update, find, remove, saveAll, fullDays, key: KEY };
})();
