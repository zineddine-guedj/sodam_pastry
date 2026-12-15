"use strict";
(function () {
    const { t } = window.SodamI18n;
    const form = document.getElementById('contact-form');
    if (!form)
        return;
    const draftStore = window.ReservationDraft;
    const draft = draftStore.get();
    const incomplete = draftStore.firstIncompletePage(draft);
    if (incomplete && incomplete !== 'reserve-contact.html') {
        location.replace(incomplete);
        return;
    }
    const fieldIds = ['name', 'phone', 'email', 'street', 'area', 'city'];
    fieldIds.forEach(id => { const input = document.getElementById(id); if (input)
        input.value = draft[id] || ''; });
    const address = document.getElementById('address-fieldset');
    const fulfilment = draft.fulfilment || 'delivery';
    function updateAddress() {
        const isDelivery = fulfilment === 'delivery';
        address.hidden = !isDelivery;
        address.querySelectorAll('input').forEach(input => { input.required = isDelivery; input.disabled = !isDelivery; });
    }
    updateAddress();
    const summary = window.ReservationTemplates.summary(draft);
    const when = document.getElementById('when-summary');
    if (when)
        when.textContent = `${summary.fulfilment} · ${summary.date} · ${summary.time}`;
    const pastry = document.getElementById('pastry-summary');
    if (pastry)
        pastry.textContent = `${summary.pastry} · ${summary.size}. ${t('Your preferred details are saved for this request.')}`;
    function validate(input) {
        const message = document.getElementById(`${input.id}-message`);
        if (!message)
            return true;
        const value = input.value.trim();
        let error = '';
        const validator = window.SodamValidator;
        if (input.required && !validator.required(value))
            error = message.dataset.empty || t('Please complete this field.');
        else if (input.id === 'name' && !validator.length(value, 2))
            error = t('Please enter your name.');
        else if (input.id === 'phone' && value && !validator.phone(value))
            error = message.dataset.invalid;
        else if (input.id === 'email' && !validator.email(value))
            error = message.dataset.invalid;
        return validator.message(input, error, !error && value && input.id !== 'email' ? message.dataset.valid || '' : '');
    }
    const collect = () => Object.fromEntries(fieldIds.map(id => [id, document.getElementById(id)?.value.trim() || '']));
    draftStore.keepOnLeave(collect);
    fieldIds.forEach(id => {
        const input = document.getElementById(id);
        if (!input)
            return;
        // An empty field is pointed out at "Continue", not when leaving it (see contact.ts)
        input.addEventListener('blur', () => { if (input.value.trim())
            validate(input); });
        input.addEventListener('input', () => { if (!document.getElementById(`${id}-message`).hidden)
            validate(input); });
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        const inputs = fieldIds.map(id => document.getElementById(id)).filter(input => input && !input.disabled);
        const invalid = inputs.filter(input => !validate(input));
        const formError = document.getElementById('form-error');
        formError.hidden = invalid.length === 0;
        if (invalid.length) {
            formError.textContent = invalid.length === 1 && invalid[0]?.id === 'email'
                ? t('One little thing to fix: complete or remove the email above before continuing.')
                : t('Please check the highlighted fields above before continuing.');
            form.querySelector('.is-invalid .field__input')?.focus();
            return;
        }
        try {
            draftStore.update(collect());
        }
        catch (error) {
            formError.textContent = t('This browser could not save your details. Please try again.');
            formError.hidden = false;
            return;
        }
        location.href = 'reserve-review.html';
    });
})();
