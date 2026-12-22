// Static banner: the close button hides it. A listener can keep it by cancelling 'glass:close'.
document.querySelectorAll('.glass-banner__close').forEach((close) => {
  const banner = close.closest('.glass-banner');
  close.addEventListener('click', () => {
    if (banner.dispatchEvent(new CustomEvent('glass:close', { bubbles: true, cancelable: true }))) banner.hidden = true;
  });
});
