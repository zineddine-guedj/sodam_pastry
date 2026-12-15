"use strict";
/* The day sheet (admin/day.html): every order of one day, in the order of the time windows, ready to print. */
(function () {
    const list = document.getElementById('day-orders');
    if (!list)
        return;
    if (!window.SodamAuth.requireLogin('login.html'))
        return;
    const store = window.ReservationsStore;
    const config = window.SodamConfig;
    const format = window.SodamFormat;
    const statuses = window.SodamConstants.reservationStatuses;
    const dateInput = document.getElementById('day-date');
    const ymd = (date) => date.toLocaleDateString('en-CA'); // YYYY-MM-DD, local time
    const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value || '') && !Number.isNaN(new Date(`${value}T12:00:00`).getTime());
    const asked = new URLSearchParams(location.search).get('date');
    let day = isDay(asked) ? asked : ymd(new Date());
    const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
    function sizeOf(record) {
        const pieces = /^(\d+) pieces$/.exec(record.servings || '')?.[1];
        if (pieces)
            return `Box of ${pieces}`;
        return [format.capitalize(record.size || ''), record.servings ? `${record.servings} servings` : ''].filter(Boolean).join(' · ');
    }
    const quantityOf = (record) => Number(record.quantity) || 1;
    function element(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className;
        if (text !== undefined)
            node.textContent = text;
        return node;
    }
    /** A labelled line of the order, left out when there is nothing to say. */
    function line(label, value, className = '') {
        if (!value)
            return null;
        const row = element('p', `day-order__line ${className}`.trim());
        row.append(element('span', 'day-order__key', label), document.createTextNode(` ${value}`));
        return row;
    }
    function orderCard(record) {
        const item = element('li', `day-order${record.status === 'new' ? ' is-unconfirmed' : ''}`);
        item.dataset.id = record.id;
        const head = element('div', 'day-order__head');
        head.append(element('p', 'day-order__time', format.timeRange(record.time) || 'Time not set'));
        head.append(element('p', 'day-order__ref', `${record.id} · ${statuses[record.status]}${record.status === 'new' ? ', not confirmed yet' : ''}`));
        const who = element('div', 'day-order__who');
        who.append(element('h3', 'day-order__name', record.name || 'Customer'));
        if (record.phone) {
            const phone = element('a', 'day-order__phone', record.phone);
            phone.href = `tel:${record.phone.replace(/[^+\d]/g, '')}`;
            who.append(phone);
        }
        const what = element('div', 'day-order__what');
        what.append(element('p', 'day-order__pastry', `${quantityOf(record)} × ${record.pastryName || 'Pastry'}`));
        const size = sizeOf(record);
        if (size)
            what.append(element('p', 'day-order__size', size));
        const details = [
            line('Idea:', [record.occasion, record.flavours, record.idea].filter(Boolean).join(' · ')),
            line('Message on the cake:', record.message ? `“${record.message}”` : undefined, 'day-order__message'),
            line('Allergies and requests:', record.allergies, 'day-order__allergies'),
            line(record.fulfilment === 'pickup' ? 'Pickup' : 'Delivery:', record.fulfilment === 'pickup' ? 'at the kitchen' : [record.street, record.area, record.city].filter(Boolean).join(', ') || 'address to confirm'),
            line('Price:', record.quote === undefined ? undefined : [
                format.money(record.quote),
                record.depositReceived ? `${format.money(record.depositReceived)} received` : 'no deposit yet',
                `${format.money(Math.max(0, record.quote - (record.depositReceived || 0)))} to collect`
            ].join(' · ')),
            line('Notes:', record.ownerNotes, 'day-order__notes')
        ].filter((node) => node !== null);
        // Boxes to tick on paper
        const checks = element('ul', 'day-order__checks');
        checks.setAttribute('aria-hidden', 'true');
        ['Made', 'Packed', record.fulfilment === 'pickup' ? 'Picked up' : 'Delivered'].forEach(step => checks.append(element('li', 'day-order__check', step)));
        item.append(head, who, what, ...details, checks);
        return item;
    }
    function render() {
        const rules = config.rules();
        const date = new Date(`${day}T12:00:00`);
        const long = format.date(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
        const today = day === ymd(new Date());
        document.getElementById('sheet-title').textContent = long;
        document.getElementById('day-title').textContent = today ? 'Today in the kitchen' : format.date(date, { weekday: 'long', day: 'numeric', month: 'long' });
        document.title = `Day sheet · ${format.date(date, { day: 'numeric', month: 'short' })} · Owner Studio · Sodam Pastry`;
        dateInput.value = day;
        document.getElementById('day-today').hidden = today;
        document.getElementById('day-list').href = `reservations.html?date=${day}`;
        const orders = store.all()
            .filter(record => record.date === day && record.status !== 'cancelled')
            .sort((a, b) => `${a.time}${a.fulfilment}${a.id}`.localeCompare(`${b.time}${b.fulfilment}${b.id}`));
        const deliveries = orders.filter(record => record.fulfilment !== 'pickup').length;
        const unconfirmed = orders.filter(record => record.status === 'new').length;
        const toCollect = orders.reduce((sum, record) => sum + (record.quote === undefined ? 0 : Math.max(0, record.quote - (record.depositReceived || 0))), 0);
        document.getElementById('sheet-summary').textContent = orders.length
            ? [
                `${plural(orders.length, 'order', 'orders')} of ${rules.dailyLimit}`,
                deliveries ? plural(deliveries, 'delivery', 'deliveries') : '',
                orders.length - deliveries ? plural(orders.length - deliveries, 'pickup', 'pickups') : '',
                unconfirmed ? `${unconfirmed} not confirmed yet` : '',
                toCollect ? `${format.money(toCollect)} to collect` : ''
            ].filter(Boolean).join(' · ')
            : '';
        const closed = config.closedReason(day, rules);
        const closedNote = document.getElementById('sheet-closed');
        closedNote.hidden = !closed;
        closedNote.textContent = closed ? `The kitchen is closed this day: ${closed}.` : '';
        // What to make, all orders together
        const prep = new Map();
        orders.forEach(record => {
            const name = [record.pastryName || 'Pastry', sizeOf(record)].filter(Boolean).join(' · ');
            prep.set(name, (prep.get(name) || 0) + quantityOf(record));
        });
        document.getElementById('sheet-prep').hidden = !orders.length;
        document.getElementById('prep-list').replaceChildren(...[...prep].map(([name, quantity]) => element('li', 'day-sheet__prep-item', `${quantity} × ${name}`)));
        list.replaceChildren(...orders.map(orderCard));
        document.getElementById('sheet-empty').hidden = orders.length > 0;
        document.getElementById('day-print').disabled = !orders.length;
    }
    function go(next) {
        if (!isDay(next))
            return;
        day = next;
        history.replaceState(null, '', `${location.pathname}?date=${day}`);
        render();
    }
    const move = (step) => {
        const date = new Date(`${day}T12:00:00`);
        date.setDate(date.getDate() + step);
        go(ymd(date));
    };
    document.getElementById('day-prev').addEventListener('click', () => move(-1));
    document.getElementById('day-next').addEventListener('click', () => move(1));
    document.getElementById('day-today').addEventListener('click', () => go(ymd(new Date())));
    dateInput.addEventListener('change', () => go(dateInput.value));
    document.getElementById('day-print').addEventListener('click', () => window.print());
    document.addEventListener('sodam:data-changed', event => { if (!event.detail.key || event.detail.key === store.key)
        render(); });
    render();
})();
