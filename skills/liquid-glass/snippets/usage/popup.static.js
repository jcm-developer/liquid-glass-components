// Static menus and popover: the button opens and closes its panel (is-open); a menu row or a
// [data-glass-close] button closes it, so do Escape and a press outside. Menu rows take the
// arrow keys. The animated copy grows, stretches or unfolds the glass instead.
document.querySelectorAll('.glass-menu, .glass-dropdown, .glass-popover').forEach((root) => {
  const trigger = root.querySelector('[aria-expanded]');
  const panel = document.getElementById(trigger.getAttribute('aria-controls'));
  const items = [...panel.querySelectorAll('[role^="menuitem"]')];
  const open = (on) => {
    root.classList.toggle('is-open', on);
    trigger.setAttribute('aria-expanded', String(on));
    if (on) (items[0] || panel.querySelector('button') || panel).focus();
  };
  items.forEach((item) => { item.tabIndex = -1; });
  trigger.addEventListener('click', () => open(!root.classList.contains('is-open')));
  panel.addEventListener('click', (e) => {
    if (e.target.closest('[role^="menuitem"], [data-glass-close]')) {
      open(false);
      trigger.focus();
    }
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('is-open')) {
      open(false);
      trigger.focus();
      return;
    }
    const at = items.indexOf(document.activeElement);
    if (at < 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      items[at].click();
    }
  });
  document.addEventListener('click', (e) => {
    if (!root.contains(e.target)) open(false);
  });
});
