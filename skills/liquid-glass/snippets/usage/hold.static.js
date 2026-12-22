// Static hold button: times the hold and fires glass:hold when it is complete. Listen for that,
// never for click. A press with no hold behind it (a screen reader's) asks once, then confirms.
document.querySelectorAll('.glass-hold').forEach((button) => {
  const texts = button.querySelectorAll('.glass-hold__label, .glass-hold__fill');
  const label = texts[0].textContent;
  const say = (text) => texts.forEach((t) => { t.textContent = text || label; });
  let timer = 0;
  const drop = () => {
    if (button.classList.contains('is-held')) return;
    clearTimeout(timer);
    button.classList.remove('is-holding', 'is-armed');
    say('');
  };
  const complete = () => {
    drop();
    button.style.minWidth = button.offsetWidth + 'px';
    button.classList.add('is-held');
    say(button.dataset.done);
    button.dispatchEvent(new CustomEvent('glass:hold', { bubbles: true }));
    timer = setTimeout(() => {
      button.classList.remove('is-held');
      button.style.minWidth = '';
      say('');
    }, 1400);
  };
  const start = () => {
    if (button.classList.contains('is-held')) return;
    drop();
    button.classList.add('is-holding');
    timer = setTimeout(complete, parseFloat(getComputedStyle(button).getPropertyValue('--glass-hold-time')));
  };
  const isKey = (e) => e.key === 'Enter' || e.key === ' ';
  button.addEventListener('pointerdown', (e) => { if (e.button === 0) start(); });
  ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((type) => button.addEventListener(type, drop));
  button.addEventListener('keydown', (e) => {
    if (!isKey(e)) return;
    e.preventDefault();
    if (!e.repeat) start();
  });
  button.addEventListener('keyup', (e) => {
    if (!isKey(e)) return;
    e.preventDefault();
    drop();
  });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  button.addEventListener('click', (e) => {
    e.preventDefault();
    if (e.detail !== 0 || button.classList.contains('is-held')) return;
    if (button.classList.contains('is-armed')) {
      complete();
      return;
    }
    button.classList.add('is-armed');
    say(button.dataset.confirm);
    timer = setTimeout(drop, 5000);
  });
});
