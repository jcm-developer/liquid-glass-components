// Static floating action button: opens and closes its actions (is-open) on click, and closes
// on Escape, a press outside or after an action is chosen. The animated copy buds them off
// on springs instead.
document.querySelectorAll('.glass-fab').forEach((fab) => {
  const trigger = fab.querySelector('.glass-fab__trigger');
  const open = (on) => {
    fab.classList.toggle('is-open', on);
    trigger.setAttribute('aria-expanded', String(on));
  };
  trigger.addEventListener('click', () => open(!fab.classList.contains('is-open')));
  fab.querySelectorAll('.glass-fab__action').forEach((action) => {
    action.addEventListener('click', () => { open(false); trigger.focus(); });
  });
  fab.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !fab.classList.contains('is-open')) return;
    open(false);
    trigger.focus();
  });
  document.addEventListener('pointerdown', (event) => {
    if (!fab.contains(event.target)) open(false);
  });
});
