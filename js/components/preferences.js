"use strict";
/* Translates the page, then runs the language switch and the "Pause animations" button.
   Loaded before every other deferred script, so they all find the translated page. */
(function () {
    const { t, language, setLanguage, isPaused, setPaused, translatePage } = window.SodamI18n;
    // Titles animated word by word: <h1 data-lines="First line|Second line">
    document.querySelectorAll('[data-lines]').forEach(title => {
        let count = 0;
        title.replaceChildren(...t(title.dataset.lines || '').split('|').flatMap((line, index) => {
            const words = line.split(' ').flatMap(word => {
                const span = document.createElement('span');
                span.className = 'hero__word';
                span.style.setProperty('--i', String(count++));
                span.textContent = word;
                return [span, ' '];
            });
            return index ? [document.createElement('br'), ...words] : words;
        }));
    });
    translatePage();
    document.querySelectorAll('[data-language]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.language === language));
        button.addEventListener('click', () => setLanguage(button.dataset.language));
    });
    const toggles = document.querySelectorAll('[data-motion-toggle]');
    function paint() {
        toggles.forEach(toggle => {
            toggle.classList.toggle('is-paused', isPaused());
            toggle.querySelector('span').textContent = t(isPaused() ? 'Play animations' : 'Pause animations');
        });
    }
    toggles.forEach(toggle => toggle.addEventListener('click', () => { setPaused(!isPaused()); paint(); }));
    paint();
})();
