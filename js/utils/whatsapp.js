"use strict";
(function () {
    function normalize(value) {
        const digits = String(value || '').replace(/\D/g, '').replace(/^00/, '');
        // wa.me needs the country code: 0555… and +213 (0)555… both become 213555…
        if (/^2130\d{8,9}$/.test(digits))
            return `213${digits.slice(4)}`;
        if (/^0\d{8,9}$/.test(digits))
            return `213${digits.slice(1)}`;
        if (/^[5-7]\d{8}$/.test(digits))
            return `213${digits}`; // a mobile number typed without its 0
        return digits;
    }
    function link(number, text = '') {
        const recipient = normalize(number);
        return `https://wa.me/${recipient}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
    }
    function messageLink(text) { return `https://wa.me/?text=${encodeURIComponent(text || '')}`; }
    window.SodamWhatsApp = { normalize, link, messageLink };
})();
