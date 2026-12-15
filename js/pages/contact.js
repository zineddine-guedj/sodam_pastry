"use strict";
(function () {
    const { t, ltr } = window.SodamI18n;
    const form = document.getElementById('message-form');
    if (!form)
        return;
    const status = document.getElementById('form-status');
    const fields = [document.getElementById('msg-name'), document.getElementById('msg-email'), document.getElementById('msg-text')];
    const validator = window.SodamValidator;
    function validate(input) {
        const output = document.getElementById(`${input.id}-message`);
        const value = input.value.trim();
        const error = !validator.required(value) ? output.dataset.empty : input.type === 'email' && !validator.email(value) ? output.dataset.invalid : '';
        return validator.message(input, error);
    }
    fields.forEach(input => {
        // An empty field is pointed out when sending, not when leaving it: a message appearing then would push
        // the Send button down, under a finger already on its way to it
        input.addEventListener('blur', () => { if (input.value.trim())
            validate(input); });
        input.addEventListener('input', () => { const output = document.getElementById(`${input.id}-message`); if (!output.hidden)
            validate(input); });
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        status.hidden = true;
        if (!fields.map(validate).every(Boolean)) {
            form.querySelector('.is-invalid input, .is-invalid textarea')?.focus();
            return;
        }
        try {
            const [name, email, message] = fields;
            window.MessagesStore.create({ name: name.value.trim(), email: email.value.trim(), message: message.value.trim() });
            form.reset();
            status.textContent = t('Thank you for your note. It has been saved in this browser.');
        }
        catch (error) {
            status.textContent = t('This browser could not save your note. Please contact us through Instagram.');
        }
        status.hidden = false;
    });
    const setting = window.SodamConfig.get;
    const phone = document.getElementById('contact-phone');
    const email = document.getElementById('contact-email');
    if (phone) {
        phone.textContent = ltr(setting('phone'));
        phone.href = `tel:${setting('phone').replace(/[^+\d]/g, '')}`;
    }
    if (email) {
        email.textContent = setting('email');
        email.href = `mailto:${setting('email')}`;
    }
    document.getElementById('contact-hours')?.replaceChildren(...setting('hours').map(line => {
        const item = document.createElement('li');
        item.textContent = t(line);
        return item;
    }));
})();
