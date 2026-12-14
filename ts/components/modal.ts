(function () {
  document.querySelectorAll('dialog').forEach(dialog => {
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close('cancel');
    });
    dialog.addEventListener('close', () => {
      const opener = document.querySelector<HTMLElement>(`[data-modal-open="${dialog.id}"]`);
      opener?.focus();
    });
  });
  document.addEventListener('click', event => {
    const opener = (event.target as Element).closest<HTMLElement>('[data-modal-open]');
    if (!opener) return;
    const dialog = document.getElementById(opener.dataset.modalOpen!) as HTMLDialogElement | null;
    if (dialog?.showModal) dialog.showModal();
  });
})();
