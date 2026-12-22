// Static tab bar. Links: a press moves aria-current="page", for pages that change without a
// reload. Tabs (role="tab"): a press or the arrow keys move aria-selected and show that
// tab's panel, with no sliding.
document.querySelectorAll('.glass-tabs').forEach((bar) => {
  const tabs = [...bar.querySelectorAll('.glass-tabs__tab')];
  if (!tabs.some((t) => t.getAttribute('role') === 'tab')) {
    bar.addEventListener('click', (e) => {
      const link = e.target.closest('.glass-tabs__tab');
      if (!link) return;
      tabs.forEach((t) => {
        if (t === link) t.setAttribute('aria-current', 'page');
        else t.removeAttribute('aria-current');
      });
    });
    return;
  }
  const select = (tab) => {
    tabs.forEach((t) => {
      t.setAttribute('aria-selected', String(t === tab));
      t.tabIndex = t === tab ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = t !== tab;
    });
    tab.focus();
  };
  tabs.forEach((t) => { t.tabIndex = t.getAttribute('aria-selected') === 'true' ? 0 : -1; });
  bar.addEventListener('click', (e) => {
    const tab = e.target.closest('.glass-tabs__tab');
    if (tab) select(tab);
  });
  bar.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = tabs.indexOf(document.activeElement);
    select(tabs[(at + step + tabs.length) % tabs.length]);
  });
});
