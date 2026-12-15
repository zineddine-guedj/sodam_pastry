"use strict";
/* The owner studio's frame: sign-in check, sign out, and the counters in the side menu. */
(function () {
    const body = document.body;
    if (!body.classList.contains('page-admin') || body.classList.contains('page-admin-login'))
        return;
    const loginPath = location.pathname.includes('/admin/') ? 'login.html' : 'admin/login.html';
    if (!window.SodamAuth.requireLogin(loginPath))
        return;
    document.getElementById('sign-out')?.addEventListener('click', () => {
        window.SodamAuth.signOut();
        location.href = loginPath;
    });
    // Read straight from storage, so every studio page can show the counters without loading the stores
    const { keys } = window.SodamConstants;
    const list = (key) => { const value = window.SodamStorage.read(key, []); return Array.isArray(value) ? value : []; };
    function setBadge(name, count, label) {
        const badge = document.querySelector(`[data-badge="${name}"]`);
        if (!badge)
            return;
        badge.hidden = count === 0;
        const words = document.createElement('span');
        words.className = 'visually-hidden';
        words.textContent = ` ${label}`;
        badge.replaceChildren(String(count), words);
    }
    function renderBadges() {
        const fresh = list(keys.reservations).filter(item => item.status === 'new').length;
        const unread = list(keys.messages).filter(item => !item.read).length;
        setBadge('reservations', fresh, 'new');
        setBadge('messages', unread, 'unread');
    }
    renderBadges();
    document.addEventListener('sodam:data-changed', renderBadges);
})();
