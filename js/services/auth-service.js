"use strict";
(function () {
    const key = window.SodamConstants.keys.adminSession;
    function isAuthenticated() {
        try {
            return sessionStorage.getItem(key) === 'active';
        }
        catch (error) {
            return false;
        }
    }
    function signIn(email, password) {
        if (!window.SodamValidator.email(email) || !password.trim())
            return false;
        // This is only a demo gate. Replace with server-side authentication before launch.
        try {
            sessionStorage.setItem(key, 'active');
            return true;
        }
        catch (error) {
            return false;
        }
    }
    function signOut() {
        try {
            sessionStorage.removeItem(key);
        }
        catch (error) { }
    }
    function requireLogin(loginPath = 'login.html') {
        if (isAuthenticated())
            return true;
        // Come back to this page after signing in
        const page = location.pathname.split('/').pop();
        location.replace(page && page !== 'login.html' ? `${loginPath}?next=${encodeURIComponent(page + location.search)}` : loginPath);
        return false;
    }
    /** The owner page to open after signing in: only a page of the studio itself. */
    function nextPage() {
        const next = new URLSearchParams(location.search).get('next') || '';
        return /^[a-z-]+\.html(\?[\w=&%.-]*)?$/.test(next) && !next.startsWith('login') ? next : 'index.html';
    }
    window.SodamAuth = { isAuthenticated, signIn, signOut, requireLogin, nextPage };
})();
