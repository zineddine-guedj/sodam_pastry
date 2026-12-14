"use strict";
/* A custom cake, described in the customer's own words. The idea goes into the reservation draft,
   then the usual steps ask for the day, the contact details and a last look. */
(function () {
    const form = document.getElementById('custom-form');
    if (!form)
        return;
    const { t } = window.SodamI18n;
    const draftStore = window.ReservationDraft;
    const draft = draftStore.get();
    const idea = document.getElementById('custom-idea');
    const flavours = document.getElementById('custom-flavours');
    const ideaMessage = document.getElementById('custom-idea-message');
    const problem = document.getElementById('custom-error');
    const checked = (name) => form.querySelector(`[name="${name}"]:checked`);
    idea.value = draft.idea || '';
    flavours.value = draft.flavours || '';
    const occasion = draft.occasion && form.querySelector(`[name="occasion"][value="${CSS.escape(draft.occasion)}"]`);
    if (occasion)
        occasion.checked = true;
    // Back from "Change idea": keep the size and the quantity that go with this idea
    const before = draft.pastry === 'custom-cake' ? draft : {};
    const savedSize = before.size && form.querySelector(`[name="size"][value="${CSS.escape(before.size)}"]`);
    if (savedSize)
        savedSize.checked = true;
    document.getElementById('custom-notice').textContent = t('Please reserve at least {notice} ahead.', { notice: window.SodamConfig.noticeFor('custom-cakes').label });
    const validate = () => window.SodamValidator.message(idea, window.SodamValidator.length(idea.value, 10) ? '' : ideaMessage.dataset.empty);
    idea.addEventListener('input', () => { if (!ideaMessage.hidden)
        validate(); });
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!validate()) {
            idea.focus();
            return;
        }
        const size = checked('size');
        try {
            draftStore.update({
                pastry: 'custom-cake', pastryName: 'Custom Cake', category: 'custom-cakes', creationId: '',
                pastryPhoto: new URL('assets/images/custom-cake.webp', location.href).href,
                size: size?.value || 'medium', servings: size?.dataset.servings || '6–8', quantity: before.quantity || 1,
                occasion: checked('occasion')?.value || '', flavours: flavours.value.trim(), idea: idea.value.trim()
            });
        }
        catch (error) {
            problem.textContent = t('This browser could not save your choices. Please try again.');
            problem.hidden = false;
            return;
        }
        location.href = 'reserve-details.html';
    });
})();
