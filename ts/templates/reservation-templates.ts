(function () {
  function capitalize(value: string | null | undefined) { return window.SodamFormat?.capitalize(value) || String(value || ''); }
  function summary(draft: ReservationDraftData = {}): ReservationSummary {
    const quantity = Number(draft.quantity) || 1;
    const size = capitalize(draft.size || 'medium');
    const byPiece = /pieces$/.test(draft.servings || '');
    return {
      pastry: `${draft.pastryName || 'Pastry'} · ${quantity} ${quantity === 1 ? 'item' : 'items'}`,
      size: byPiece ? `${size} pieces` : `${size} · ${draft.servings || '6–8'} servings`,
      date: draft.date ? (window.SodamFormat?.date(draft.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) || draft.date) : '',
      time: window.SodamFormat?.timeRange(draft.time) || '',
      fulfilment: capitalize(draft.fulfilment || 'delivery'),
      address: draft.fulfilment === 'pickup' ? 'Pickup · details shared after confirmation' : [draft.street, draft.area, draft.city].filter(Boolean).join(', ')
    };
  }
  function setText(id: string, value?: string | null, fallback = 'Not provided') {
    const node = document.getElementById(id);
    if (node) node.textContent = value || fallback;
  }
  window.ReservationTemplates = { summary, setText };
})();
