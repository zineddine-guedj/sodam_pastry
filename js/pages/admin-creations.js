"use strict";
(function () {
    const store = window.CreationsStore;
    const form = document.getElementById('creation-form');
    if (!form)
        return;
    if (!window.SodamAuth.requireLogin('login.html'))
        return;
    // Every element below is part of admin/creations.html
    const $ = (selector) => document.querySelector(selector);
    const list = $('#collection-list');
    const empty = $('#collection-empty');
    const count = $('#collection-count');
    const title = $('#creation-title');
    const description = $('#creation-description');
    const servings = $('#creation-servings');
    const category = $('#creation-category');
    const date = $('#creation-date');
    const publish = $('#creation-publish');
    const idField = $('#creation-id');
    const photosInput = $('#creation-photos');
    const previews = $('#photo-previews');
    const status = $('#form-status');
    const formTitle = $('#form-title');
    const photoStatus = $('#photo-status');
    const photoTemplate = $('#photo-template');
    const deleteDialog = $('#delete-dialog');
    let photos = [];
    let deletingId = null;
    let deleteTrigger = null;
    let resetting = false;
    const categoryNames = window.SodamConstants.categories;
    Object.entries(categoryNames).forEach(([value, name]) => {
        category.append(new Option(name, value));
        const chip = document.createElement('button');
        chip.className = 'chip';
        chip.type = 'button';
        chip.dataset.category = value;
        chip.setAttribute('aria-pressed', 'false');
        chip.textContent = name;
        $('#category-chips').append(chip);
    });
    function renderPhotos() {
        previews.replaceChildren();
        photos.forEach((src, index) => {
            const fragment = photoTemplate.content.cloneNode(true);
            const item = fragment.querySelector('.photo-preview');
            const image = fragment.querySelector('img');
            image.src = src;
            image.alt = `Creation photo ${index + 1}`;
            fragment.querySelector('.photo-preview__label').textContent = index === 0 ? 'Cover photo' : `Detail photo ${index}`;
            const remove = fragment.querySelector('[data-action="remove-photo"]');
            remove.dataset.index = String(index);
            remove.setAttribute('aria-label', `Remove photo ${index + 1}`);
            previews.append(item);
        });
        photoStatus.textContent = photos.length
            ? `${photos.length} photo${photos.length === 1 ? '' : 's'} · First image is the cover.`
            : 'No photos yet · The first image will be your cover. Add more views to tell the whole little story.';
    }
    const signatureStatus = $('#signature-status');
    const chosenSignatures = () => store.published().filter(item => item.signature);
    function toggleSignature(id) {
        const item = store.find(id);
        if (!item)
            return;
        const chosen = chosenSignatures();
        if (!item.signature && chosen.length >= store.maxSignatures) {
            signatureStatus.textContent = `You already have ${store.maxSignatures} signatures: ${chosen.map(one => one.title).join(', ')}. Turn one off first.`;
            return;
        }
        try {
            store.upsert({ ...item, signature: !item.signature });
        }
        catch (error) {
            signatureStatus.textContent = error.message;
            return;
        }
        // The rows were drawn again: give the keyboard back its place
        list.querySelector(`[data-id="${CSS.escape(id)}"] [data-action="signature"]`)?.focus();
    }
    function renderCollection() {
        const items = store.all().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        list.replaceChildren();
        items.forEach(item => {
            const row = document.createElement('li');
            row.className = `creation-row${item.status === 'draft' ? ' is-draft' : ''}`;
            row.dataset.id = item.id;
            const image = document.createElement('img');
            image.className = 'creation-row__img';
            image.src = item.photos?.[0] || '../assets/icons/sodam_logo.svg';
            image.alt = '';
            image.width = 72;
            image.height = 72;
            const info = document.createElement('div');
            info.className = 'creation-row__info';
            const name = document.createElement('h3');
            name.className = 'creation-row__title';
            name.textContent = item.title;
            const cat = document.createElement('p');
            cat.className = 'creation-row__category';
            cat.textContent = categoryNames[item.category] || item.category;
            info.append(name, cat);
            const time = document.createElement('time');
            time.className = 'creation-row__date';
            time.dateTime = item.date || '';
            time.textContent = window.SodamFormat.date(item.date);
            const actions = document.createElement('div');
            actions.className = 'creation-row__actions';
            const badge = document.createElement('span');
            badge.className = `chip chip--status chip--${item.status === 'published' ? 'published' : 'draft'}`;
            badge.textContent = item.status === 'published' ? 'Published' : 'Draft';
            const edit = document.createElement('button');
            edit.className = 'link-button';
            edit.type = 'button';
            edit.dataset.action = 'edit';
            edit.setAttribute('aria-label', `Edit ${item.title}`);
            edit.textContent = 'Edit';
            const remove = document.createElement('button');
            remove.className = 'link-button';
            remove.type = 'button';
            remove.dataset.action = 'delete';
            remove.setAttribute('aria-label', `Delete ${item.title}`);
            remove.textContent = 'Delete';
            const signature = document.createElement('button');
            signature.className = 'link-button';
            signature.type = 'button';
            signature.dataset.action = 'signature';
            signature.setAttribute('aria-pressed', String(Boolean(item.signature)));
            signature.setAttribute('aria-label', `${item.title}: signature on the home page`);
            signature.textContent = item.signature ? '★ Signature' : '☆ Signature';
            signature.hidden = item.status !== 'published';
            actions.append(badge, signature, edit, remove);
            row.append(image, info, time, actions);
            list.append(row);
        });
        count.textContent = `${items.length} ${items.length === 1 ? 'creation' : 'creations'}`;
        empty.hidden = items.length > 0;
        const chosen = chosenSignatures().length;
        signatureStatus.textContent = !items.length ? '' : chosen
            ? `Signatures on the home page: ${chosen} of ${store.maxSignatures} chosen.`
            : 'The home page shows your newest creations as signatures. Press ☆ to choose them yourself, up to three.';
    }
    // Keeps the quick-pick chips and the publish sentence in step with the real fields
    function syncCategory() {
        document.querySelectorAll('[data-category]').forEach(chip => {
            const selected = chip.dataset.category === category.value;
            chip.classList.toggle('is-active', selected);
            chip.setAttribute('aria-pressed', String(selected));
        });
    }
    function syncPublish() {
        const text = $('#publish-text');
        text.textContent = publish.checked ? text.dataset.on : text.dataset.off;
    }
    const requiredFields = [title, description, category, date];
    const messageOf = (input) => $(`#${input.id}-message`);
    function validate(input) {
        const error = window.SodamValidator.required(input.value) ? '' : messageOf(input).dataset.empty;
        return window.SodamValidator.message(input, error);
    }
    function clearMessages() {
        requiredFields.forEach(input => {
            input.closest('.field')?.classList.remove('is-invalid', 'is-valid');
            messageOf(input).hidden = true;
        });
    }
    // ---------- Unsaved changes ----------
    // What the form held when it was opened or saved: leaving with something else asks first
    const snapshot = () => JSON.stringify([title.value, description.value, servings.value, category.value, date.value, publish.checked, photos]);
    let saved = '';
    const isDirty = () => snapshot() !== saved;
    window.addEventListener('beforeunload', event => { if (isDirty())
        event.preventDefault(); });
    function resetForm() {
        resetting = true;
        form.reset();
        resetting = false;
        idField.value = '';
        publish.checked = true;
        syncCategory();
        syncPublish();
        clearMessages();
        photos = [];
        renderPhotos();
        formTitle.textContent = 'Add a new creation';
        $('.form-card').classList.remove('is-editing');
        status.hidden = true;
        saved = snapshot();
    }
    function editCreation(id) {
        const item = store.find(id);
        if (!item)
            return;
        if (isDirty() && !window.confirm('Leave the creation you are writing? Your changes are not saved.'))
            return;
        idField.value = item.id;
        title.value = item.title || '';
        description.value = item.description || '';
        servings.value = item.servings || '';
        category.value = item.category || '';
        date.value = item.date || '';
        publish.checked = item.status === 'published';
        syncCategory();
        syncPublish();
        clearMessages();
        photos = [...(item.photos || [])];
        renderPhotos();
        formTitle.textContent = 'Edit creation';
        $('.form-card').classList.add('is-editing');
        status.hidden = true;
        saved = snapshot();
        form.scrollIntoView({ block: 'start' }); // smooth, unless the visitor asked for less motion (reset.css)
        title.focus({ preventScroll: true });
    }
    async function addPhotos(files) {
        if (photosInput.disabled || !files.length)
            return;
        status.hidden = true;
        photosInput.disabled = true;
        photosInput.setAttribute('aria-busy', 'true');
        photoStatus.textContent = 'Preparing photos…';
        try {
            for (const file of files)
                photos.push(await window.SodamImages.read(file));
            renderPhotos();
        }
        catch (error) {
            renderPhotos(); // keep the ones that worked
            photoStatus.textContent = error.message || 'Could not prepare the selected photo.';
        }
        finally {
            photosInput.disabled = false;
            photosInput.removeAttribute('aria-busy');
            photosInput.value = '';
        }
    }
    photosInput.addEventListener('change', () => addPhotos([...photosInput.files]));
    const dropzone = $('.dropzone');
    dropzone.addEventListener('dragover', event => {
        event.preventDefault();
        dropzone.classList.add('is-dragover');
    });
    dropzone.addEventListener('dragleave', event => {
        if (!dropzone.contains(event.relatedTarget))
            dropzone.classList.remove('is-dragover');
    });
    dropzone.addEventListener('drop', event => {
        event.preventDefault();
        dropzone.classList.remove('is-dragover');
        addPhotos([...(event.dataTransfer?.files || [])]);
    });
    previews.addEventListener('click', event => {
        const button = event.target.closest('[data-action="remove-photo"]');
        if (!button)
            return;
        photos.splice(Number(button.dataset.index), 1);
        renderPhotos();
    });
    document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
        category.value = button.dataset.category;
        syncCategory();
        if (!messageOf(category).hidden)
            validate(category);
    }));
    category.addEventListener('change', syncCategory);
    publish.addEventListener('change', syncPublish);
    requiredFields.forEach(input => input.addEventListener('input', () => {
        if (!messageOf(input).hidden)
            validate(input);
    }));
    form.addEventListener('reset', () => {
        if (!resetting)
            setTimeout(resetForm);
    });
    form.addEventListener('submit', event => {
        event.preventDefault();
        status.hidden = true;
        const [firstInvalid] = requiredFields.filter(input => !validate(input));
        if (firstInvalid) {
            firstInvalid.focus();
            return;
        }
        const submitter = event.submitter;
        const publishStatus = submitter?.value === 'draft' || !publish.checked ? 'draft' : 'published';
        const existing = idField.value ? store.find(idField.value) : null;
        const id = existing?.id || `${store.slugify(title.value)}-${Date.now().toString(36)}`;
        const item = {
            id,
            title: title.value.trim(),
            description: description.value.trim(),
            servings: servings.value.trim(),
            category: category.value,
            date: date.value,
            status: publishStatus,
            photos,
            // A creation that leaves the gallery also leaves the signatures
            signature: Boolean(existing?.signature) && publishStatus === 'published',
            updatedAt: new Date().toISOString()
        };
        try {
            store.upsert(item);
            renderCollection();
            resetForm();
            status.hidden = false;
            status.textContent = publishStatus === 'published' ? 'Saved! Your creation is now in the gallery.' : 'Saved as a draft. Visitors cannot see it yet.';
        }
        catch (error) {
            status.textContent = error.message;
            status.hidden = false;
        }
    });
    list.addEventListener('click', event => {
        const button = event.target.closest('[data-action]');
        if (!button)
            return;
        const row = button.closest('[data-id]');
        if (button.dataset.action === 'signature')
            toggleSignature(row.dataset.id);
        if (button.dataset.action === 'edit')
            editCreation(row.dataset.id);
        if (button.dataset.action === 'delete') {
            deletingId = row.dataset.id;
            deleteTrigger = button;
            deleteDialog.showModal();
        }
    });
    deleteDialog.addEventListener('click', event => {
        if (event.target === deleteDialog)
            deleteDialog.close('keep'); // a click outside the box
    });
    deleteDialog.addEventListener('close', () => {
        const focusTarget = deleteTrigger?.isConnected ? deleteTrigger : $('#collection-title');
        focusTarget?.focus();
    });
    $('#confirm-remove').addEventListener('click', event => {
        event.preventDefault();
        if (!deletingId)
            return;
        try {
            store.remove(deletingId);
            if (idField.value === deletingId)
                resetForm();
            deletingId = null;
            deleteDialog.close('remove');
            renderCollection();
        }
        catch (error) {
            status.textContent = error.message || 'Could not remove this creation.';
            status.hidden = false;
        }
    });
    document.addEventListener('sodam:data-changed', renderCollection);
    renderPhotos();
    renderCollection();
    saved = snapshot();
})();
