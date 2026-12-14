(function () {
  function normalize(value: string | null | undefined) { return String(value || '').replace(/\D/g, ''); }
  function link(number: string, text = '') {
    const recipient = normalize(number);
    return `https://wa.me/${recipient}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  }
  function messageLink(text?: string) { return `https://wa.me/?text=${encodeURIComponent(text || '')}`; }
  window.SodamWhatsApp = { normalize, link, messageLink };
})();
