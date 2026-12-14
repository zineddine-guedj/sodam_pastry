"use strict";
(function () {
    function init({ track, thumbs, dots, previous, next }) {
        if (!track)
            return;
        const count = track.children.length;
        if (!count)
            return;
        const side = document.dir === 'rtl' ? -1 : 1; // right to left pages scroll towards negative numbers
        const calm = () => window.SodamI18n.isPaused() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let current = 0;
        function mark(index) {
            current = index;
            thumbs?.querySelectorAll('[data-slide]').forEach((button, i) => {
                button.classList.toggle('is-active', i === current);
                button.setAttribute('aria-current', String(i === current));
            });
            dots?.querySelectorAll('.carousel__dot').forEach((dot, i) => dot.classList.toggle('is-active', i === current));
        }
        function show(index) {
            mark((index + count) % count);
            track.scrollTo({ left: side * current * track.clientWidth, behavior: calm() ? 'instant' : 'smooth' });
        }
        thumbs?.addEventListener('click', event => {
            const button = event.target.closest('[data-slide]');
            if (button)
                show(Number(button.dataset.slide));
        });
        previous?.addEventListener('click', () => show(current - 1));
        next?.addEventListener('click', () => show(current + 1));
        [previous, next].forEach(button => { if (button)
            button.disabled = count < 2; });
        // Swiped by hand: mark the photo once the movement has stopped
        let settled = 0;
        track.addEventListener('scroll', () => {
            clearTimeout(settled);
            settled = setTimeout(() => mark(Math.min(count - 1, Math.round(Math.abs(track.scrollLeft) / Math.max(1, track.clientWidth)))), 120);
        }, { passive: true });
    }
    window.SodamCarousel = { init };
})();
