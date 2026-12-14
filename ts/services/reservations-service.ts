/* Browser-only reservation storage for the prototype. */
(function () {
  const KEY = window.SodamConstants?.keys.reservations || 'sodam:reservations';
  const storage = window.SodamStorage;
  function all(): Reservation[] {
    const value = storage ? storage.read<Reservation[]>(KEY, []) : [];
    return Array.isArray(value) ? value : [];
  }
  function save(items: Reservation[]) {
    if (storage) storage.write(KEY, items);
    else { localStorage.setItem(KEY, JSON.stringify(items)); document.dispatchEvent(new CustomEvent('sodam:data-changed', { detail: { key: KEY } })); }
    return items;
  }
  function saveAll(items: Reservation[]) { return save(items); }
  function create(record: ReservationDraftData) {
    const items = all();
    let id: string;
    do { id = window.SodamFormat?.reference() || `SD-${String(Date.now()).slice(-6)}`; }
    while (items.some(item => item.id === id));
    const item: Reservation = { ...record, id, status: 'new', createdAt: new Date().toISOString() };
    items.unshift(item); save(items); return item;
  }
  function update(id: string | null, changes: Partial<Reservation>) {
    const items = all();
    const index = items.findIndex(item => item.id === id);
    const existing = items[index];
    if (!existing) return null;
    const updated: Reservation = { ...existing, ...changes, updatedAt: new Date().toISOString() };
    items[index] = updated;
    save(items); return updated;
  }
  function find(id: string | null | undefined) { return all().find(item => item.id === id) || null; }
  // Only sees reservations made in this browser. The backend has to answer this for all customers.
  function isFull(date: string) {
    return all().filter(item => item.date === date && item.status !== 'cancelled').length >= window.SodamConfig.get('dailyLimit');
  }
  window.ReservationsStore = { all, create, update, find, saveAll, isFull, key: KEY };
})();
