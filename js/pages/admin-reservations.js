"use strict";
(function () {
    const list = document.getElementById('reservation-list');
    if (!list)
        return;
    if (!window.SodamAuth.requireLogin('login.html'))
        return;
    const store = window.ReservationsStore;
    const showDate = (value) => window.SodamFormat.date(value) || 'Date not set';
    const labels = window.SodamConstants.reservationStatuses;
    // The one sensible next step from each status
    const nextStatus = {
        new: 'confirmed', confirmed: 'deposit-paid', 'deposit-paid': 'ready', ready: 'completed', cancelled: 'new'
    };
    const params = new URLSearchParams(location.search);
    const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
    const isFilter = (value) => value === 'all' || value === 'upcoming' || (value || '') in labels;
    let filter = isFilter(params.get('status')) ? params.get('status') : 'all';
    let day = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : null;
    let search = '';
    let selectedId = params.get('id');
    /** The reservations in the list right now, for the export. */
    let shown = [];
    // Still to be made: not cancelled or completed, and not in the past
    const isUpcoming = (record) => !['cancelled', 'completed'].includes(record.status) && (record.date || '') >= today;
    const actionStatus = document.createElement('p');
    actionStatus.className = 'field__help';
    actionStatus.setAttribute('role', 'status');
    actionStatus.setAttribute('aria-live', 'polite');
    document.getElementById('closer-look').querySelector('.closer-look__actions').before(actionStatus);
    const { money } = window.SodamFormat;
    // ---------- Price, deposit and private notes ----------
    const moneyForm = document.getElementById('money-form');
    const quoteInput = document.getElementById('look-quote');
    const depositInput = document.getElementById('look-deposit');
    const notesInput = document.getElementById('look-notes');
    const moneyStatus = document.getElementById('money-status');
    const depositHelp = document.getElementById('look-deposit-help');
    /** '' is "not set"; anything else must be a whole number of dinars. */
    const amount = (input) => {
        const text = input.value.trim();
        if (!text)
            return undefined;
        const value = Number(text);
        return Number.isInteger(value) && value >= 0 && value <= 10_000_000 ? value : NaN;
    };
    function explainDeposit() {
        const quote = amount(quoteInput);
        const deposit = amount(depositInput);
        const percent = window.SodamConfig.rules().depositPercent;
        const parts = [];
        if (quote && percent && !deposit)
            parts.push(`${percent}% of the quote is ${money(Math.round((quote * percent) / 100 / 50) * 50)}.`);
        if (quote && deposit && deposit <= quote)
            parts.push(`Left to pay: ${money(quote - deposit)}.`);
        depositHelp.textContent = parts.join(' ') || 'Write it once it has arrived.';
    }
    function fillMoney(record) {
        const same = moneyForm.dataset.id === record.id;
        moneyForm.dataset.id = record.id;
        quoteInput.value = record.quote === undefined ? '' : String(record.quote);
        depositInput.value = record.depositReceived === undefined ? '' : String(record.depositReceived);
        notesInput.value = record.ownerNotes || '';
        if (!same) {
            moneyStatus.textContent = '';
            moneyForm.querySelectorAll('.field').forEach(field => field.classList.remove('is-invalid'));
            [quoteInput, depositInput].forEach(input => input.removeAttribute('aria-invalid'));
        }
        explainDeposit();
    }
    function saveMoney() {
        const id = moneyForm.dataset.id;
        if (!id || !store.find(id))
            return;
        const quote = amount(quoteInput);
        const deposit = amount(depositInput);
        const wrong = (input, bad) => {
            input.closest('.field').classList.toggle('is-invalid', bad);
            if (bad)
                input.setAttribute('aria-invalid', 'true');
            else
                input.removeAttribute('aria-invalid');
        };
        wrong(quoteInput, Number.isNaN(quote));
        wrong(depositInput, Number.isNaN(deposit) || (deposit !== undefined && quote !== undefined && deposit > quote));
        if (Number.isNaN(quote) || Number.isNaN(deposit)) {
            moneyStatus.textContent = 'Write whole dinars, without spaces or decimals.';
            return;
        }
        if (deposit !== undefined && quote !== undefined && deposit > quote) {
            moneyStatus.textContent = 'The deposit is more than the quote.';
            return;
        }
        const notes = notesInput.value.trim();
        try {
            store.update(id, { quote, depositReceived: deposit, ownerNotes: notes || undefined });
            moneyStatus.textContent = `Saved for ${id}.`;
        }
        catch (error) {
            moneyStatus.textContent = 'Could not save in this browser. Please try again.';
        }
    }
    moneyForm.addEventListener('input', explainDeposit);
    moneyForm.addEventListener('change', saveMoney);
    moneyForm.addEventListener('submit', event => { event.preventDefault(); saveMoney(); });
    // The sample requests in the HTML are added once, on the first visit, and never again after a delete
    function seedDemoRows() {
        const flag = window.SodamConstants.keys.demoAdded;
        if (window.SodamStorage.read(flag, false))
            return;
        window.SodamStorage.write(flag, true);
        if (store.all().length)
            return;
        const records = [...list.querySelectorAll('.reservation-card')].map((card) => {
            const date = card.querySelector('time')?.dateTime || '';
            return {
                id: card.dataset.id,
                status: (card.dataset.status || 'new'),
                name: card.querySelector('.reservation-card__name')?.textContent || 'Customer',
                pastryName: card.querySelector('.reservation-card__title')?.textContent || 'Pastry',
                size: card.querySelector('.reservation-card__size')?.textContent || '',
                date,
                time: card.querySelector('.reservation-card__time')?.textContent.replace('–', '-') || '',
                fulfilment: 'delivery', city: 'Algiers', phone: '', quantity: 1,
                ...(card.dataset.id === 'SD-0107' ? {
                    phone: document.getElementById('look-phone').textContent,
                    street: '12 Rue des Jasmins', area: 'Hydra', city: 'Algiers',
                    message: 'Happy birthday, Lina', allergies: 'No nuts, please. Blush flowers.'
                } : {})
            };
        });
        if (records.length)
            store.saveAll(records);
    }
    function renderPanel(record) {
        const panel = document.getElementById('closer-look');
        actionStatus.textContent = '';
        if (!record) {
            panel.hidden = true;
            return;
        }
        panel.hidden = false;
        panel.dataset.id = record.id;
        const set = (id, value) => { const node = document.getElementById(id); if (node)
            node.textContent = value || 'Not provided'; };
        set('look-ref', record.id);
        set('look-name', record.name);
        set('look-first-name', (record.name || '').split(' ')[0]);
        set('look-phone', record.phone);
        set('look-email', record.email || 'No email given');
        const pickup = record.fulfilment === 'pickup';
        set('look-where', pickup ? 'Pickup at the kitchen' : `Delivery · ${record.street || 'Address to confirm'}`);
        set('look-area', [record.area, record.city].filter(Boolean).join(', '));
        document.getElementById('look-area').hidden = pickup;
        set('look-when', `${showDate(record.date)} · ${(record.time || '').replace('-', '–')}`);
        set('look-pastry', `${record.pastryName || 'Pastry'} · ${record.size || ''}`);
        const quantity = Number(record.quantity) || 1;
        set('look-servings', `${record.servings || record.size || ''} · ${quantity} ${quantity === 1 ? 'item' : 'items'}`);
        const idea = document.getElementById('look-idea');
        idea.hidden = !record.idea;
        idea.textContent = `Idea: ${[record.occasion, record.flavours, record.idea].filter(Boolean).join(' · ')}`;
        set('look-message', record.message ? `Message: “${record.message}”` : 'No cake message.');
        set('look-allergies', record.allergies || 'No allergies or special requests.');
        set('look-photo', `Inspiration photos: ${record.inspiration?.length || 0}`);
        document.getElementById('look-photos').replaceChildren(...(record.inspiration || []).map((src, index) => {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = src;
            link.download = `${record.id}-inspiration-${index + 1}.jpg`;
            link.setAttribute('aria-label', `Download inspiration photo ${index + 1}`);
            const image = document.createElement('img');
            image.src = src;
            image.alt = `Inspiration photo ${index + 1}`;
            link.append(image);
            item.append(link);
            return item;
        }));
        const badge = document.getElementById('look-status');
        badge.textContent = labels[record.status] || 'New';
        badge.className = `chip chip--status chip--${record.status}`;
        const next = nextStatus[record.status];
        const advance = panel.querySelector('[data-action="advance"]');
        advance.hidden = !next;
        if (next)
            set('advance-label', record.status === 'cancelled' ? 'Reopen request' : `Mark ${labels[next].toLowerCase()}`);
        const finished = ['completed', 'cancelled'].includes(record.status);
        panel.querySelector('[data-action="cancel"]').hidden = finished;
        panel.querySelector('[data-action="delete"]').hidden = !finished;
        const digits = (record.phone || '').replace(/\D/g, '');
        const whatsapp = document.getElementById('look-whatsapp');
        const message = `Hello ${record.name || 'there'}, I’m contacting you from Sodam Pastry about your reservation ${record.id}.`;
        whatsapp.href = digits ? window.SodamWhatsApp.link(digits, message) : window.SodamWhatsApp.messageLink(message);
        fillMoney(record);
    }
    const matches = (record) => !search || [record.id, record.name, record.phone, record.email, record.pastryName, record.ownerNotes]
        .some(value => (value || '').toLowerCase().includes(search));
    function render() {
        const records = store.all().sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        const counts = { all: records.length, upcoming: 0, new: 0, confirmed: 0, 'deposit-paid': 0, ready: 0, completed: 0, cancelled: 0 };
        records.forEach(record => {
            counts[record.status] = (counts[record.status] || 0) + 1;
            if (isUpcoming(record))
                counts.upcoming++;
        });
        Object.entries(counts).forEach(([key, value]) => {
            const node = document.querySelector(`[data-count="${key}"]`);
            if (node)
                node.textContent = String(value);
            const stat = document.getElementById(`count-${key}`);
            if (stat)
                stat.textContent = String(value).padStart(2, '0');
        });
        const byDate = filter === 'upcoming' || Boolean(day);
        const visible = records
            .filter(record => filter === 'all' || (filter === 'upcoming' ? isUpcoming(record) : record.status === filter))
            .filter(record => !day || record.date === day)
            .filter(matches)
            .sort((a, b) => (byDate ? `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`) : 0));
        list.replaceChildren();
        visible.forEach(record => {
            const card = document.createElement('li');
            card.className = `reservation-card${record.status === 'new' ? ' is-new' : ''}${record.id === selectedId ? ' is-selected' : ''}`;
            card.dataset.id = record.id;
            card.dataset.status = record.status;
            const ref = document.createElement('p');
            ref.className = 'reservation-card__ref';
            ref.textContent = record.id;
            const name = document.createElement('h2');
            name.className = 'reservation-card__name';
            name.textContent = record.name || 'Customer';
            const pastry = document.createElement('div');
            pastry.className = 'reservation-card__pastry';
            const creation = record.creationId ? window.CreationsStore.find(record.creationId) : null;
            const img = document.createElement('img');
            img.className = 'reservation-card__img';
            img.src = record.pastryPhoto || creation?.photos?.[0] || '../assets/icons/sodam_logo.svg';
            img.alt = '';
            const pastryInfo = document.createElement('div');
            const pastryName = document.createElement('p');
            pastryName.className = 'reservation-card__title';
            pastryName.textContent = record.pastryName || 'Pastry';
            const size = document.createElement('p');
            size.className = 'reservation-card__size';
            size.textContent = record.size || '';
            pastryInfo.append(pastryName, size);
            if (record.quote !== undefined) {
                const price = document.createElement('p');
                price.className = 'reservation-card__money';
                price.textContent = `${money(record.quote)}${record.depositReceived ? ` · ${money(record.depositReceived)} received` : ''}`;
                pastryInfo.append(price);
            }
            pastry.append(img, pastryInfo);
            const when = document.createElement('p');
            when.className = 'reservation-card__date';
            const timeNode = document.createElement('time');
            timeNode.dateTime = record.date || '';
            timeNode.textContent = showDate(record.date);
            when.append(timeNode);
            const time = document.createElement('p');
            time.className = 'reservation-card__time';
            time.textContent = (record.time || '').replace('-', '–');
            const foot = document.createElement('div');
            foot.className = 'reservation-card__foot';
            const badge = document.createElement('span');
            badge.className = `chip chip--status chip--${record.status}`;
            badge.textContent = labels[record.status] || 'New';
            const review = document.createElement('button');
            review.className = 'link-button';
            review.type = 'button';
            review.dataset.action = 'review';
            review.setAttribute('aria-controls', 'closer-look');
            review.textContent = 'Review';
            review.setAttribute('aria-label', `Review request ${record.id}, ${record.name || 'Customer'}`);
            foot.append(badge, review);
            card.append(ref, name, pastry, when, time, foot);
            list.append(card);
        });
        const empty = document.getElementById('empty-state');
        empty.hidden = visible.length > 0;
        const deleteCancelled = document.getElementById('delete-cancelled');
        deleteCancelled.hidden = filter !== 'cancelled' || counts.cancelled === 0;
        deleteCancelled.textContent = `Delete all cancelled · ${counts.cancelled}`;
        shown = visible;
        const exportButton = document.getElementById('export-csv');
        exportButton.hidden = !visible.length;
        exportButton.textContent = `Export to a spreadsheet · ${visible.length}`;
        const name = filter === 'all' ? 'All reservations' : filter === 'upcoming' ? 'Upcoming reservations' : `${labels[filter]} reservations`;
        document.getElementById('list-label').textContent = `${name}${day ? ` · ${showDate(day)}` : ''} · ${byDate ? 'Soonest first' : 'Newest first'}`;
        const sheetLink = document.getElementById('day-sheet-link');
        sheetLink.hidden = !day;
        sheetLink.href = `day.html?date=${day || ''}`;
        const dateFilter = document.getElementById('date-filter');
        dateFilter.hidden = !day;
        document.getElementById('date-filter-text').textContent = day ? `Only ${showDate(day)}` : '';
        const selected = visible.find(record => record.id === selectedId) || visible[0] || null;
        selectedId = selected?.id || null;
        list.querySelectorAll('.reservation-card').forEach(card => {
            const chosen = card.dataset.id === selectedId;
            card.classList.toggle('is-selected', chosen);
            if (chosen)
                card.setAttribute('aria-current', 'true');
            else
                card.removeAttribute('aria-current');
        });
        renderPanel(selected);
    }
    function paintFilters() {
        document.querySelectorAll('[data-filter]').forEach(item => {
            const active = item.dataset.filter === filter;
            item.classList.toggle('is-active', active);
            item.setAttribute('aria-pressed', String(active));
        });
    }
    // Keeps the address in step, so a reload or a shared link opens the same view
    function remember() {
        const next = new URLSearchParams();
        if (filter !== 'all')
            next.set('status', filter);
        if (day)
            next.set('date', day);
        if (selectedId)
            next.set('id', selectedId);
        const query = next.toString();
        history.replaceState(null, '', `${location.pathname}${query ? `?${query}` : ''}`);
    }
    document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
        filter = button.dataset.filter;
        paintFilters();
        render();
        remember();
    }));
    document.getElementById('reservation-search').addEventListener('input', event => {
        search = event.target.value.trim().toLowerCase();
        render();
    });
    document.getElementById('date-filter-clear').addEventListener('click', () => {
        day = null;
        render();
        remember();
        document.getElementById('reservation-search').focus();
    });
    // A click anywhere on a card opens it beside the list; "Review" does the same from the keyboard
    const sideBySide = window.matchMedia('(min-width: 1200px)');
    list.addEventListener('click', event => {
        const target = event.target;
        const card = target.closest('.reservation-card');
        if (!card || (target.closest('a, button') && !target.closest('[data-action="review"]')))
            return;
        selectedId = card.dataset.id;
        list.querySelectorAll('.reservation-card').forEach(item => {
            const chosen = item.dataset.id === selectedId;
            item.classList.toggle('is-selected', chosen);
            if (chosen)
                item.setAttribute('aria-current', 'true');
            else
                item.removeAttribute('aria-current');
        });
        renderPanel(store.find(selectedId));
        remember();
        const panel = document.getElementById('closer-look');
        panel.scrollTop = 0;
        // Beside the list the panel is already in view; on smaller screens it is below, so go to it
        panel.focus({ preventScroll: sideBySide.matches });
    });
    // ---------- Deleting: one finished reservation, or every cancelled one ----------
    const dialog = document.getElementById('delete-dialog');
    const listStatus = document.createElement('p');
    listStatus.className = 'field__help';
    listStatus.setAttribute('role', 'status');
    document.querySelector('.list-head').after(listStatus);
    let pending = null;
    function askToDelete(ids, title, text, confirm, done, trigger) {
        if (!ids.length)
            return;
        pending = { ids, done, trigger };
        document.getElementById('delete-title').textContent = title;
        document.getElementById('delete-text').textContent = text;
        document.getElementById('confirm-delete').firstChild.textContent = `${confirm} `;
        listStatus.textContent = '';
        dialog.showModal();
    }
    dialog.addEventListener('close', () => {
        const job = pending;
        pending = null;
        if (!job)
            return;
        if (dialog.returnValue !== 'remove') {
            job.trigger.focus();
            return;
        }
        try {
            store.remove(job.ids); // saving re-draws the list
            if (job.ids.includes(selectedId || '')) {
                selectedId = null;
                render();
            }
            remember();
            listStatus.textContent = job.done;
        }
        catch (error) {
            listStatus.textContent = 'Could not delete in this browser. Please try again.';
        }
        (list.querySelector('[data-action="review"]') || document.getElementById('reservation-search')).focus();
    });
    document.getElementById('delete-cancelled').addEventListener('click', event => {
        const ids = store.all().filter(record => record.status === 'cancelled').map(record => record.id);
        const many = ids.length === 1 ? 'the cancelled reservation' : `all ${ids.length} cancelled reservations`;
        askToDelete(ids, `Delete ${many}?`, 'They will be removed from this browser for good, and the customers’ tracking links will no longer find them.', ids.length === 1 ? 'Delete it' : `Delete all ${ids.length}`, `${ids.length} cancelled ${ids.length === 1 ? 'reservation' : 'reservations'} deleted.`, event.currentTarget);
    });
    document.getElementById('closer-look').addEventListener('click', event => {
        const action = event.target.closest('[data-action]')?.dataset.action;
        const record = store.find(selectedId);
        if (action === 'delete' && record && ['completed', 'cancelled'].includes(record.status)) {
            askToDelete([record.id], `Delete ${record.id}, ${record.name || 'Customer'}?`, 'It will be removed from this browser for good, and the customer’s tracking link will no longer find it.', 'Delete reservation', `Reservation ${record.id} deleted.`, event.target);
            return;
        }
        const status = record?.status;
        const next = action === 'cancel' ? 'cancelled' : action === 'advance' && status ? nextStatus[status] : undefined;
        if (!next)
            return;
        try {
            const id = selectedId;
            store.update(id, { status: next });
            render();
            // The request may have left the list (another filter): keep showing it so the owner sees the change
            if (selectedId !== id) {
                selectedId = id;
                renderPanel(store.find(id));
            }
            actionStatus.textContent = `Reservation ${id} marked ${labels[next].toLowerCase()}.`;
        }
        catch (error) {
            actionStatus.textContent = 'Could not update this reservation in the browser. Please try again.';
        }
    });
    // ---------- Export: a CSV file that Excel, Numbers and Google Sheets open ----------
    const columns = [
        ['Reference', record => record.id],
        ['Status', record => labels[record.status]],
        ['Requested on', record => record.createdAt?.slice(0, 10)],
        ['Date', record => record.date],
        ['Time', record => record.time?.replace('-', '–')],
        ['Pastry', record => record.pastryName],
        ['Size', record => record.size],
        ['Servings', record => record.servings],
        ['Quantity', record => record.quantity],
        ['Delivery or pickup', record => (record.fulfilment === 'pickup' ? 'Pickup' : record.fulfilment === 'delivery' ? 'Delivery' : '')],
        ['Name', record => record.name],
        ['Phone', record => record.phone],
        ['Email', record => record.email],
        ['Street', record => record.street],
        ['Area', record => record.area],
        ['City', record => record.city],
        ['Occasion', record => record.occasion],
        ['Flavours', record => record.flavours],
        ['Idea', record => record.idea],
        ['Cake message', record => record.message],
        ['Allergies and requests', record => record.allergies],
        ['Inspiration photos', record => record.inspiration?.length || 0],
        ['Quote (DA)', record => record.quote],
        ['Deposit received (DA)', record => record.depositReceived],
        ['Left to pay (DA)', record => (record.quote === undefined ? undefined : record.quote - (record.depositReceived || 0))],
        ['Private notes', record => record.ownerNotes]
    ];
    function cell(value) {
        if (value === undefined || value === null)
            return '';
        let text = String(value);
        // A spreadsheet runs a cell that starts with = + - @ as a formula: a quote keeps it plain text
        if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text))
            text = `'${text}`;
        return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    }
    function toCsv(records) {
        const rows = [columns.map(([title]) => title), ...records.map(record => columns.map(([, value]) => value(record)))];
        // The byte order mark tells Excel the file is UTF-8, so accents and Arabic names stay readable
        return `\uFEFF${rows.map(row => row.map(cell).join(',')).join('\r\n')}\r\n`;
    }
    document.getElementById('export-csv').addEventListener('click', () => {
        if (!shown.length)
            return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([toCsv(shown)], { type: 'text/csv;charset=utf-8' }));
        link.download = `sodam-reservations-${today}.csv`;
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        listStatus.textContent = `${shown.length} ${shown.length === 1 ? 'reservation' : 'reservations'} exported. Open the file with Excel, Numbers or Google Sheets.`;
    });
    document.getElementById('view-all')?.addEventListener('click', () => {
        filter = 'all';
        const all = document.querySelector('[data-filter="all"]');
        all?.click();
    });
    document.addEventListener('sodam:data-changed', event => { if (!event.detail.key || event.detail.key === store.key)
        render(); });
    const strip = document.getElementById('rules-strip');
    if (strip) {
        const rule = window.SodamConfig.rules();
        strip.textContent = `${rule.dailyLimit} ${rule.dailyLimit === 1 ? 'order' : 'orders'} a day · ${rule.depositPercent}% deposit`;
    }
    // ---------- A reminder to keep a copy (made on the overview) ----------
    function nudge() {
        const last = window.SodamStorage.read(window.SodamConstants.keys.lastBackup, null);
        const days = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86_400_000) : null;
        const late = store.all().length > 0 && (days === null || days >= 14);
        document.getElementById('backup-nudge').hidden = !late;
        document.getElementById('backup-nudge-text').textContent = days === null
            ? 'These reservations live only in this browser, and no copy has been made yet.'
            : `Your last copy is ${days} days old.`;
    }
    document.addEventListener('sodam:data-changed', nudge);
    seedDemoRows();
    nudge();
    paintFilters();
    render();
})();
