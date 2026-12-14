"use strict";
(function () {
    const { t, ltr } = window.SodamI18n;
    const params = new URLSearchParams(location.search);
    const key = window.SodamConstants?.keys.lastReservation || 'sodam:last-reservation';
    const reference = params.get('ref') || sessionStorage.getItem(key);
    const record = reference ? window.ReservationsStore?.find(reference) : null;
    const set = (id, value) => { const node = document.getElementById(id); if (node)
        node.textContent = value || ''; };
    const tracker = document.querySelector('.tracker');
    if (!record) {
        set('thanks-ref', '—');
        set('thanks-ref-2', '—');
        set('thanks-summary', t('Your request details are not available in this browser.'));
        tracker.hidden = true;
        return;
    }
    set('thanks-ref', ltr(record.id));
    set('thanks-ref-2', ltr(record.id));
    set('thanks-summary', `${window.OrderTracker.summary(record)}.`);
    const track = document.getElementById('track-link');
    if (track)
        track.href = `track-order.html?ref=${encodeURIComponent(record.id)}`;
    function renderStatus() {
        const latest = window.ReservationsStore?.find(record.id) || record;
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
    const message = t('Hello Sodam, I sent reservation {id} for {pastry}. Could you help me with the details?', { id: record.id, pastry: t(record.pastryName || 'Pastry') });
    window.SodamConfig?.load().then(config => {
        if (!link)
            return;
        link.href = config.whatsappNumber
            ? window.SodamWhatsApp.link(config.whatsappNumber, message)
            : window.SodamWhatsApp.messageLink(message);
    });
    window.ReservationDraft?.clear();
})();
