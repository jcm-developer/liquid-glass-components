// Static live activity: a press on the pill shows its details (is-open); Escape, a press outside
// or a [data-glass-close] button hides them. The animated copy swells from one to the other.
document.querySelectorAll('.glass-activity').forEach((root) => {
  const compact = root.querySelector('.glass-activity__compact');
  const detail = root.querySelector('.glass-activity__detail');
  const isOpen = () => root.classList.contains('is-open');
  const set = (on) => {
    const inside = root.contains(document.activeElement);
    root.classList.toggle('is-open', on);
    compact.setAttribute('aria-expanded', String(on));
    if (on) detail.focus({ preventScroll: true });
    else if (inside) compact.focus({ preventScroll: true });
    root.dispatchEvent(new CustomEvent('glass:change', { bubbles: true, detail: { open: on } }));
  };
  compact.addEventListener('click', () => set(true));
  detail.addEventListener('click', (e) => { if (e.target.closest('[data-glass-close]')) set(false); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) set(false); });
  document.addEventListener('pointerdown', (e) => { if (isOpen() && !root.contains(e.target)) set(false); });
});
