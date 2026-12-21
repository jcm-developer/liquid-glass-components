// Static budding tools: a button with aria-controls shows and hides its bud. The engine does
// this in the animated copy.
document.querySelectorAll('[aria-controls]').forEach((button) => {
  const bud = document.getElementById(button.getAttribute('aria-controls'));
  if (!bud || !bud.classList.contains('glass-toolbar--bud')) return;
  button.addEventListener('click', () => {
    const on = !bud.classList.contains('is-open');
    bud.classList.toggle('is-open', on);
    button.setAttribute('aria-expanded', String(on));
  });
});
