"use strict";
(function () {
    const { t, ltr } = window.SodamI18n;
    const params = new URLSearchParams(location.search);
    function lastReference() {
        try {
            return sessionStorage.getItem(window.SodamConstants.keys.lastReservation);
        }
        catch (error) {
            return null;
        }
    }
    const record = window.ReservationsStore.find(params.get('ref') || lastReference());
    const set = (id, value) => { const node = document.getElementById(id); if (node)
        node.textContent = value || ''; };
    const tracker = document.querySelector('.tracker');
    if (!record) {
        // Opened without an order, or in another browser: there is nothing to thank for
        set('thanks-title', t('We couldn’t find this order'));
        set('thanks-status', t('Your request details are not available in this browser.'));
        document.querySelectorAll('[data-with-order]').forEach(node => { node.hidden = true; });
        return;
    }
    set('thanks-ref', ltr(record.id));
    set('thanks-ref-2', ltr(record.id));
    set('thanks-summary', `${window.OrderTracker.summary(record)}.`);
    const track = document.getElementById('track-link');
    if (track)
        track.href = `track-order.html?ref=${encodeURIComponent(record.id)}`;
    function renderStatus() {
        const latest = window.ReservationsStore.find(record.id) || record;
        const { title, next } = window.OrderTracker.describe(latest);
        set('thanks-status', title);
        set('thanks-next', next);
        if (latest.status !== 'new')
            set('thanks-title', t(latest.status === 'cancelled' ? 'Your reservation' : 'Your little joy, step by step'));
        tracker.hidden = latest.status === 'cancelled';
        window.OrderTracker.render(document.getElementById('tracker-list'), latest.status);
    }
    renderStatus();
    document.addEventListener('sodam:data-changed', renderStatus);
    const link = document.getElementById('whatsapp-link');
    const number = window.SodamConfig.get('whatsappNumber');
    const message = t('Hello Sodam, I sent reservation {id} for {pastry}. Could you help me with the details?', { id: record.id, pastry: t(record.pastryName || 'Pastry') });
    if (link && number) {
        link.href = window.SodamWhatsApp.link(number, message);
        link.hidden = false;
    }
    window.ReservationDraft.clear();
})();
