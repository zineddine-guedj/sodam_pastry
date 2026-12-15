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
    // Three sample creations are added once in each browser, after the creations already there. The owner can
    // change or delete them in the studio; they never come back.
    // Their texts are translated (see check:i18n); a text the owner writes is shown as written.
    const samples = [
        { id: 'fig-and-blackberry-cream-cake', category: 'fruit-cakes', date: '2026-09-28', status: 'published', servings: '',
            title: 'Fig and blackberry cream cake', photo: 'fig-cream-cake.webp',
            description: 'Soft sponge in a ring of whipped cream, heaped with fresh figs, blackberries, grapes, peaches and plums, mint and rose petals.' },
        { id: 'flower-birthday-cake', category: 'custom-cakes', date: '2026-10-12', status: 'published', servings: '',
            title: 'Flower birthday cake', photo: 'flower-birthday-cake.webp',
            description: 'A blush dome cake for an 18th birthday, piped in pinks with cherries and dried raspberries, and dressed with fresh roses and chrysanthemums.' },
        { id: 'fig-and-grape-mini-pavlovas', category: 'pavlova', date: '2026-09-14', status: 'published', servings: '',
            title: 'Fig and grape mini pavlovas', photo: 'fig-mini-pavlovas.webp',
            description: 'Crisp meringue clouds with whipped cream, fresh figs, red grapes, thin apple slices and a little lime zest.' }
    ];
    const SAMPLES_ADDED = window.SodamConstants.keys.samplesAdded;
    if (!window.SodamStorage.read(SAMPLES_ADDED, false)) {
        // A full address, so the photo opens from the site folder and from admin/ alike
        const folder = new URL('../../assets/images/', document.currentScript.src);
        const items = all();
        const missing = samples.filter(sample => !items.some(item => item.id === sample.id)).map(({ photo, ...item }) => ({ ...item, photos: [new URL(photo, folder).href], updatedAt: new Date().toISOString() }));
        try {
            window.SodamStorage.write(KEY, [...items, ...missing]);
            window.SodamStorage.write(SAMPLES_ADDED, true);
        }
        catch { /* storage full: tried again on the next visit */ }
    }
    const { t } = window.SodamI18n;
    /** The title or description to show: a sample's in the visitor's language, the owner's as written. */
    const text = (item, field) => t(item[field] || '');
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
    window.CreationsStore = { text, all, published, signatures, maxSignatures, upsert, remove, find, slugify, key: KEY };
})();
