// Static command palette: typing filters the rows, the arrows move the lit one, Enter or a press
// picks it ('glass:select', { value, item }) and closes the dialog, and Command K or Control K
// (data-glass-shortcut) opens it. usage/dialog.js opens it from its button.
document.querySelectorAll('.glass-command').forEach((root, n) => {
  const field = root.querySelector('.glass-command__field');
  const empty = root.querySelector('.glass-command__empty');
  const items = [...root.querySelectorAll('.glass-command__item')];
  const live = () => items.filter((item) => !item.hidden && item.getAttribute('aria-disabled') !== 'true');
  let active = null;
  const light = (item) => {
    active = item || null;
    items.forEach((other) => other.setAttribute('aria-selected', String(other === active)));
    if (active) field.setAttribute('aria-activedescendant', active.id);
    else field.removeAttribute('aria-activedescendant');
    if (active) active.scrollIntoView({ block: 'nearest' });
  };
  const filter = () => {
    const words = field.value.toLowerCase().split(/\s+/).filter(Boolean);
    items.forEach((item) => {
      const text = (item.textContent + ' ' + (item.dataset.keywords || '')).toLowerCase();
      item.hidden = !words.every((word) => text.includes(word));
    });
    root.querySelectorAll('.glass-command__group').forEach((group) => {
      group.hidden = !group.querySelector('.glass-command__item:not([hidden])');
    });
    if (empty) empty.textContent = items.some((item) => !item.hidden) ? '' : empty.dataset.text;
    light(live()[0]);
  };
  const pick = (item) => {
    const detail = { value: item.dataset.value || item.textContent.trim(), item };
    if (root.dispatchEvent(new CustomEvent('glass:select', { bubbles: true, cancelable: true, detail })) && root.close) root.close();
  };
  items.forEach((item, i) => { item.id = item.id || `glass-command-${n}-${i}`; });
  field.addEventListener('input', filter);
  field.addEventListener('keydown', (e) => {
    const rows = live();
    if (e.isComposing || !rows.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      light(rows[(rows.indexOf(active) + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]);
    } else if (e.key === 'Enter' && active) {
      e.preventDefault();
      pick(active);
    }
  });
  root.addEventListener('pointermove', (e) => {
    const item = e.target.closest('.glass-command__item');
    if (item && item !== active && live().includes(item)) light(item);
  });
  root.addEventListener('click', (e) => {
    const item = e.target.closest('.glass-command__item');
    if (item && live().includes(item)) pick(item);
  });
  root.addEventListener('close', () => { field.value = ''; filter(); });
  if (root.dataset.glassShortcut && root.showModal) {
    document.addEventListener('keydown', (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.key.toLowerCase() !== root.dataset.glassShortcut) return;
      e.preventDefault();
      if (root.open) root.close();
      else if (!document.querySelector('dialog[open]')) root.showModal();
    });
  }
  filter();
});
