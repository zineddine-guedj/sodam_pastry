"use strict";
(function () {
    const { t } = window.SodamI18n;
    const form = document.getElementById('pastry-form');
    if (!form)
        return;
    const draft = window.ReservationDraft;
    const saved = draft.get();
    const params = new URLSearchParams(location.search);
    const options = form.querySelector('.pastry-options');
    const title = document.getElementById('selection-title');
    const selectionCopy = document.getElementById('selection-copy');
    const qty = document.getElementById('qty-input');
    const qtyOutput = document.getElementById('qty-value');
    const notice = document.getElementById('preselect-notice');
    const noticeText = notice?.querySelector('div > p:last-child');
    function addCreation(item) {
        const label = document.createElement('label');
        label.className = 'pastry-option';
        const input = document.createElement('input');
        input.className = 'pastry-option__input';
        input.type = 'radio';
        input.name = 'pastry';
        input.value = item.id;
        input.dataset.name = item.title; // kept as written: the owner reads it
        const shown = window.CreationsStore.text(item, 'title');
        input.dataset.creationId = item.id;
        input.dataset.category = item.category;
        input.setAttribute('aria-label', shown);
        const card = document.createElement('span');
        card.className = 'pastry-option__card';
        const image = document.createElement('img');
        image.src = item.photos?.[0] || 'assets/icons/sodam_logo.svg';
        image.alt = shown;
        image.width = 640;
        image.height = 360;
        const name = document.createElement('span');
        name.className = 'pastry-option__title';
        name.textContent = shown;
        const cta = document.createElement('span');
        cta.className = 'pastry-option__cta';
        cta.textContent = t('Choose this');
        const selected = document.createElement('span');
        selected.className = 'pastry-option__selected';
        selected.textContent = t('Selected for your reservation');
        card.append(image, name, cta, selected);
        label.append(input, card);
        options.append(label);
    }
    const creationId = params.get('creation');
    const linkedId = creationId || saved.creationId;
    const linkedCreation = linkedId ? window.CreationsStore.find(linkedId) : null;
    const linked = linkedCreation?.status === 'published' ? linkedCreation : null;
    const published = window.CreationsStore.all().filter(item => item.status === 'published');
    published.forEach(item => {
        if (![...options.querySelectorAll('[name="pastry"]')].some(radio => radio.value === item.id))
            addCreation(item);
    });
    const choice = params.get('pastry') || linked?.id || saved.pastry;
    const radios = [...options.querySelectorAll('[name="pastry"]')];
    const match = radios.find(radio => radio.value === choice) || radios.find(radio => radio.value === 'fruit-cream-cake') || radios[0];
    if (match)
        match.checked = true;
    if (notice) {
        notice.hidden = !creationId && !params.has('pastry') && !saved.creationId;
        if (noticeText) {
            const unavailable = linkedId && !linked && !params.has('pastry');
            noticeText.textContent = unavailable
                ? t('That creation isn’t available right now. Please choose another one below.')
                : t('{name} is preselected. Keep it or choose another creation below.', { name: t(match?.dataset.name || 'Your favourite') });
        }
    }
    // Macarons, éclairs and cookies are reserved in boxes; everything else keeps the sizes from the page
    const sizes = [...form.querySelectorAll('[name="size"]')].map((input, index) => {
        const label = input.nextElementSibling;
        const pieces = [6, 12, 24][index];
        return {
            input, label,
            bySize: { value: input.value, servings: input.dataset.servings, text: label.textContent },
            byPiece: { value: `box of ${pieces}`, servings: `${pieces} pieces`, text: t('Box of {count}', { count: pieces ?? 0 }) }
        };
    });
    function updateSizes(byPiece) {
        sizes.forEach(({ input, label, ...choices }) => {
            const choice = byPiece ? choices.byPiece : choices.bySize;
            input.value = choice.value;
            input.dataset.servings = choice.servings;
            label.textContent = choice.text;
        });
    }
    function updateSelection() {
        const selected = radios.find(radio => radio.checked);
        if (selected) {
            title.textContent = t(selected.dataset.name || selected.value);
            const creation = window.CreationsStore.find(selected.value);
            const byPiece = Boolean(creation && window.SodamConstants.categoriesByPiece.includes(creation.category));
            updateSizes(byPiece);
            document.getElementById('custom-idea').hidden = selected.value !== 'custom-cake';
            const notice = window.SodamConfig.noticeFor(selected.dataset.category);
            document.getElementById('notice-note').textContent = t('Please reserve at least {notice} ahead.', { notice: notice.label });
            if (selectionCopy)
                selectionCopy.textContent = byPiece
                    ? t('Choose how many pieces you would like in each box; Sodam will confirm the final details.')
                    : creation?.servings
                        ? t('Serving guide: {servings}. Choose a size for your gathering; Sodam will confirm the final details.', { servings: creation.servings })
                        : t('Choose a size for your gathering. Serving guides are approximate; Sodam will confirm the details together.');
        }
    }
    function updateQuantity(value) {
        const number = Math.min(20, Math.max(1, Number(value) || 1));
        qty.value = String(number);
        qtyOutput.textContent = t(number === 1 ? '{count} item' : '{count} items', { count: number });
        document.getElementById('qty-minus').disabled = number <= 1;
        document.getElementById('qty-plus').disabled = number >= 20;
    }
    radios.forEach(radio => radio.addEventListener('change', updateSelection));
    // On phones the size and quantity are below the list: a tap on a pastry goes down to them.
    // Not with the arrow keys, which move through the list one pastry at a time.
    const selection = document.querySelector('.selection');
    const phone = window.matchMedia('(max-width: 767.98px)');
    let tapped = false;
    options.addEventListener('pointerdown', () => { tapped = true; });
    options.addEventListener('keydown', () => { tapped = false; });
    options.addEventListener('change', () => {
        if (!tapped || !phone.matches)
            return;
        tapped = false;
        const header = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
        const box = selection.getBoundingClientRect();
        if (box.top >= header && box.bottom <= window.innerHeight)
            return; // already in sight
        const still = window.SodamI18n.isPaused() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: window.scrollY + box.top - Math.max(header, 0) - 16, behavior: still ? 'auto' : 'smooth' });
    });
    document.getElementById('qty-minus')?.addEventListener('click', () => updateQuantity(Number(qty.value) - 1));
    document.getElementById('qty-plus')?.addEventListener('click', () => updateQuantity(Number(qty.value) + 1));
    qty.addEventListener('change', () => updateQuantity(Number(qty.value))); // given back after a change of language
    updateSelection();
    updateQuantity(saved.quantity || 1);
    if (saved.size) {
        const size = form.querySelector(`[name="size"][value="${CSS.escape(saved.size)}"]`);
        if (size)
            size.checked = true;
    }
    /** Returns false when nothing could be saved. */
    const save = () => {
        const selected = radios.find(radio => radio.checked);
        const size = form.querySelector('[name="size"]:checked');
        if (!selected || !size)
            return false;
        try {
            draft.update({
                pastry: selected.value,
                pastryName: selected.dataset.name || selected.value,
                pastryPhoto: selected.closest('.pastry-option')?.querySelector('img')?.src || '',
                creationId: selected.dataset.creationId || (window.CreationsStore.find(selected.value) ? selected.value : ''),
                category: selected.dataset.category,
                size: size.value,
                servings: size.dataset.servings,
                quantity: Number(qty.value) || 1,
                // The idea from the custom request page belongs to a custom cake only
                ...(selected.value === 'custom-cake' ? {} : { occasion: '', flavours: '', idea: '' })
            });
        }
        catch (error) {
            let message = document.getElementById('pastry-save-error');
            if (!message) {
                message = document.createElement('p');
                message.id = 'pastry-save-error';
                message.className = 'form-error';
                message.setAttribute('role', 'alert');
                form.querySelector('.reserve__actions').before(message);
            }
            message.textContent = t('This browser could not save your choices. Please try again.');
            return false;
        }
        return true;
    };
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (save())
            location.href = 'reserve-details.html';
    });
    // The size and the quantity go along to the custom request page
    const ideaLink = document.getElementById('custom-idea-link');
    if (saved.idea)
        ideaLink.querySelector('span').textContent = t('Change my idea');
    ideaLink.addEventListener('click', event => { if (!save())
        event.preventDefault(); });
})();
