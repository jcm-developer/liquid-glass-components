// Opens each dialog from its [data-dialog] button. The dialog fills the viewport, so a press on
// it that misses the panel is a press on the backdrop; that and [data-close] close it. An alert
// does not close from the backdrop: it wobbles (.is-refusing) and waits for an answer.
document.querySelectorAll('[data-dialog]').forEach((button) => {
  const dialog = document.getElementById(button.dataset.dialog);
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && dialog.classList.contains('glass-modal--alert')) {
      dialog.classList.remove('is-refusing');
      void dialog.offsetWidth; // restart the wobble
      dialog.classList.add('is-refusing');
    } else if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
  });
  dialog.addEventListener('animationend', (e) => {
    if (e.animationName === 'glass-modal-refuse') dialog.classList.remove('is-refusing');
  });
});
