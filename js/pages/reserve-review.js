"use strict";
(function () {
    const { t, ltr } = window.SodamI18n;
    const form = document.getElementById('review-form');
    if (!form)
        return;
    const draftStore = window.ReservationDraft;
    const draft = draftStore?.get() || {};
    const incomplete = draftStore?.firstIncompletePage(draft);
    if (incomplete) {
        location.replace(incomplete);
        return;
    }
    const summary = window.ReservationTemplates?.summary(draft) || {};
    const set = window.ReservationTemplates?.setText || ((id, value) => { const node = document.getElementById(id); if (node)
        node.textContent = value || t('Not provided'); });
    set('receipt-pastry', summary.pastry);
    set('receipt-size', summary.size);
    set('receipt-when', `${summary.date || ''} · ${summary.time || ''}`);
    set('receipt-where', `${summary.fulfilment || ''} · ${draft.city || t('Algiers')}`);
    set('receipt-name', draft.name);
    set('receipt-phone', ltr(draft.phone || ''));
    set('receipt-address', summary.address, t('Address not provided'));
    const idea = document.getElementById('receipt-idea');
    if (idea && draft.idea) {
        set('receipt-idea-text', draft.idea);
        set('receipt-idea-more', [draft.occasion && t(draft.occasion), draft.flavours].filter(Boolean).join(' · '), ' ');
        idea.hidden = false;
    }
    set('receipt-message', draft.message ? `“${draft.message}”` : t('No cake message added.'));
    set('receipt-allergies', draft.allergies || t('No allergies or special requests added.'));
    set('receipt-photo', t('Inspiration photos: {count}', { count: draft.inspiration?.length || 0 }));
    set('contact-check', [draft.name, ltr(draft.phone || ''), draft.email].filter(Boolean).join(' · '));
    set('deposit-percent', String(window.SodamConfig.get('depositPercent')));
    const problem = document.createElement('p');
    problem.className = 'form-error';
    problem.setAttribute('role', 'alert');
    problem.hidden = true;
    form.prepend(problem);
    form.addEventListener('submit', event => {
        event.preventDefault();
        // Checked again here: the page may have stayed open past the notice period.
        const page = draftStore?.firstIncompletePage(draft);
        if (page) {
            location.href = page;
            return;
        }
        try {
            const sendButton = document.getElementById('send-btn');
            sendButton.disabled = true;
            sendButton.setAttribute('aria-busy', 'true');
            const reservation = window.ReservationsStore.create(draft);
            try {
                sessionStorage.setItem(window.SodamConstants?.keys.lastReservation || 'sodam:last-reservation', reservation.id);
            }
            catch (error) { }
            location.href = `thank-you.html?ref=${encodeURIComponent(reservation.id)}`;
        }
        catch (error) {
            const sendButton = document.getElementById('send-btn');
            sendButton.disabled = false;
            sendButton.removeAttribute('aria-busy');
            problem.textContent = t('We could not save this request in your browser. Please try again or contact us on Instagram.');
            problem.hidden = false;
        }
    });
})();
