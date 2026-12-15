"use strict";
(function () {
    const { t, ltr } = window.SodamI18n;
    const params = new URLSearchParams(location.search);
    function lastReference() {
        try {
            return sessionStorage.getItem(window.SodamConstants.keys.lastReservation);
        }
        catch (error) {
            return null;
        }
    }
    const record = window.ReservationsStore.find(params.get('ref') || lastReference());
    const set = (id, value) => { const node = document.getElementById(id); if (node)
        node.textContent = value || ''; };
    const tracker = document.querySelector('.tracker');
    if (!record) {
        // Opened without an order, or in another browser: there is nothing to thank for
        set('thanks-title', t('We couldn’t find this order'));
        set('thanks-status', t('Your request details are not available in this browser.'));
        document.querySelectorAll('[data-with-order]').forEach(node => { node.hidden = true; });
        return;
    }
    set('thanks-ref', ltr(record.id));
    set('thanks-ref-2', ltr(record.id));
    set('thanks-summary', `${window.OrderTracker.summary(record)}.`);
    const track = document.getElementById('track-link');
    if (track)
        track.href = `track-order.html?ref=${encodeURIComponent(record.id)}`;
    function renderStatus() {
        const latest = window.ReservationsStore.find(record.id) || record;
        const { title, next } = window.OrderTracker.describe(latest);
        set('thanks-status', title);
        set('thanks-next', next);
        if (latest.status !== 'new')
            set('thanks-title', t(latest.status === 'cancelled' ? 'Your reservation' : 'Your little joy, step by step'));
        tracker.hidden = latest.status === 'cancelled';
        window.OrderTracker.render(document.getElementById('tracker-list'), latest.status);
    }
    renderStatus();
    document.addEventListener('sodam:data-changed', renderStatus);
    const link = document.getElementById('whatsapp-link');
    const number = window.SodamConfig.get('whatsappNumber');
    const message = t('Hello Sodam, I sent reservation {id} for {pastry}. Could you help me with the details?', { id: record.id, pastry: t(record.pastryName || 'Pastry') });
    if (link && number) {
        link.href = window.SodamWhatsApp.link(number, message);
        link.hidden = false;
    }
    // ---------- Keep the order handy ----------
    const status = document.getElementById('keep-status');
    const say = (text) => { status.textContent = ''; requestAnimationFrame(() => { status.textContent = text; }); };
    const calendarButton = document.getElementById('add-calendar');
    if (record.date && /^\d{4}-\d{2}-\d{2}$/.test(record.date)) {
        calendarButton.hidden = false;
        calendarButton.addEventListener('click', () => {
            const file = new Blob([calendarFile(record)], { type: 'text/calendar;charset=utf-8' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(file);
            link.download = `sodam-${record.id}.ics`;
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
            say(t('Calendar file saved. Open it to add your order to your calendar.'));
        });
    }
    document.getElementById('copy-ref').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(record.id);
            say(t('Reference {id} copied.', { id: record.id }));
        }
        catch (error) {
            // Older browsers, or the page is not served over https: select it so it can be copied by hand
            const reference = document.getElementById('thanks-ref');
            getSelection()?.selectAllChildren(reference);
            say(t('Could not copy it. Your reference is {id}.', { id: record.id }));
        }
    });
    /** An event for the day of the order. Algiers is on UTC+1 all year, so the times are written in UTC. */
    function calendarFile(order) {
        const day = order.date.replace(/-/g, '');
        const utc = (hour) => {
            const date = new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(4, 6)) - 1, Number(day.slice(6, 8)), hour - 1));
            return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        };
        const slot = /^(\d{2}):\d{2}-(\d{2}):\d{2}$/.exec(order.time || '');
        const when = slot
            ? [`DTSTART:${utc(Number(slot[1]))}`, `DTEND:${utc(Number(slot[2]))}`]
            : [`DTSTART;VALUE=DATE:${day}`];
        const address = order.fulfilment === 'delivery'
            ? [order.street, order.area, order.city].filter(Boolean).join(', ')
            : window.SodamConfig.get('address');
        const page = new URL(`track-order.html?ref=${encodeURIComponent(order.id)}`, location.href).href;
        const text = (value) => value.replace(/[\\;,]/g, match => `\\${match}`).replace(/\r?\n/g, '\\n');
        const lines = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sodam Pastry//Reservations//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            `UID:${order.id}@sodam-pastry`,
            `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`,
            ...when,
            `SUMMARY:${text(t('Sodam Pastry · {pastry}', { pastry: t(order.pastryName || 'Pastry') }))}`,
            `DESCRIPTION:${text([
                t(order.fulfilment === 'delivery' ? 'Delivery of your order {id}.' : 'Pick up your order {id}.', { id: order.id }),
                t('It is confirmed only once Sodam has contacted you.'),
                t('Follow your order: {link}', { link: page })
            ].join('\n'))}`,
            ...(address ? [`LOCATION:${text(address)}`] : []),
            `URL:${page}`,
            'END:VEVENT', 'END:VCALENDAR'
        ];
        // Lines longer than 75 bytes are folded, as the format asks
        const encoder = new TextEncoder();
        const fold = (line) => {
            const parts = [];
            let part = '';
            for (const char of line) {
                if (encoder.encode(part + char).length > (parts.length ? 74 : 75)) {
                    parts.push(part);
                    part = '';
                }
                part += char;
            }
            parts.push(part);
            return parts.join('\r\n ');
        };
        return `${lines.map(fold).join('\r\n')}\r\n`;
    }
    window.ReservationDraft.clear();
})();
