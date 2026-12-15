"use strict";
/* The owner's overview (admin/index.html): numbers, the next two weeks, and what needs an answer. */
(function () {
    const capacity = document.getElementById('capacity');
    if (!document.body.classList.contains('page-admin-overview'))
        return;
    if (!window.SodamAuth.requireLogin('login.html'))
        return;
    const reservations = window.ReservationsStore;
    const messages = window.MessagesStore;
    const creations = window.CreationsStore;
    const config = window.SodamConfig;
    const format = window.SodamFormat;
    const statusNames = window.SodamConstants.reservationStatuses;
    const ymd = (date) => date.toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
    const addDays = (date, days) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
    const today = new Date();
    const todayYmd = ymd(today);
    const active = (record) => !['cancelled', 'completed'].includes(record.status);
    const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
    /** The full sentence for screen readers, as hidden text: the short visible text stays out of the way (aria-hidden). */
    function describe(link, text) {
        const hidden = document.createElement('span');
        hidden.className = 'visually-hidden';
        hidden.textContent = text;
        link.append(hidden);
    }
    // ---------- Heading ----------
    const hour = today.getHours();
    document.getElementById('greeting').textContent = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    document.getElementById('today-label').textContent = format.date(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    function setKpi(name, value, note, attention = false) {
        const card = document.querySelector(`[data-kpi="${name}"]`);
        card.querySelector('.kpi__number').textContent = String(value);
        if (note)
            card.querySelector('.kpi__note').textContent = note;
        card.classList.toggle('is-attention', attention);
    }
    /** One line of a small list: a link with a title, a smaller line and something on the right. */
    function row(href, title, sub, meta, options = {}) {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'mini-list__item';
        link.href = href;
        if (options.image !== undefined) {
            const image = document.createElement('img');
            image.className = 'mini-list__thumb';
            image.src = options.image;
            image.alt = '';
            link.append(image);
        }
        if (options.dot) {
            const dot = document.createElement('span');
            dot.className = 'dot';
            dot.setAttribute('aria-hidden', 'true');
            link.append(dot);
        }
        const main = document.createElement('span');
        main.className = 'mini-list__main';
        const strong = document.createElement('span');
        strong.className = 'mini-list__title';
        strong.textContent = title;
        const small = document.createElement('span');
        small.className = 'mini-list__sub';
        small.textContent = sub;
        main.append(strong, small);
        const side = document.createElement('span');
        side.className = 'mini-list__meta';
        side.textContent = meta;
        link.append(main, side);
        item.append(link);
        return item;
    }
    function fill(listId, emptyId, items) {
        document.getElementById(listId).replaceChildren(...items);
        document.getElementById(emptyId).hidden = items.length > 0;
    }
    const photoOf = (record) => record.pastryPhoto || (record.creationId && creations.find(record.creationId)?.photos?.[0]) || '../assets/icons/sodam_logo.svg';
    function facts(id, pairs) {
        const list = document.getElementById(id);
        list.replaceChildren(...pairs.flatMap(([term, value]) => {
            const wrap = document.createElement('div');
            wrap.className = 'facts__item';
            const dt = document.createElement('dt');
            dt.textContent = term;
            const dd = document.createElement('dd');
            dd.textContent = value;
            wrap.append(dt, dd);
            return [wrap];
        }));
    }
    function render() {
        const all = reservations.all();
        const rules = config.rules();
        const weekEnd = ymd(addDays(today, 6));
        // ---------- Numbers ----------
        const fresh = all.filter(record => record.status === 'new');
        const week = all.filter(record => active(record) && record.status !== 'new' && (record.date || '') >= todayYmd && (record.date || '') <= weekEnd);
        const deposits = all.filter(record => record.status === 'confirmed' && rules.depositPercent > 0);
        const unread = messages.all().filter(message => !message.read);
        setKpi('new', fresh.length, fresh.length ? 'Waiting for your reply' : 'All answered', fresh.length > 0);
        setKpi('week', week.length, week.length ? `${plural(week.filter(record => record.date === todayYmd).length, 'order', 'orders')} today` : 'Nothing confirmed yet');
        setKpi('deposits', deposits.length, rules.depositPercent > 0 ? `${rules.depositPercent}% of each confirmed order` : 'No deposit asked');
        setKpi('messages', unread.length, unread.length ? 'From the contact page' : 'All read', unread.length > 0);
        // ---------- The next two weeks ----------
        const perDay = new Map();
        all.forEach(record => { if (record.date && record.status !== 'cancelled')
            perDay.set(record.date, (perDay.get(record.date) || 0) + 1); });
        document.getElementById('capacity-sub').textContent = `Orders per day, out of your limit of ${rules.dailyLimit}. ${view === 'month' ? 'A day opens its day sheet.' : 'A day opens its reservations.'}`;
        capacity.replaceChildren(...Array.from({ length: 14 }, (_, index) => {
            const date = addDays(today, index);
            const key = ymd(date);
            const count = perDay.get(key) || 0;
            const closed = config.closedReason(key, rules);
            const full = !closed && count >= rules.dailyLimit;
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.className = `capacity__day${closed ? ' is-closed' : ''}${full ? ' is-full' : ''}${index === 0 ? ' is-today' : ''}`;
            link.href = `reservations.html?date=${key}`;
            const long = format.date(date, { weekday: 'long', day: 'numeric', month: 'long' });
            describe(link, closed ? `${long}: closed, ${closed}${count ? `, ${plural(count, 'order', 'orders')}` : ''}`
                : `${long}: ${count} of ${rules.dailyLimit} orders${full ? ', full' : ''}`);
            const bar = document.createElement('span');
            bar.className = 'capacity__bar';
            const fillBar = document.createElement('span');
            fillBar.className = 'capacity__fill';
            fillBar.style.blockSize = `${Math.min(100, (count / rules.dailyLimit) * 100)}%`;
            bar.append(fillBar);
            const number = document.createElement('span');
            number.className = 'capacity__count';
            number.textContent = closed ? '–' : `${count}/${rules.dailyLimit}`;
            const weekday = document.createElement('span');
            weekday.className = 'capacity__weekday';
            weekday.textContent = format.date(date, { weekday: 'short' });
            const dayNumber = document.createElement('span');
            dayNumber.className = 'capacity__date';
            dayNumber.textContent = String(date.getDate());
            [number, bar, weekday, dayNumber].forEach(node => node.setAttribute('aria-hidden', 'true'));
            link.append(number, bar, weekday, dayNumber);
            item.append(link);
            return item;
        }));
        renderMonth(perDay, rules);
        // ---------- Lists ----------
        fill('reply-list', 'reply-empty', fresh
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
            .slice(0, 5)
            .map(record => row(`reservations.html?status=new&id=${encodeURIComponent(record.id)}`, record.name || 'Customer', record.pastryName || 'Pastry', `${format.date(record.date, { day: 'numeric', month: 'short' })}\n${record.id}`, { image: photoOf(record) })));
        fill('upcoming-list', 'upcoming-empty', all
            .filter(record => active(record) && record.status !== 'new' && (record.date || '') >= todayYmd)
            .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
            .slice(0, 5)
            .map(record => row(`reservations.html?status=upcoming&id=${encodeURIComponent(record.id)}`, record.name || 'Customer', `${record.pastryName || 'Pastry'} · ${statusNames[record.status]}`, `${record.date === todayYmd ? 'Today' : format.date(record.date, { weekday: 'short', day: 'numeric', month: 'short' })}\n${format.timeRange(record.time)}`, { image: photoOf(record) })));
        fill('message-list', 'message-empty', messages.all().slice(0, 4).map(message => row(`messages.html?id=${encodeURIComponent(message.id)}`, message.name, message.message, format.date(message.createdAt, { day: 'numeric', month: 'short' }), { dot: !message.read })));
        // ---------- Rules and collection ----------
        const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        const upcomingClosed = rules.closedDates.filter(period => period.to >= todayYmd);
        facts('rules-summary', [
            ['Orders per day', String(rules.dailyLimit)],
            ['Notice', `${rules.noticeHours > 48 && rules.noticeHours % 24 === 0 ? `${rules.noticeHours / 24} days` : `${rules.noticeHours} hours`} · custom cakes ${Math.max(rules.customCakeNoticeDays, Math.ceil(rules.noticeHours / 24))} days`],
            ['Deposit', rules.depositPercent ? `${rules.depositPercent}%` : 'None'],
            ['Time windows', rules.timeSlots.map(slot => format.timeRange(slot)).join(', ')],
            ['Days off', rules.closedWeekdays.length ? rules.closedWeekdays.map(day => days[day]).join(', ') : 'None'],
            ['Closed dates', upcomingClosed.length
                    ? upcomingClosed.slice(0, 2).map(period => (period.from === period.to ? format.date(period.from, { day: 'numeric', month: 'short' })
                        : `${format.date(period.from, { day: 'numeric', month: 'short' })} – ${format.date(period.to, { day: 'numeric', month: 'short' })}`)).join(', ')
                        + (upcomingClosed.length > 2 ? ` and ${upcomingClosed.length - 2} more` : '')
                    : 'None planned']
        ]);
        const collection = creations.all();
        const published = creations.published();
        const chosen = published.filter(item => item.signature).length;
        facts('collection-summary', [
            ['In the gallery', String(published.length)],
            ['Drafts', String(collection.length - published.length)],
            ['Signatures', chosen ? `${chosen} of ${creations.maxSignatures} chosen` : 'The 3 newest, until you choose'],
            ['Last added', published[0] ? published[0].title : 'Nothing yet']
        ]);
    }
    // ---------- The month ----------
    // Two weeks or the month: the choice stays in the address, so a reload keeps it
    const params = new URLSearchParams(location.search);
    let view = params.get('view') === 'month' ? 'month' : 'weeks';
    const asked = /^(\d{4})-(\d{2})$/.exec(params.get('month') || '');
    let shownMonth = asked ? new Date(Number(asked[1]), Number(asked[2]) - 1, 1, 12) : new Date(today.getFullYear(), today.getMonth(), 1, 12);
    const monthGrid = document.getElementById('month-grid');
    function renderMonth(perDay, rules) {
        const year = shownMonth.getFullYear();
        const month = shownMonth.getMonth();
        document.getElementById('month-title').textContent = format.date(shownMonth, { month: 'long', year: 'numeric' });
        const length = new Date(year, month + 1, 0).getDate();
        const lead = (shownMonth.getDay() + 6) % 7; // Monday first
        let orders = 0;
        let fullDays = 0;
        const cells = Array.from({ length: lead }, () => {
            const blank = document.createElement('li');
            blank.setAttribute('aria-hidden', 'true');
            return blank;
        });
        for (let dayOfMonth = 1; dayOfMonth <= length; dayOfMonth++) {
            const date = new Date(year, month, dayOfMonth, 12);
            const key = ymd(date);
            const count = perDay.get(key) || 0;
            const closed = config.closedReason(key, rules);
            const full = !closed && count >= rules.dailyLimit;
            orders += count;
            if (full)
                fullDays++;
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.className = `month__day${closed ? ' is-closed' : full ? ' is-full' : count ? ' is-booked' : ''}${key < todayYmd ? ' is-past' : ''}${key === todayYmd ? ' is-today' : ''}`;
            link.href = `day.html?date=${key}`; // planning a busy day: the whole sheet, with what to make
            const long = format.date(date, { weekday: 'long', day: 'numeric', month: 'long' });
            describe(link, closed ? `${long}: closed, ${closed}${count ? `, ${plural(count, 'order', 'orders')}` : ''}`
                : `${long}: ${count} of ${rules.dailyLimit} orders${full ? ', full' : ''}`);
            if (key === todayYmd)
                link.setAttribute('aria-current', 'date');
            const number = document.createElement('span');
            number.className = 'month__date';
            number.textContent = String(dayOfMonth);
            const amount = document.createElement('span');
            amount.className = 'month__count';
            amount.textContent = closed ? '' : count ? `${count}/${rules.dailyLimit}` : '';
            [number, amount].forEach(node => node.setAttribute('aria-hidden', 'true'));
            link.append(number, amount);
            item.append(link);
            cells.push(item);
        }
        monthGrid.replaceChildren(...cells);
        document.getElementById('month-total').textContent = `${plural(orders, 'order', 'orders')} this month${fullDays ? ` · ${plural(fullDays, 'full day', 'full days')}` : ''}. Cancelled orders are not counted.`;
    }
    function showView() {
        document.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
        capacity.hidden = view !== 'weeks';
        document.getElementById('month').hidden = view !== 'month';
        document.getElementById('capacity-title').textContent = view === 'month' ? 'Month by month' : 'The next two weeks';
        render();
        const next = new URLSearchParams(location.search);
        next.delete('view');
        next.delete('month');
        if (view === 'month') {
            next.set('view', 'month');
            const monthKey = ymd(shownMonth).slice(0, 7);
            if (monthKey !== todayYmd.slice(0, 7))
                next.set('month', monthKey);
        }
        const query = next.toString();
        const address = `${location.pathname}${query ? `?${query}` : ''}${location.hash}`; // the hash: a link to a panel still lands on it
        if (address !== `${location.pathname}${location.search}${location.hash}`)
            history.replaceState(null, '', address);
    }
    document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => {
        view = button.dataset.view;
        showView();
    }));
    const moveMonth = (step) => {
        shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + step, 1, 12);
        showView(); // draws again
    };
    document.getElementById('month-prev').addEventListener('click', () => moveMonth(-1));
    document.getElementById('month-next').addEventListener('click', () => moveMonth(1));
    showView(); // draws the overview
    document.addEventListener('sodam:data-changed', () => render());
})();
