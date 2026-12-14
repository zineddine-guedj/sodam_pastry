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
    /* Changing the language loads the page again: keep what the visitor already typed or chose. */
    const FIELDS_KEY = 'sodam:fields';
    const fields = () => [...document.querySelectorAll('main :is(input, textarea, select):not([type="file"], [readonly])')];
    const isChoice = (field) => field.type === 'radio' || field.type === 'checkbox';
    function keepFields() {
        const values = fields().map(field => isChoice(field) ? field.checked : field.value);
        try {
            sessionStorage.setItem(FIELDS_KEY, JSON.stringify({ page: location.pathname, values }));
        }
        catch (error) { }
    }
    function restoreFields() {
        let kept = null;
        try {
            kept = JSON.parse(sessionStorage.getItem(FIELDS_KEY) || 'null');
            sessionStorage.removeItem(FIELDS_KEY);
        }
        catch (error) { }
        const now = fields();
        if (kept?.page !== location.pathname || kept.values.length !== now.length)
            return;
        now.forEach((field, index) => {
            const value = kept.values[index];
            if (isChoice(field) ? field.checked === value : field.value === value)
                return;
            if (isChoice(field))
                field.checked = Boolean(value);
            else
                field.value = String(value);
            if (!isChoice(field) || field.checked)
                field.dispatchEvent(new Event('change', { bubbles: true }));
        });
    }
    // After the scripts of the page, which fill the fields from the saved draft
    document.addEventListener('DOMContentLoaded', restoreFields);
    document.querySelectorAll('[data-language]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.language === language));
        button.addEventListener('click', () => {
            if (button.dataset.language === language)
                return;
            keepFields();
            setLanguage(button.dataset.language);
        });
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
