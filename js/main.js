"use strict";
/* =========================================================
   Sodam Pastry · main.js (runs on every page)
   Compiled to js/main.js and loaded with <script defer>
   1. Marks the page as "JS ready"
   2. Mobile menu (open, close, Escape, outside click)
   3. Warns when the browser blocks saving
   4. Tells the page to re-draw when the data changed elsewhere
   5. Shows the phone number in the footer
   Page scripts do NOT depend on this file.
   ========================================================= */
const STORAGE_PREFIX = window.SodamConstants.storagePrefix;
const translate = window.SodamI18n.t;
const DATA_CHANGED_EVENT = window.SodamConstants.events.dataChanged;
/* ---------- 1. JS ready ---------- */
document.documentElement.classList.add('js');
/* ---------- 2. Mobile menu ---------- */
function initMobileMenu() {
    const toggle = document.querySelector('.nav-toggle');
    const nav = document.getElementById('site-nav');
    if (!toggle || !nav)
        return;
    const isOpen = () => nav.classList.contains('is-open');
    const setOpen = (open) => {
        nav.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', translate(open ? 'Close menu' : 'Open menu'));
    };
    toggle.addEventListener('click', () => setOpen(!isOpen()));
    // Escape closes the menu and gives focus back to the button
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && isOpen()) {
            setOpen(false);
            toggle.focus();
        }
    });
    // A click outside closes it
    document.addEventListener('click', (event) => {
        if (isOpen() && !nav.contains(event.target) && !toggle.contains(event.target)) {
            setOpen(false);
        }
    });
    // Choosing a link closes it
    nav.addEventListener('click', (event) => {
        if (event.target.closest('a'))
            setOpen(false);
    });
    // Back to the desktop layout: reset the state
    window.matchMedia('(min-width: 1024px)').addEventListener('change', (event) => {
        if (event.matches)
            setOpen(false);
    });
}
/* ---------- 3. Saving blocked? ---------- */
function warnIfStorageBlocked() {
    if (window.SodamStorage.available())
        return;
    document.documentElement.dataset.storage = 'unavailable';
    const banner = document.createElement('aside');
    banner.className = 'notice';
    banner.setAttribute('role', 'alert');
    banner.innerHTML = `
    <div>
      <p class="notice__title">${translate('Saving is turned off in this browser')}</p>
      <p>${translate('Please allow site data (or leave private browsing) so reservations and creations can be saved.')}</p>
    </div>`;
    const host = document.querySelector('main .container') || document.querySelector('main');
    if (host)
        host.prepend(banner);
}
/* ---------- 4. Refresh when the data changes ---------- */
// storage.js fires the same event for changes made in THIS tab.
// The browser's "storage" event covers OTHER tabs (the owner adds a
// creation in one tab, the public page in another one updates).
function announceDataChange(key) {
    document.dispatchEvent(new CustomEvent(DATA_CHANGED_EVENT, { detail: { key } }));
}
window.addEventListener('storage', (event) => {
    // event.key is null when the whole storage is cleared
    if (event.key === null || event.key.startsWith(STORAGE_PREFIX)) {
        announceDataChange(event.key);
    }
});
// Back/forward button restores an old copy of the page: refresh it too
window.addEventListener('pageshow', (event) => {
    if (event.persisted)
        announceDataChange(null);
});
/* ---------- 5. Phone number in the footer ---------- */
// Stays hidden as long as the number is the placeholder from config-service.ts
function showPhone() {
    const phone = window.SodamConfig.get('phone');
    const link = document.querySelector('[data-phone-link]');
    if (!link || !phone || phone.includes('555 000 000'))
        return;
    link.href = `tel:${phone.replace(/[^+\d]/g, '')}`;
    link.querySelector('span').textContent = window.SodamI18n.ltr(phone);
    link.hidden = false;
}
/* ---------- 6. Notice texts ---------- */
// The English text in the HTML is written for the default 48 hours. data-notice holds the same sentence with
// {notice} (48h), {hours} (48 hours) and {custom} (5 days), filled from the owner's rules.
function fillNotices() {
    const { t } = window.SodamI18n;
    const standard = window.SodamConfig.noticeFor();
    const values = { notice: standard.short, hours: standard.label, custom: window.SodamConfig.noticeFor('custom-cakes').label };
    document.querySelectorAll('[data-notice]').forEach(node => { node.textContent = t(node.dataset.notice, values); });
}
/* ---------- 7. Nothing focused hides under the sticky header ---------- */
// css/base/reset.css leaves room with scroll-padding-top, but Safari ignores it when a script moves the focus,
// for example to the first mistake in a form. Then the page moves just enough (WCAG 2.4.11).
function keepFocusInView() {
    document.addEventListener('focusin', event => {
        const target = event.target;
        if (target === document.body || target.id === 'main')
            return;
        requestAnimationFrame(() => {
            const box = target.getBoundingClientRect();
            for (const header of document.querySelectorAll('.site-header, .studio-side')) {
                if (!/sticky|fixed/.test(getComputedStyle(header).position))
                    continue;
                const bar = header.getBoundingClientRect();
                const overlaps = box.top < bar.bottom && box.bottom > bar.top && box.left < bar.right && box.right > bar.left;
                // Only a bar across the top: on a computer the studio menu is a column beside the page
                if (overlaps && bar.top <= 0 && bar.width >= innerWidth / 2)
                    window.scrollBy({ top: box.top - bar.bottom - 16, behavior: 'instant' });
            }
        });
    });
}
/* ---------- Start ---------- */
keepFocusInView();
fillNotices();
showPhone();
initMobileMenu();
warnIfStorageBlocked();
