// Svelte action: fades and lifts an element in the first time it scrolls into view.
// Elements already on screen at load are left alone, so nothing flashes.
export function reveal(node, opts = {}) {
  if (typeof IntersectionObserver === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = node.getBoundingClientRect();
  if (r.top < window.innerHeight * 0.92 && r.bottom > 0) {
    node.classList.add('rv', 'rv-in');
    return;
  }
  node.classList.add('rv');
  if (opts.delay) node.style.setProperty('--rv-d', opts.delay + 'ms');
  const io = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        node.classList.add('rv-in');
        io.disconnect();
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
  );
  io.observe(node);
  return { destroy: () => io.disconnect() };
}
