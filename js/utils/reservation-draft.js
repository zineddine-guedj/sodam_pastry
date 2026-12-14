"use strict";
(function () {
    const KEY = window.SodamConstants?.keys.reservationDraft || 'sodam:reservation-draft';
    function get() {
        if (window.SodamStorage) {
            const value = window.SodamStorage.read(KEY, {});
            return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
        }
        try {
            return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
        }
        catch (error) {
            return {};
        }
    }
    function update(values) {
        const value = { ...get(), ...values, updatedAt: new Date().toISOString() };
        if (window.SodamStorage)
            window.SodamStorage.write(KEY, value);
        else
            localStorage.setItem(KEY, JSON.stringify(value));
        return value;
    }
    function clear() {
        if (window.SodamStorage)
            window.SodamStorage.remove(KEY);
        else
            localStorage.removeItem(KEY);
    }
    function earliestStart(draft) {
        return new Date(Date.now() + window.SodamConfig.noticeFor(draft.category).hours * 60 * 60 * 1000);
    }
    function dateProblem(draft) {
        if (!draft.date || !draft.time)
            return 'missing';
        if (new Date(`${draft.date}T${draft.time.slice(0, 5)}:00`) < earliestStart(draft))
            return 'notice';
        return window.ReservationsStore?.isFull(draft.date) ? 'full' : null;
    }
    /** Page of the first step that still needs attention, or null when the draft is complete. */
    function firstIncompletePage(draft) {
        if (!draft.pastry || !draft.pastryName)
            return 'reserve-pastry.html';
        if (!draft.fulfilment || dateProblem(draft))
            return 'reserve-details.html';
        const needsAddress = draft.fulfilment === 'delivery' && (!draft.street || !draft.area || !draft.city);
        return !draft.name || !draft.phone || needsAddress ? 'reserve-contact.html' : null;
    }
    window.ReservationDraft = { get, update, clear, earliestStart, dateProblem, firstIncompletePage, key: KEY };
})();
