"use strict";
(function () {
    const section = document.getElementById('latest');
    const list = document.getElementById('latest-list');
    const signatures = document.getElementById('signature-list');
    const signaturesEmpty = document.getElementById('signatures-empty');
    if (!window.CreationsStore || !window.CreationTemplate)
        return;
    function render() {
        const items = window.CreationsStore.all().filter(item => item.status === 'published')
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        if (list && section) {
            const latest = items.slice(0, 4);
            list.replaceChildren(...latest.map(item => window.CreationTemplate.polaroid(item)));
            section.hidden = latest.length === 0;
        }
        if (signatures) {
            const featured = items.slice(0, 3);
            signatures.replaceChildren(...featured.map(item => window.CreationTemplate.signatureCard(item)));
            if (signaturesEmpty)
                signaturesEmpty.hidden = featured.length > 0;
        }
    }
    document.addEventListener('sodam:data-changed', render);
    render();
})();
