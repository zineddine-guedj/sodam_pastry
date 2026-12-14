"use strict";
(function () {
    const form = document.getElementById('track-form');
    const result = document.getElementById('track-result');
    if (!form || !result)
        return;
    const { ltr } = window.SodamI18n;
    const validator = window.SodamValidator;
    const reference = document.getElementById('track-ref');
    const phone = document.getElementById('track-phone');
    const missing = document.getElementById('track-missing');
    const set = (id, value) => { const node = document.getElementById(id); if (node)
        node.textContent = value; };
    let shownId = null;
    function validate(input) {
        const output = document.getElementById(`${input.id}-message`);
        const error = !validator.required(input.value) ? output.dataset.empty : input === phone && !validator.phone(input.value) ? output.dataset.invalid : '';
        return validator.message(input, error);
    }
    // "sd 123456", "123456" and "SD-123456" are the same reference
    const cleanReference = (value) => `SD-${value.replace(/\D/g, '')}`;
    function find() {
        const record = window.ReservationsStore?.find(cleanReference(reference.value));
        // The phone number must match too, so nobody can read someone else's order by guessing a reference
        const { normalize } = window.SodamWhatsApp;
        return record && record.phone && normalize(record.phone) === normalize(phone.value) ? record : null;
    }
    function show(record) {
        const { title, next } = window.OrderTracker.describe(record);
        set('track-id', ltr(record.id));
        set('track-status', title);
        set('track-next', next);
        set('track-summary', window.OrderTracker.summary(record));
        const list = document.getElementById('tracker-list');
        list.hidden = record.status === 'cancelled';
        window.OrderTracker.render(list, record.status);
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        const valid = [reference, phone].map(validate).every(Boolean);
        result.hidden = true;
        missing.hidden = true;
        if (!valid) {
            form.querySelector('.is-invalid input')?.focus();
            return;
        }
        const record = find();
        shownId = record?.id || null;
        if (!record) {
            missing.hidden = false;
            return;
        }
        show(record);
        result.hidden = false;
        result.focus();
    });
    [reference, phone].forEach(input => input.addEventListener('input', () => {
        if (!document.getElementById(`${input.id}-message`).hidden)
            validate(input);
    }));
    // The owner moved the order on while this page is open
    document.addEventListener('sodam:data-changed', () => {
        const record = shownId ? window.ReservationsStore?.find(shownId) : null;
        if (record)
            show(record);
    });
    reference.value = new URLSearchParams(location.search).get('ref') || '';
})();
