(function () {
  const one = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => root.querySelector<T>(selector);
  const all = <T extends Element = HTMLElement>(selector: string, root: ParentNode = document) => [...root.querySelectorAll<T>(selector)];
  function element<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: unknown) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }
  function setText(target: string | HTMLElement | null, value: unknown, fallback = '') {
    const node = typeof target === 'string' ? document.getElementById(target) : target;
    if (node) node.textContent = value == null || value === '' ? fallback : String(value);
    return node;
  }
  function on(target: string | Element | null, event: string, selector: string | null | undefined, handler: (event: Event, match: Element) => void) {
    const node = typeof target === 'string' ? one(target) : target;
    if (!node) return () => {};
    const listener = selector ? (e: Event) => { const match = (e.target as Element).closest(selector); if (match && node.contains(match)) handler(e, match); } : handler as EventListener;
    node.addEventListener(event, listener);
    return () => node.removeEventListener(event, listener);
  }
  window.SodamDOM = { one, all, element, setText, on };
})();
