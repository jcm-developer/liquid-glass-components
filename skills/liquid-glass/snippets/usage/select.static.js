// Static select: opens and closes the list (is-open), picks with a press, the arrow keys and
// Enter, and closes on Escape or a press outside. The animated copy stretches the list instead.
document.querySelectorAll('.glass-select').forEach((select) => {
  const trigger = select.querySelector('.glass-select__trigger');
  const value = select.querySelector('.glass-select__value');
  const options = [...select.querySelectorAll('[role="option"]')];
  const enabled = () => options.filter((o) => o.getAttribute('aria-disabled') !== 'true');
  const open = (on) => {
    select.classList.toggle('is-open', on);
    trigger.setAttribute('aria-expanded', String(on));
    if (on) (options.find((o) => o.getAttribute('aria-selected') === 'true') || enabled()[0]).focus();
  };
  const pick = (option) => {
    options.forEach((o) => o.setAttribute('aria-selected', String(o === option)));
    value.textContent = option.textContent;
    open(false);
    trigger.focus();
  };
  options.forEach((o) => { o.tabIndex = -1; });
  trigger.addEventListener('click', () => open(!select.classList.contains('is-open')));
  options.forEach((o) => o.addEventListener('click', () => {
    if (o.getAttribute('aria-disabled') !== 'true') pick(o);
  }));
  select.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && select.classList.contains('is-open')) {
      open(false);
      trigger.focus();
      return;
    }
    const list = enabled();
    const at = list.indexOf(document.activeElement);
    if (at < 0) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      list[(at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(list[at]);
    }
  });
  document.addEventListener('click', (e) => {
    if (!select.contains(e.target)) open(false);
  });
});
