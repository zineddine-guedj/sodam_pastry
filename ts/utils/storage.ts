(function () {
  const eventName = window.SodamConstants?.events.dataChanged || 'sodam:data-changed';
  function read<T>(key: string, fallback: T): T {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch (error) { return fallback; }
  }
  function write<T>(key: string, value: T): T {
    localStorage.setItem(key, JSON.stringify(value));
    document.dispatchEvent(new CustomEvent(eventName, { detail: { key } }));
    return value;
  }
  function remove(key: string) {
    localStorage.removeItem(key);
    document.dispatchEvent(new CustomEvent(eventName, { detail: { key } }));
  }
  function available() {
    try {
      const key = 'sodam:storage-probe';
      localStorage.setItem(key, 'ok'); localStorage.removeItem(key); return true;
    } catch (error) { return false; }
  }
  window.SodamStorage = { read, write, remove, available };
})();
