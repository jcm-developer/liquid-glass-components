// Static password eye: shows and hides the password. The engine does this in the animated copy.
document.querySelectorAll('.glass-field__reveal').forEach((button) => {
  const input = button.parentElement.querySelector('.glass-input');
  button.addEventListener('click', () => {
    const shown = button.getAttribute('aria-pressed') !== 'true';
    input.type = shown ? 'text' : 'password';
    button.setAttribute('aria-pressed', String(shown));
  });
});
