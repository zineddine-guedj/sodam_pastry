(function () {
  const store = window.CreationsStore!;
  const form = document.getElementById('creation-form') as HTMLFormElement;
  if (!form || !store) return;
  if (!window.SodamAuth?.requireLogin('login.html')) return;

  // Every element below is part of admin/creations.html
  const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector(selector) as T;
  const list = $('#collection-list');
  const empty = $('#collection-empty');
  const count = $('#collection-count');
  const title = $<HTMLInputElement>('#creation-title');
  const description = $<HTMLTextAreaElement>('#creation-description');
  const servings = $<HTMLInputElement>('#creation-servings');
  const category = $<HTMLSelectElement>('#creation-category');
  const date = $<HTMLInputElement>('#creation-date');
  const publish = $<HTMLInputElement>('#creation-publish');
  const idField = $<HTMLInputElement>('#creation-id');
  const photosInput = $<HTMLInputElement>('#creation-photos');
  const previews = $('#photo-previews');
  const status = $('#form-status');
  const formTitle = $('#form-title');
  const photoStatus = $('#photo-status');
  const photoTemplate = $<HTMLTemplateElement>('#photo-template');
  const deleteDialog = $<HTMLDialogElement>('#delete-dialog');
  let photos: string[] = [];
  let deletingId: string | null = null;
  let deleteTrigger: HTMLElement | null = null;
  let resetting = false;

  const categoryNames: Record<CreationCategory, string> = {
    pavlova: 'Pavlova', 'dome-cakes': 'Dome cakes', 'custom-cakes': 'Custom cakes',
    'fruit-cakes': 'Fruit cakes', seasonal: 'Seasonal'
  };
  const escapeText = (value: string) => String(value || '');

  function renderPhotos() {
    previews.replaceChildren();
    photos.forEach((src, index) => {
      const fragment = photoTemplate.content.cloneNode(true) as DocumentFragment;
      const item = fragment.querySelector('.photo-preview')!;
      const image = fragment.querySelector('img')!;
      image.src = src;
      image.alt = `Creation photo ${index + 1}`;
      fragment.querySelector('.photo-preview__label')!.textContent = index === 0 ? 'Cover photo' : `Detail photo ${index}`;
      const remove = fragment.querySelector<HTMLElement>('[data-action="remove-photo"]')!;
      remove.dataset.index = String(index);
      remove.setAttribute('aria-label', `Remove photo ${index + 1}`);
      previews.append(item);
    });
    photoStatus.textContent = photos.length
      ? `${photos.length} photo${photos.length === 1 ? '' : 's'} · First image is the cover.`
      : 'No photos yet · The first image will be your cover. Add more views to tell the whole little story.';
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
      name.textContent = escapeText(item.title);
      const cat = document.createElement('p');
      cat.className = 'creation-row__category';
      cat.textContent = categoryNames[item.category] || item.category;
      info.append(name, cat);
      const time = document.createElement('time');
      time.className = 'creation-row__date';
      time.dateTime = item.date || '';
      time.textContent = item.date ? new Date(`${item.date}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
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
      actions.append(badge, edit, remove);
      row.append(image, info, time, actions);
      list.append(row);
    });
    count.textContent = `${items.length} ${items.length === 1 ? 'creation' : 'creations'}`;
    empty.hidden = items.length > 0;
  }

  function resetForm() {
    resetting = true;
    form.reset();
    resetting = false;
    idField.value = '';
    publish.checked = true;
    photos = [];
    renderPhotos();
    formTitle.textContent = 'Add a new creation';
    $('.form-card').classList.remove('is-editing');
    status.hidden = true;
  }

  function editCreation(id: string) {
    const item = store.find(id);
    if (!item) return;
    idField.value = item.id;
    title.value = item.title || '';
    description.value = item.description || '';
    servings.value = item.servings || '';
    category.value = item.category || '';
    date.value = item.date || '';
    publish.checked = item.status === 'published';
    photos = [...(item.photos || [])];
    renderPhotos();
    formTitle.textContent = 'Edit creation';
    $('.form-card').classList.add('is-editing');
    status.hidden = true;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    title.focus({ preventScroll: true });
  }



  photosInput.addEventListener('change', async () => {
    status.hidden = true;
    photosInput.disabled = true;
    photosInput.setAttribute('aria-busy', 'true');
    photoStatus.textContent = 'Preparing photos…';
    try {
      for (const file of photosInput.files!) photos.push(await window.SodamImages.read(file));
      renderPhotos();
    } catch (error) {
      photoStatus.textContent = (error as Error).message || 'Could not prepare the selected photo.';
    } finally {
      photosInput.disabled = false;
      photosInput.removeAttribute('aria-busy');
      photosInput.value = '';
    }
  });

  previews.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLElement>('[data-action="remove-photo"]');
    if (!button) return;
    photos.splice(Number(button.dataset.index), 1);
    renderPhotos();
  });

  document.querySelectorAll<HTMLElement>('[data-category]').forEach(button => button.addEventListener('click', () => {
    category.value = button.dataset.category!;
    document.querySelectorAll<HTMLElement>('[data-category]').forEach(chip => {
      const selected = chip === button;
      chip.classList.toggle('is-active', selected);
      chip.setAttribute('aria-pressed', String(selected));
    });
  }));
  category.addEventListener('change', () => {
    document.querySelectorAll<HTMLElement>('[data-category]').forEach(chip => {
      const selected = chip.dataset.category === category.value;
      chip.classList.toggle('is-active', selected);
      chip.setAttribute('aria-pressed', String(selected));
    });
  });
  publish.addEventListener('change', () => {
    $('#publish-text').textContent = publish.checked ? $('#publish-text').dataset.on! : $('#publish-text').dataset.off!;
  });

  form.addEventListener('reset', () => {
    if (!resetting) setTimeout(resetForm);
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    status.hidden = true;
    if (!form.reportValidity()) return;
    const submitter = event.submitter as HTMLButtonElement | null;
    const publishStatus = submitter?.value === 'draft' || !publish.checked ? 'draft' : 'published';
    const existing = idField.value ? store.find(idField.value) : null;
    const id = existing?.id || `${store.slugify(title.value)}-${Date.now().toString(36)}`;
    const item: Creation = {
      id,
      title: title.value.trim(),
      description: description.value.trim(),
      servings: servings.value.trim(),
      category: category.value as CreationCategory,
      date: date.value,
      status: publishStatus,
      photos,
      updatedAt: new Date().toISOString()
    };
    try {
      store.upsert(item);
      renderCollection();
      status.textContent = publishStatus === 'published' ? 'Saved! Your creation is now in the gallery.' : 'Saved as a draft. Visitors cannot see it yet.';
      status.hidden = false;
      resetForm();
      status.hidden = false;
      status.textContent = publishStatus === 'published' ? 'Saved! Your creation is now in the gallery.' : 'Saved as a draft. Visitors cannot see it yet.';
    } catch (error) {
      status.textContent = (error as Error).message;
      status.hidden = false;
    }
  });

  list.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLElement>('[data-action]');
    if (!button) return;
    const row = button.closest<HTMLElement>('[data-id]')!;
    if (button.dataset.action === 'edit') editCreation(row.dataset.id!);
    if (button.dataset.action === 'delete') {
      deletingId = row.dataset.id!;
      deleteTrigger = button;
      if (deleteDialog.showModal) deleteDialog.showModal();
    }
  });

  deleteDialog.addEventListener('close', () => {
    const focusTarget = deleteTrigger?.isConnected ? deleteTrigger : $('#collection-title');
    focusTarget?.focus();
  });

  $('#confirm-remove').addEventListener('click', event => {
    event.preventDefault();
    if (!deletingId) return;
    try {
      store.remove(deletingId);
      if (idField.value === deletingId) resetForm();
      deletingId = null;
      deleteDialog.close('remove');
      renderCollection();
    } catch (error) {
      status.textContent = (error as Error).message || 'Could not remove this creation.';
      status.hidden = false;
    }
  });

  document.addEventListener('sodam:data-changed', renderCollection);
  renderPhotos();
  renderCollection();
})();
