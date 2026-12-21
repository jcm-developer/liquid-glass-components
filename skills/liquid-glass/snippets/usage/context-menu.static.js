// Static context menu: opens at the press point (or the menu key), closes on a choice, Escape
// or a press outside. The engine adds the drop, the lift and the arrow keys.
document.querySelectorAll('.glass-context').forEach((area) => {
  const menu = area.querySelector('.glass-context__menu');
  const target = area.querySelector('.glass-context__target') || area;
  const close = () => menu.classList.remove('is-open');
  target.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const box = area.getBoundingClientRect();
    const keyboard = e.button !== 2 || (!e.clientX && !e.clientY);
    const x = keyboard ? 16 : e.clientX - box.left;
    const y = keyboard ? 16 : e.clientY - box.top;
    menu.style.setProperty('--glass-context-x', Math.max(8, Math.min(x, box.width - menu.offsetWidth - 8)) + 'px');
    menu.style.setProperty('--glass-context-y', Math.max(8, Math.min(y, box.height - menu.offsetHeight - 8)) + 'px');
    menu.classList.add('is-open');
    (menu.querySelector('[role="menuitem"]') || menu).focus();
  });
  menu.querySelectorAll('[role="menuitem"]').forEach((row) => { row.tabIndex = -1; });
  menu.addEventListener('click', (e) => { if (e.target.closest('[role="menuitem"]')) close(); });
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { close(); target.focus(); }
    if (e.key === 'Enter' && e.target.closest('[role="menuitem"]')) close();
  });
  document.addEventListener('pointerdown', (e) => { if (!menu.contains(e.target)) close(); });
});
