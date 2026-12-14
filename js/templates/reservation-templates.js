"use strict";
(function () {
    const { t } = window.SodamI18n;
    function capitalize(value) { return window.SodamFormat?.capitalize(value) || String(value || ''); }
    function summary(draft = {}) {
        const quantity = Number(draft.quantity) || 1;
        const size = capitalize(draft.size || 'medium');
        const pieces = /^(\d+) pieces$/.exec(draft.servings || '')?.[1];
        return {
            pastry: `${t(draft.pastryName || 'Pastry')} · ${t(quantity === 1 ? '{count} item' : '{count} items', { count: quantity })}`,
            size: pieces ? t('Box of {count} pieces', { count: pieces }) : `${t(size)} · ${t('{count} servings', { count: draft.servings || '6–8' })}`,
            date: draft.date ? (window.SodamFormat?.date(draft.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) || draft.date) : '',
            time: window.SodamFormat?.timeRange(draft.time) || '',
            fulfilment: t(capitalize(draft.fulfilment || 'delivery')),
            address: draft.fulfilment === 'pickup' ? t('Pickup · details shared after confirmation') : [draft.street, draft.area, draft.city].filter(Boolean).join(', ')
        };
    }
    function setText(id, value, fallback = t('Not provided')) {
        const node = document.getElementById(id);
        if (node)
            node.textContent = value || fallback;
    }
    window.ReservationTemplates = { summary, setText };
})();
