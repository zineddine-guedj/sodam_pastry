"use strict";
(function () {
    const KEY = window.SodamConstants.keys.reservationDraft;
    function get() {
        const value = window.SodamStorage.read(KEY, {});
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    }
    function update(values) {
        return window.SodamStorage.write(KEY, { ...get(), ...values, updatedAt: new Date().toISOString() });
    }
    function clear() { window.SodamStorage.remove(KEY); }
    function keepOnLeave(collect) {
        window.addEventListener('pagehide', () => {
            if (!get().pastry)
                return; // the reservation was sent or cleared from another page
            try {
                update(collect());
            }
            catch (error) { } // storage full: "Continue" shows the message
        });
    }
    function earliestStart(draft) {
        return new Date(Date.now() + window.SodamConfig.noticeFor(draft.category).hours * 60 * 60 * 1000);
    }
    function dateProblem(draft) {
        if (!draft.date || !draft.time)
            return 'missing';
        if (new Date(`${draft.date}T${draft.time.slice(0, 5)}:00`) < earliestStart(draft))
            return 'notice';
        if (window.SodamConfig.closedReason(draft.date))
            return 'closed';
        if (!window.SodamConfig.get('timeSlots').includes(draft.time))
            return 'time';
        return window.ReservationsStore.fullDays().has(draft.date) ? 'full' : null;
    }
    /** Page of the first step that still needs attention, or null when the draft is complete. */
    function firstIncompletePage(draft) {
        if (!draft.pastry || !draft.pastryName)
            return 'reserve-pastry.html';
        if (!draft.fulfilment || dateProblem(draft))
            return 'reserve-details.html';
        // Checked again: keepOnLeave also saves fields that were not validated yet
        const { length, phone, email } = window.SodamValidator;
        const contactReady = length(draft.name, 2) && phone(draft.phone) && email(draft.email);
        const needsAddress = draft.fulfilment === 'delivery' && (!draft.street || !draft.area || !draft.city);
        return !contactReady || needsAddress ? 'reserve-contact.html' : null;
    }
    window.ReservationDraft = { get, update, clear, keepOnLeave, earliestStart, dateProblem, firstIncompletePage, key: KEY };
})();
