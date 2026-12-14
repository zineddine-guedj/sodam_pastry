"use strict";
/* Where an order is: used by the confirmation page and by "Track my order". */
(function () {
    const { t } = window.SodamI18n;
    const steps = [
        ['new', 'Request received'], ['confirmed', 'Confirmed by Sodam'], ['deposit-paid', 'Deposit received'],
        ['ready', 'Ready for you'], ['completed', 'Enjoyed ♡']
    ];
    function describe(record) {
        const percent = window.SodamConfig.get('depositPercent');
        const messages = {
            new: [t('Request received · not yet confirmed'), t('We’ll contact {name} to confirm availability and your quote. Please wait for our personal confirmation.', { name: window.SodamFormat.firstName(record.name) || t('you') })],
            confirmed: [t('Confirmed · waiting for your deposit'), t('A {percent}% deposit keeps your date. Sodam will tell you how to send it.', { percent })],
            'deposit-paid': [t('Deposit received · your date is kept'), t('We’ll let you know as soon as your order is ready.')],
            ready: [t('Ready for you'), t('Your order is ready. The rest of the price is due now.')],
            completed: [t('Completed'), t('Thank you for sharing your sweet moment with us.')],
            cancelled: [t('This reservation was cancelled'), t('If this is a surprise, please contact us.')]
        };
        const [title, next] = messages[record.status] || messages.new;
        return { title, next };
    }
    function summary(record) {
        const details = window.ReservationTemplates?.summary(record);
        return [details?.pastry, details?.size, details?.date, details?.fulfilment].filter(Boolean).join(' · ');
    }
    function render(list, status) {
        const current = steps.findIndex(([key]) => key === status);
        list.replaceChildren(...steps.map(([, label], index) => {
            const step = document.createElement('li');
            step.className = 'tracker__step';
            step.classList.toggle('is-done', index <= current);
            if (index === current)
                step.setAttribute('aria-current', 'step');
            step.textContent = t(label);
            return step;
        }));
    }
    window.OrderTracker = { describe, summary, render };
})();
