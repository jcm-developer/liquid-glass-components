// Static toggle: flips aria-checked on click. The engine does this in the animated copy.
document.querySelectorAll('.glass-toggle').forEach((toggle) => {
  toggle.addEventListener('click', () => {
    toggle.setAttribute('aria-checked', String(toggle.getAttribute('aria-checked') !== 'true'));
  });
});
