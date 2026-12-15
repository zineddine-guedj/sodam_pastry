"use strict";
(function () {
    function date(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
        if (!value)
            return '';
        const parsed = value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T12:00:00`);
        return Number.isNaN(parsed.getTime()) ? '' : parsed.toLocaleDateString(window.SodamI18n.locale, options);
    }
    function timeRange(value) { return String(value || '').replace('-', '–'); }
    function capitalize(value) { const text = String(value || ''); return text.charAt(0).toUpperCase() + text.slice(1); }
    function firstName(value) { return String(value || '').trim().split(/\s+/)[0] || ''; }
    function reference() { return `SD-${String(Date.now()).slice(-6)}`; }
    // Algerian dinars, without decimals: 6500 → "6,500 DA"
    function money(value) { return `${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)} DA`; }
    window.SodamFormat = { date, timeRange, capitalize, firstName, reference, money };
})();
