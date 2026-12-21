// Opens each dialog from its [data-dialog] button. The dialog fills the viewport, so a press on
// it that misses the panel is a press on the backdrop; that and [data-close] close it.
document.querySelectorAll('[data-dialog]').forEach((button) => {
  const dialog = document.getElementById(button.dataset.dialog);
  button.addEventListener('click', () => dialog.showModal());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-close]')) dialog.close();
  });
});
