"use strict";
/* The owner's reservation rules (admin/rules.html), with a preview of what customers see. */
(function () {
    const form = document.getElementById('rules-form');
    if (!form)
        return;
    if (!window.SodamAuth.requireLogin('login.html'))
        return;
    const config = window.SodamConfig;
    const format = window.SodamFormat;
    const status = document.getElementById('rules-status');
    const undo = document.getElementById('rules-undo');
    const savebar = document.getElementById('savebar');
    const closedList = document.getElementById('closed-list');
    const closedMessage = document.getElementById('closed-message');
    const fromInput = document.getElementById('closed-from');
    const toInput = document.getElementById('closed-to');
    const noteInput = document.getElementById('closed-note');
    const numbers = [...form.querySelectorAll('input[type="number"]')];
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const ymd = (date) => date.toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
    const today = ymd(new Date());
    const shortDate = (value) => format.date(value, { day: 'numeric', month: 'short', year: 'numeric' });
    const period = (item) => (item.from === item.to ? shortDate(item.from) : `${shortDate(item.from)} – ${shortDate(item.to)}`);
    /** Saved rules without the closed dates that are over: they leave the list by themselves. */
    const current = () => {
        const rules = config.rules();
        return { ...rules, closedDates: rules.closedDates.filter(item => item.to >= today) };
    };
    let saved = current();
    let closedDates = [];
    fromInput.min = today;
    toInput.min = today;
    // ---------- Form <-> rules ----------
    function fill(rules) {
        numbers.forEach(input => { input.value = String(rules[input.name]); });
        form.querySelectorAll('[name="timeSlots"]').forEach(input => { input.checked = rules.timeSlots.includes(input.value); });
        form.querySelectorAll('[name="closedWeekdays"]').forEach(input => { input.checked = rules.closedWeekdays.includes(Number(input.value)); });
        closedDates = rules.closedDates.map(item => ({ ...item }));
    }
    function collect() {
        const number = (name) => Number(numbers.find(input => input.name === name).value);
        const checked = (name) => [...form.querySelectorAll(`[name="${name}"]:checked`)].map(input => input.value);
        return {
            dailyLimit: number('dailyLimit'), noticeHours: number('noticeHours'), customCakeNoticeDays: number('customCakeNoticeDays'), depositPercent: number('depositPercent'),
            timeSlots: window.SodamConstants.timeSlots.filter(slot => checked('timeSlots').includes(slot)),
            closedWeekdays: checked('closedWeekdays').map(Number).sort(),
            closedDates: [...closedDates].sort((a, b) => a.from.localeCompare(b.from))
        };
    }
    const same = (a, b) => Object.keys(a)
        .every(key => JSON.stringify(a[key]) === JSON.stringify(b[key]));
    const isDirty = () => !same(collect(), saved);
    // ---------- Closed dates ----------
    function renderClosed() {
        closedList.replaceChildren(...closedDates.map((item, index) => {
            const li = document.createElement('li');
            li.className = 'closed-list__item';
            const text = document.createElement('span');
            text.className = 'closed-list__text';
            const when = document.createElement('span');
            when.className = 'closed-list__when';
            when.textContent = period(item);
            text.append(when);
            if (item.note) {
                const note = document.createElement('span');
                note.className = 'closed-list__note';
                note.textContent = item.note;
                text.append(note);
            }
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'link-button';
            remove.dataset.remove = String(index);
            remove.textContent = 'Remove';
            remove.setAttribute('aria-label', `Remove ${period(item)}`);
            li.append(text, remove);
            return li;
        }));
        document.getElementById('closed-empty').hidden = closedDates.length > 0;
    }
    function showClosedMessage(text) {
        closedMessage.textContent = text;
        closedMessage.hidden = !text;
    }
    document.getElementById('closed-add').addEventListener('click', () => {
        const from = fromInput.value;
        const to = toInput.value || from;
        if (!from) {
            showClosedMessage('Choose the first closed day.');
            fromInput.focus();
            return;
        }
        if (from < today) {
            showClosedMessage('Choose a day from today on.');
            fromInput.focus();
            return;
        }
        if (to < from) {
            showClosedMessage('The last day must be on or after the first one.');
            toInput.focus();
            return;
        }
        showClosedMessage('');
        const note = noteInput.value.trim();
        closedDates.push(note ? { from, to, note } : { from, to });
        closedDates.sort((a, b) => a.from.localeCompare(b.from));
        fromInput.value = toInput.value = noteInput.value = '';
        changed();
        status.textContent = `${period({ from, to })} added. Save to keep it.`;
    });
    // The last day can't be before the first one
    fromInput.addEventListener('change', () => { toInput.min = fromInput.value || today; });
    closedList.addEventListener('click', event => {
        const button = event.target.closest('[data-remove]');
        if (!button)
            return;
        const [removed] = closedDates.splice(Number(button.dataset.remove), 1);
        if (!removed)
            return;
        changed();
        status.textContent = `${period(removed)} removed. Save to keep the change.`;
        (closedList.querySelector('[data-remove]') || fromInput).focus();
    });
    // ---------- Steppers, switches and days ----------
    form.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => {
        const input = document.getElementById(button.getAttribute('aria-controls'));
        const value = Math.round(Number(input.value) || 0) + Number(button.dataset.step);
        input.value = String(Math.min(Number(input.max), Math.max(Number(input.min), value)));
        changed();
    }));
    // Keep at least one window and one open day
    form.addEventListener('change', event => {
        const input = event.target;
        if (input.name === 'timeSlots' && !form.querySelector('[name="timeSlots"]:checked')) {
            input.checked = true;
            status.textContent = 'Keep at least one time window open.';
            return;
        }
        if (input.name === 'closedWeekdays' && !form.querySelector('[name="closedWeekdays"]:not(:checked)')) {
            input.checked = false;
            status.textContent = 'Keep at least one day of the week open.';
            return;
        }
        if (input.closest('.closed-add'))
            return;
        changed();
    });
    numbers.forEach(input => input.addEventListener('input', () => changed()));
    // ---------- Preview ----------
    function preview(rules) {
        const list = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0] || '');
        const plural = (name) => `${name}s`;
        const open = (date) => !config.closedReason(date, rules);
        const perDay = new Map();
        window.ReservationsStore.all().forEach(item => { if (item.date && item.status !== 'cancelled')
            perDay.set(item.date, (perDay.get(item.date) || 0) + 1); });
        const isFull = (date) => (perDay.get(date) || 0) >= rules.dailyLimit;
        // Earliest day a new order can be made for: after the notice, with a window that starts late enough
        const lastStart = Math.max(...rules.timeSlots.map(slot => Number(slot.slice(0, 2))));
        const earliest = (hours) => {
            const start = Date.now() + hours * 3600 * 1000;
            for (let day = 0; day < 120; day++) {
                const date = new Date();
                date.setHours(12, 0, 0, 0);
                date.setDate(date.getDate() + day);
                const key = ymd(date);
                const latest = new Date(date);
                latest.setHours(lastStart, 0, 0, 0);
                if (latest.getTime() >= start && open(key) && !isFull(key))
                    return format.date(key, { weekday: 'long', day: 'numeric', month: 'long' });
            }
            return 'none in the next four months';
        };
        const upcoming = rules.closedDates.filter(item => item.to >= today);
        const customHours = Math.max(rules.noticeHours, rules.customCakeNoticeDays * 24);
        const duration = (hours) => (hours > 48 && hours % 24 === 0 ? `${hours / 24} days` : `${hours} hours`);
        const lines = [
            `Up to ${rules.dailyLimit} ${rules.dailyLimit === 1 ? 'order' : 'orders'} a day.`,
            `Book at least ${duration(rules.noticeHours)} ahead, and ${duration(customHours)} for a custom cake.`,
            rules.depositPercent ? `A ${rules.depositPercent}% deposit once you confirm the price.` : 'No deposit.',
            `Time windows: ${list(rules.timeSlots.map(slot => format.timeRange(slot)))}.`,
            rules.closedWeekdays.length ? `No orders on ${list(rules.closedWeekdays.map(day => plural(dayNames[day])))}.` : 'Open every day of the week.',
            upcoming.length ? `Closed ${list(upcoming.slice(0, 3).map(item => period(item) + (item.note ? ` (${item.note})` : '')))}${upcoming.length > 3 ? ', and more' : ''}.` : 'No closed dates planned.',
            `Earliest date for a new order: ${earliest(rules.noticeHours)}. For a custom cake: ${earliest(customHours)}.`
        ];
        document.getElementById('preview-lines').replaceChildren(...lines.map(text => {
            const li = document.createElement('li');
            li.textContent = text;
            return li;
        }));
        // Five weeks, from the Monday of this week
        const first = new Date();
        first.setHours(12, 0, 0, 0);
        first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
        const table = document.createElement('table');
        table.className = 'mini-calendar__table';
        const head = table.createTHead().insertRow();
        for (let index = 0; index < 7; index++) {
            const date = new Date(first);
            date.setDate(first.getDate() + index);
            const th = document.createElement('th');
            th.scope = 'col';
            const abbr = document.createElement('abbr');
            abbr.title = date.toLocaleDateString('en-GB', { weekday: 'long' });
            abbr.textContent = date.toLocaleDateString('en-GB', { weekday: 'narrow' });
            th.append(abbr);
            head.append(th);
        }
        const body = table.createTBody();
        for (let week = 0; week < 5; week++) {
            const row = body.insertRow();
            for (let index = 0; index < 7; index++) {
                const date = new Date(first);
                date.setDate(first.getDate() + week * 7 + index);
                const key = ymd(date);
                const reason = config.closedReason(key, rules);
                const state = key < today ? 'past' : reason ? 'closed' : isFull(key) ? 'full' : 'open';
                const cell = row.insertCell();
                cell.className = `mini-calendar__day is-${state}${key === today ? ' is-today' : ''}`;
                const number = document.createElement('span');
                number.textContent = String(date.getDate());
                number.setAttribute('aria-hidden', 'true');
                const label = document.createElement('span');
                label.className = 'visually-hidden';
                label.textContent = `${format.date(key, { weekday: 'long', day: 'numeric', month: 'long' })}: ${state === 'past' ? 'past' : state === 'closed' ? `closed, ${reason}` : state}`;
                cell.append(number, label);
                if (state === 'closed')
                    cell.title = reason;
            }
        }
        const caption = table.createCaption();
        caption.className = 'mini-calendar__caption';
        caption.textContent = `${format.date(first, { day: 'numeric', month: 'long' })} to ${format.date(new Date(first.getFullYear(), first.getMonth(), first.getDate() + 34), { day: 'numeric', month: 'long' })}`;
        document.getElementById('preview-calendar').replaceChildren(table);
    }
    // ---------- Saving ----------
    function changed() {
        renderClosed();
        const dirty = isDirty();
        undo.disabled = !dirty;
        savebar.classList.toggle('is-dirty', dirty);
        status.textContent = dirty ? 'You have changes that are not saved yet.' : 'All changes are saved.';
        const rules = collect();
        if (numbers.every(input => input.checkValidity()))
            preview(rules);
    }
    function firstInvalidNumber() {
        for (const input of numbers) {
            const field = input.closest('.field');
            const valid = input.value !== '' && input.checkValidity();
            field.classList.toggle('is-invalid', !valid);
            if (!valid)
                return input;
        }
        return null;
    }
    form.addEventListener('submit', event => {
        event.preventDefault();
        const invalid = firstInvalidNumber();
        if (invalid) {
            const label = form.querySelector(`label[for="${invalid.id}"]`).textContent;
            status.textContent = `${label}: ${document.getElementById(`${invalid.id}-help`).textContent}`;
            invalid.focus();
            return;
        }
        try {
            config.setRules(collect());
            saved = current();
            fill(saved);
            changed();
            status.textContent = 'Saved. The reservation calendar follows these rules now.';
        }
        catch (error) {
            status.textContent = error.message;
        }
    });
    undo.addEventListener('click', () => {
        fill(saved);
        numbers.forEach(input => input.closest('.field').classList.remove('is-invalid'));
        changed();
        status.textContent = 'Back to the saved rules.';
    });
    window.addEventListener('beforeunload', event => { if (isDirty())
        event.preventDefault(); });
    // New reservations change which days are full in the preview
    document.addEventListener('sodam:data-changed', event => {
        if (!event.detail.key || event.detail.key === window.ReservationsStore.key)
            changed();
    });
    fill(saved);
    changed();
})();
