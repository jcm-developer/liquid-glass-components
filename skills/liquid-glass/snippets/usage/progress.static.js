// Static progress: keeps the fill (--glass-progress) in step with aria-valuenow.
document.querySelectorAll('.glass-progress').forEach((bar) => {
  const paint = () => {
    if (!bar.hasAttribute('aria-valuenow')) return;
    const min = Number(bar.getAttribute('aria-valuemin') || 0);
    const max = Number(bar.getAttribute('aria-valuemax') || 100);
    bar.style.setProperty('--glass-progress', (bar.getAttribute('aria-valuenow') - min) / (max - min));
  };
  new MutationObserver(paint).observe(bar, { attributes: true, attributeFilter: ['aria-valuenow'] });
  paint();
});
