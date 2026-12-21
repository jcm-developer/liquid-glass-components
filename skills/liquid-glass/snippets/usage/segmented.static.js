// Static segmented control: a press or the arrow keys move aria-checked, with no sliding.
document.querySelectorAll('.glass-segmented').forEach((group) => {
  const options = [...group.querySelectorAll('.glass-segmented__option')];
  const choose = (option) => {
    options.forEach((o) => {
      o.setAttribute('aria-checked', String(o === option));
      o.tabIndex = o === option ? 0 : -1;
    });
    option.focus();
  };
  options.forEach((o) => { o.tabIndex = o.getAttribute('aria-checked') === 'true' ? 0 : -1; });
  group.addEventListener('click', (e) => {
    const option = e.target.closest('.glass-segmented__option');
    if (option) choose(option);
  });
  group.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = options.indexOf(document.activeElement);
    choose(options[(at + step + options.length) % options.length]);
  });
});
