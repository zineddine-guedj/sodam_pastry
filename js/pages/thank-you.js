"use strict";
(function () {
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
        set('thanks-summary', 'Your request details are not available in this browser.');
        tracker.hidden = true;
        return;
    }
    const name = window.SodamFormat?.firstName(record.name) || 'you';
    const deposit = window.SodamConfig.get('depositPercent');
    const steps = [
        ['new', 'Request received'], ['confirmed', 'Confirmed by Sodam'], ['deposit-paid', 'Deposit received'],
        ['ready', 'Ready for you'], ['completed', 'Enjoyed ♡']
    ];
    const messages = {
        new: ['Request received · not yet confirmed', `We’ll contact ${name} to confirm availability and your quote. Please wait for our personal confirmation.`],
        confirmed: ['Confirmed · waiting for your deposit', `A ${deposit}% deposit keeps your date. Sodam will tell you how to send it.`],
        'deposit-paid': ['Deposit received · your date is kept', 'We’ll let you know as soon as your order is ready.'],
        ready: ['Ready for you', 'Your order is ready. The rest of the price is due now.'],
        completed: ['Completed', 'Thank you for sharing your sweet moment with us.'],
        cancelled: ['This reservation was cancelled', 'If this is a surprise, please contact us.']
    };
    const summary = window.ReservationTemplates?.summary(record) || {};
    set('thanks-ref', record.id);
    set('thanks-ref-2', record.id);
    set('thanks-summary', `${record.pastryName || 'Pastry'} · ${record.servings || 'servings'} · ${summary.date} · ${summary.fulfilment}.`);
    function renderStatus() {
        const status = window.ReservationsStore?.find(record.id)?.status || 'new';
        const [statusTitle, next] = messages[status];
        set('thanks-status', statusTitle);
        set('thanks-next', next);
        if (status !== 'new')
            set('thanks-title', status === 'cancelled' ? 'Your reservation' : 'Your little joy, step by step');
        tracker.hidden = status === 'cancelled';
        const current = steps.findIndex(([key]) => key === status);
        document.getElementById('tracker-list').replaceChildren(...steps.map(([, label], index) => {
            const step = document.createElement('li');
            step.className = 'tracker__step';
            step.classList.toggle('is-done', index <= current);
            if (index === current)
                step.setAttribute('aria-current', 'step');
            step.textContent = label;
            return step;
        }));
    }
    renderStatus();
    document.addEventListener('sodam:data-changed', renderStatus);
    const link = document.getElementById('whatsapp-link');
    const message = `Hello Sodam, I sent reservation ${record.id} for ${record.pastryName || 'a pastry'}. Could you help me with the details?`;
    window.SodamConfig?.load().then(config => {
        if (!link)
            return;
        link.href = config.whatsappNumber
            ? window.SodamWhatsApp.link(config.whatsappNumber, message)
            : window.SodamWhatsApp.messageLink(message);
    });
    window.ReservationDraft?.clear();
})();
