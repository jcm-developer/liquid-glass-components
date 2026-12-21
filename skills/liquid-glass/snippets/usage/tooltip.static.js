// Static tooltip: CSS opens it on hover and focus. This only adds Escape, which closes an open
// tip until the pointer or focus leaves. The engine does this in the animated copy.
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  document.querySelectorAll('.glass-tooltip:hover, .glass-tooltip:focus-within').forEach((tooltip) => {
    tooltip.classList.add('is-dismissed');
  });
});
document.querySelectorAll('.glass-tooltip').forEach((tooltip) => {
  const restore = () => tooltip.classList.remove('is-dismissed');
  tooltip.addEventListener('pointerleave', restore);
  tooltip.addEventListener('focusout', restore);
});
