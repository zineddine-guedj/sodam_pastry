"use strict";
/* Languages: English, French, Arabic.
   Loaded in <head> WITHOUT defer, so the language, the direction and the "animations paused" choice
   are known before the page is drawn. It also loads the dictionary of that language (fr.ts or ar.ts).
   The English text is the key: t('Choose this') finds its translation, or gives the English back. */
(function () {
    const LANGUAGE_KEY = 'sodam:language';
    const MOTION_KEY = 'sodam:motion';
    const locales = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-DZ' };
    const root = document.documentElement;
    const dictionaries = {};
    const isLanguage = (value) => Boolean(value && Object.hasOwn(locales, value));
    function saved(key) { try {
        return localStorage.getItem(key);
    }
    catch (error) {
        return null;
    } }
    function save(key, value) { try {
        localStorage.setItem(key, value);
    }
    catch (error) { } }
    // 1. fixed by the page (owner studio), 2. ?lang=fr in the address, 3. the last choice, 4. the browser, 5. English
    function detect() {
        const fixed = root.dataset.fixedLanguage;
        if (isLanguage(fixed))
            return fixed;
        const asked = new URLSearchParams(location.search).get('lang');
        if (isLanguage(asked)) {
            save(LANGUAGE_KEY, asked);
            return asked;
        }
        const choice = saved(LANGUAGE_KEY);
        if (isLanguage(choice))
            return choice;
        return navigator.languages.map(language => language.slice(0, 2).toLowerCase()).find(isLanguage) || 'en';
    }
    const language = detect();
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    if (saved(MOTION_KEY) === 'paused')
        root.dataset.motion = 'paused';
    // Arabic needs its own fonts. The handwriting font has no accents, so French uses another one.
    // They are kept on the site, in css/fonts/, next to the fonts of every page.
    const scriptFolder = document.currentScript.src.replace(/[^/]*$/, '');
    if (language === 'ar' || language === 'fr') {
        const fonts = document.createElement('link');
        fonts.rel = 'stylesheet';
        fonts.href = new URL(`../../css/fonts/${language}.css`, scriptFolder).href;
        document.head.append(fonts);
    }
    // Only the dictionary of this language is downloaded. It is written into the page, so it runs in order,
    // before the other deferred scripts. Wait for it instead of flashing the English text, but never for long.
    if (language !== 'en') {
        document.write(`<script defer src="${scriptFolder}${language}.js"></script>`);
        root.classList.add('is-translating');
        setTimeout(() => root.classList.remove('is-translating'), 2500);
    }
    // A text with a {count} can have one form per plural category, written "text|category", for example
    // '{count} days|two'. Arabic uses one, two, few (3 to 10), many (11 to 99) and other; French uses one and other.
    const plurals = new Intl.PluralRules(language);
    function t(text, values = {}) {
        const dictionary = dictionaries[language];
        const form = typeof values.count === 'number' ? dictionary?.[`${text}|${plurals.select(values.count)}`] : undefined;
        const translated = form ?? dictionary?.[text] ?? text;
        return translated.replace(/\{(\w+)\}/g, (match, name) => String(values[name] ?? match));
    }
    const attributes = ['alt', 'placeholder', 'aria-label', 'title', 'data-empty', 'data-invalid', 'data-valid', 'data-delivery', 'data-pickup'];
    const hasLetters = /\p{L}/u;
    function translateText(value) {
        const key = value.replace(/\s+/g, ' ').trim();
        if (!hasLetters.test(key))
            return value;
        return `${/^\s/.test(value) ? ' ' : ''}${t(key)}${/\s$/.test(value) ? ' ' : ''}`;
    }
    /** Translates the text written in the HTML. Text added by the scripts goes through t(). */
    function translatePage() {
        if (language !== 'en') {
            document.title = t(document.title);
            const description = document.querySelector('meta[name="description"]');
            if (description)
                description.content = t(description.content);
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, node => node.parentElement?.closest('script, style, [translate="no"], body [lang]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
            while (walker.nextNode()) {
                const node = walker.currentNode;
                const text = node.nodeValue || '';
                const translated = translateText(text);
                if (translated !== text)
                    node.nodeValue = translated;
            }
            document.querySelectorAll(attributes.map(name => `body [${name}]`).join()).forEach(node => !node.closest('[translate="no"], body [lang]') && attributes.forEach(name => {
                const value = node.getAttribute(name);
                if (value)
                    node.setAttribute(name, t(value));
            }));
        }
        root.classList.remove('is-translating');
    }
    function setLanguage(next) {
        if (next === language)
            return;
        save(LANGUAGE_KEY, next);
        openAgain();
    }
    function openAgain() {
        const address = new URL(location.href);
        address.searchParams.delete('lang');
        if (address.href === location.href)
            location.reload();
        else
            location.replace(address);
    }
    const isPaused = () => root.dataset.motion === 'paused';
    function setPaused(paused) {
        save(MOTION_KEY, paused ? 'paused' : 'playing');
        if (paused)
            root.dataset.motion = 'paused';
        else
            delete root.dataset.motion;
        document.dispatchEvent(new CustomEvent('sodam:motion', { detail: { paused } }));
    }
    // The Back button can bring a page back as it was before the language or the animations were changed
    window.addEventListener('pageshow', event => {
        if (!event.persisted)
            return;
        const choice = saved(LANGUAGE_KEY);
        const languageChanged = !root.dataset.fixedLanguage && isLanguage(choice) && choice !== language;
        if (languageChanged || (saved(MOTION_KEY) === 'paused') !== isPaused())
            openAgain();
    });
    window.SodamI18n = {
        language, locale: locales[language], t, translatePage, setLanguage, isPaused, setPaused,
        add: (name, dictionary) => { dictionaries[name] = dictionary; },
        // Phone numbers and references keep their order inside Arabic text
        ltr: value => language === 'ar' && value ? `⁦${value}⁩` : value
    };
})();
