"use strict";
/* The owner's inbox (admin/messages.html): notes sent from the contact page. */
(function () {
    const list = document.getElementById('message-list');
    if (!document.body.classList.contains('page-admin-messages'))
        return;
    if (!window.SodamAuth.requireLogin('login.html'))
        return;
    const store = window.MessagesStore;
    const format = window.SodamFormat;
    const view = document.getElementById('message-view');
    const status = document.getElementById('view-status');
    const dialog = document.getElementById('delete-dialog');
    let filter = 'all';
    let selectedId = new URLSearchParams(location.search).get('id');
    const longDate = (value) => {
        const date = new Date(value);
        return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    };
    function open(message) {
        view.hidden = !message;
        document.getElementById('message-placeholder').hidden = Boolean(message) || !store.all().length;
        status.textContent = '';
        if (!message)
            return;
        document.getElementById('view-date').textContent = longDate(message.createdAt);
        document.getElementById('view-name').textContent = message.name;
        const email = document.getElementById('view-email');
        email.textContent = message.email;
        email.href = `mailto:${message.email}`;
        document.getElementById('view-text').textContent = message.message;
        const reply = document.getElementById('view-reply');
        const quote = message.message.split('\n').map(line => `> ${line}`).join('\n');
        reply.href = `mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent('Your message to Sodam Pastry')}&body=${encodeURIComponent(`Hello ${format.firstName(message.name)},\n\n\n\n${quote}`)}`;
        document.getElementById('view-unread').hidden = !message.read;
    }
    function render() {
        const messages = store.all();
        const unread = messages.filter(message => !message.read);
        document.querySelector('[data-count="all"]').textContent = String(messages.length);
        document.querySelector('[data-count="unread"]').textContent = String(unread.length);
        const visible = filter === 'unread' ? unread : messages;
        list.replaceChildren(...visible.map(message => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `message-row${message.read ? '' : ' is-unread'}${message.id === selectedId ? ' is-selected' : ''}`;
            button.dataset.id = message.id;
            button.setAttribute('aria-pressed', String(message.id === selectedId));
            const top = document.createElement('span');
            top.className = 'message-row__top';
            if (!message.read) {
                const dot = document.createElement('span');
                dot.className = 'dot';
                top.append(dot);
            }
            const name = document.createElement('span');
            name.className = 'message-row__name';
            name.textContent = message.name;
            const date = document.createElement('span');
            date.className = 'message-row__date';
            date.textContent = format.date(message.createdAt, { day: 'numeric', month: 'short' });
            top.append(name, date);
            const preview = document.createElement('span');
            preview.className = 'message-row__preview';
            preview.textContent = message.message;
            if (!message.read) {
                const hidden = document.createElement('span');
                hidden.className = 'visually-hidden';
                hidden.textContent = 'Unread. ';
                button.append(hidden);
            }
            button.append(top, preview);
            item.append(button);
            return item;
        }));
        const empty = document.getElementById('message-empty');
        empty.hidden = visible.length > 0;
        document.getElementById('message-empty-title').textContent = messages.length ? 'Everything is read' : 'No messages yet';
        document.getElementById('message-empty-text').textContent = messages.length
            ? 'Choose “All” to see the notes you have already opened.'
            : 'Notes sent from the contact page will appear here.';
        open(messages.find(message => message.id === selectedId));
    }
    function choose(id) {
        selectedId = id;
        const message = store.all().find(item => item.id === id);
        if (message && !message.read)
            store.update(id, { read: true }); // saving re-draws the list
        else
            render();
        history.replaceState(null, '', `${location.pathname}?id=${encodeURIComponent(id)}`);
    }
    list.addEventListener('click', event => {
        const button = event.target.closest('[data-id]');
        if (!button)
            return;
        choose(button.dataset.id);
        view.focus();
    });
    document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
        filter = button.dataset.filter;
        document.querySelectorAll('[data-filter]').forEach(item => {
            item.classList.toggle('is-active', item === button);
            item.setAttribute('aria-pressed', String(item === button));
        });
        render();
    }));
    document.getElementById('view-unread').addEventListener('click', () => {
        if (!selectedId)
            return;
        store.update(selectedId, { read: false });
        status.textContent = 'Marked as unread.';
    });
    document.getElementById('view-delete').addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('close', () => {
        if (dialog.returnValue !== 'remove' || !selectedId) {
            document.getElementById('view-delete').focus();
            return;
        }
        const removed = selectedId;
        selectedId = null;
        store.remove(removed);
        history.replaceState(null, '', location.pathname);
        (list.querySelector('[data-id]') || document.getElementById('main'))?.focus();
    });
    document.addEventListener('sodam:data-changed', event => { if (!event.detail.key || event.detail.key === store.key)
        render(); });
    // Opened from the overview: mark it read
    if (selectedId && store.all().some(message => message.id === selectedId))
        choose(selectedId);
    else
        render();
})();
