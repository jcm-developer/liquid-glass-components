// Static pagination: a press makes its page the current one, for a list that changes in place,
// and the arrows press the page beside it. The engine adds the sliding mark in the animated copy.
document.querySelectorAll('.glass-pagination').forEach((nav) => {
  const pages = [...nav.querySelectorAll('.glass-pagination__page')];
  const steps = [...nav.querySelectorAll('button.glass-pagination__step')];
  const beside = (step) => pages[pages.findIndex((p) => p.hasAttribute('aria-current')) + Number(step.dataset.step)];
  const sync = () => steps.forEach((step) => step.setAttribute('aria-disabled', String(!beside(step))));
  pages.forEach((page) => page.addEventListener('click', () => {
    pages.forEach((p) => p.removeAttribute('aria-current'));
    page.setAttribute('aria-current', 'page');
    sync();
  }));
  steps.forEach((step) => step.addEventListener('click', () => {
    const page = beside(step);
    if (page) page.click();
  }));
  sync();
});
