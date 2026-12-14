"use strict";
(function () {
    const KEY = window.SodamConstants?.keys.reservationDraft || 'sodam:reservation-draft';
    const NOTICE_HOURS = 48;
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
    /** Earliest moment a reservation can be requested for. */
    function earliestStart() { return new Date(Date.now() + NOTICE_HOURS * 60 * 60 * 1000); }
    /** True when the chosen date and start time respect the notice period. */
    function hasValidDate(draft) {
        if (!draft.date || !draft.time)
            return false;
        return new Date(`${draft.date}T${draft.time.slice(0, 5)}:00`) >= earliestStart();
    }
    /** Page of the first step that still needs attention, or null when the draft is complete. */
    function firstIncompletePage(draft) {
        if (!draft.pastry || !draft.pastryName)
            return 'reserve-pastry.html';
        if (!draft.fulfilment || !hasValidDate(draft))
            return 'reserve-details.html';
        const needsAddress = draft.fulfilment === 'delivery' && (!draft.street || !draft.area || !draft.city);
        return !draft.name || !draft.phone || needsAddress ? 'reserve-contact.html' : null;
    }
    window.ReservationDraft = { get, update, clear, earliestStart, hasValidDate, firstIncompletePage, key: KEY };
})();
