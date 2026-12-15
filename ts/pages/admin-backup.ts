/* "Keep a copy" on the owner's overview (admin/index.html).
   Until the backend exists, everything lives in one browser. This downloads it as one file,
   and puts a file like that back, after a confirmation. */
(function () {
  const downloadButton = document.getElementById('backup-download');
  if (!downloadButton) return;
  if (!window.SodamAuth.isAuthenticated()) return;
  const keys = window.SodamConstants.keys;
  const storage = window.SodamStorage;
  const format = window.SodamFormat;
  const statuses = window.SodamConstants.reservationStatuses;
  const fileInput = document.getElementById('backup-file') as HTMLInputElement;
  const status = document.getElementById('backup-status')!;
  const dialog = document.getElementById('restore-dialog') as HTMLDialogElement;
  const restoreButton = document.getElementById('backup-restore') as HTMLButtonElement;

  interface Backup {
    app: 'sodam-pastry';
    version: 1;
    exportedAt: string;
    reservations: Reservation[];
    creations: Creation[];
    messages: ContactMessage[];
    /** Missing when the owner never changed the rules. */
    rules: Partial<ReservationRules> | null;
  }

  const count = (number: number, one: string, many: string) => `${number} ${number === 1 ? one : many}`;
  const describe = (data: Pick<Backup, 'reservations' | 'creations' | 'messages'>) =>
    `${count(data.reservations.length, 'reservation', 'reservations')}, ${count(data.creations.length, 'creation', 'creations')} and ${count(data.messages.length, 'message', 'messages')}`;
  const current = () => ({
    reservations: storage.read<Reservation[]>(keys.reservations, []),
    creations: storage.read<Creation[]>(keys.creations, []),
    messages: storage.read<ContactMessage[]>(keys.messages, [])
  });

  // ---------- When the last copy was made ----------
  function showLast() {
    const node = document.getElementById('backup-last')!;
    const last = storage.read<string | null>(keys.lastBackup, null);
    const days = last ? Math.floor((Date.now() - new Date(last).getTime()) / 86_400_000) : null;
    const hasData = current().reservations.length > 0;
    node.textContent = last
      ? `Last copy: ${format.date(last)}${days === 0 ? ', today' : days === 1 ? ', yesterday' : `, ${days} days ago`}.${days !== null && days >= 14 && hasData ? ' Time for a new one.' : ''}`
      : hasData ? 'No copy downloaded yet. It takes a second.' : 'No copy downloaded yet.';
    node.classList.toggle('is-late', hasData && (days === null || days >= 14));
  }

  // ---------- Download ----------
  downloadButton.addEventListener('click', () => {
    const now = new Date();
    const backup: Backup = {
      app: 'sodam-pastry', version: 1, exportedAt: now.toISOString(),
      ...current(),
      rules: storage.read<Partial<ReservationRules> | null>(keys.config, null)
    };
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 1)], { type: 'application/json' }));
    link.download = `sodam-backup-${now.toLocaleDateString('en-CA')}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    try { storage.write(keys.lastBackup, now.toISOString()); } catch { /* the copy is made all the same */ }
    showLast();
    status.textContent = `Copy downloaded: ${describe(backup)}. Keep the file somewhere safe, like your email or a USB stick.`;
  });

  // ---------- Restore ----------
  const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
  const isList = (value: unknown, valid: (item: Record<string, unknown>) => boolean) =>
    Array.isArray(value) && value.every(item => isObject(item) && typeof item.id === 'string' && item.id !== '' && valid(item));
  /** The file, checked: a wrong or damaged file must never replace the owner's data. */
  function read(text: string): Backup | string {
    let value: unknown;
    try { value = JSON.parse(text); } catch { return 'This file cannot be read. Choose a copy downloaded from here, ending in .json.'; }
    if (!isObject(value) || value.app !== 'sodam-pastry') return 'This file is not a copy of Sodam Pastry.';
    if (value.version !== 1) return 'This copy comes from a newer version of the studio.';
    const valid = isList(value.reservations, item => typeof item.status === 'string' && item.status in statuses)
      && isList(value.creations, item => typeof item.title === 'string')
      && isList(value.messages, () => true)
      && (value.rules === null || isObject(value.rules))
      && typeof value.exportedAt === 'string' && !Number.isNaN(new Date(value.exportedAt).getTime());
    return valid ? value as unknown as Backup : 'This copy is damaged: nothing was changed.';
  }

  let pending: Backup | null = null;
  restoreButton.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    const backup = read(await file.text());
    if (typeof backup === 'string') { status.textContent = backup; return; }
    pending = backup;
    document.getElementById('restore-title')!.textContent = `Restore the copy of ${format.date(backup.exportedAt)}?`;
    document.getElementById('restore-text')!.textContent =
      `It holds ${describe(backup)}${backup.rules ? ', and your rules' : ''}. They will replace what this browser has now: ${describe(current())}.${backup.rules ? '' : ' Your rules stay as they are.'}`;
    status.textContent = '';
    dialog.showModal();
  });

  dialog.addEventListener('close', () => {
    const backup = pending;
    pending = null;
    if (!backup || dialog.returnValue !== 'restore') { restoreButton.focus(); return; }
    // What is here now, exactly as saved, to put back if the copy does not fit
    const saved = [keys.reservations, keys.creations, keys.messages, keys.config].map(key => [key, localStorage.getItem(key)] as const);
    try {
      if (backup.rules) window.SodamConfig.setRules({ ...window.SodamConfig.rules(), ...backup.rules } as ReservationRules);
      storage.write(keys.reservations, backup.reservations);
      storage.write(keys.creations, backup.creations);
      storage.write(keys.messages, backup.messages);
      storage.write(keys.demoAdded, true); // the sample requests and creations never come back on top of a copy
      storage.write(keys.samplesAdded, true);
      status.textContent = `Copy of ${format.date(backup.exportedAt)} restored: ${describe(backup)}.`;
    } catch (error) {
      saved.forEach(([key, value]) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); } catch { /* already as it was */ } });
      document.dispatchEvent(new CustomEvent(window.SodamConstants.events.dataChanged, { detail: { key: null } }));
      status.textContent = error instanceof Error && error.name !== 'QuotaExceededError' && !/quota/i.test(error.message)
        ? `The copy was not restored: ${error.message}`
        : 'The copy is too large for this browser: nothing was changed.';
    }
    showLast();
    restoreButton.focus();
  });

  showLast();
})();
