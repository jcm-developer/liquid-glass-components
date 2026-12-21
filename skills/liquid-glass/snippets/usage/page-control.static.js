// Static page control: a click makes its dot the current page. The engine adds the worm and
// the arrow keys in the animated copy.
document.querySelectorAll('.glass-page-control').forEach((control) => {
  const dots = control.querySelectorAll('.glass-page-control__dot');
  dots.forEach((dot) => dot.addEventListener('click', () => {
    dots.forEach((d) => d.removeAttribute('aria-current'));
    dot.setAttribute('aria-current', 'true');
  }));
});
