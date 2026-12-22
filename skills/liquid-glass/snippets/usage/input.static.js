// Static fields: the eye shows and hides a password, the cross empties a search bar. The engine
// does both in the animated copy.
document.querySelectorAll('.glass-field__reveal').forEach((button) => {
  const input = button.parentElement.querySelector('.glass-input');
  button.addEventListener('click', () => {
    const shown = button.getAttribute('aria-pressed') !== 'true';
    input.type = shown ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(shown));
  });
});
document.querySelectorAll('.glass-field__clear').forEach((button) => {
  const input = button.parentElement.querySelector('.glass-input');
  button.addEventListener('click', () => {
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  });
});
