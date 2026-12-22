// Static submit button: the same states as LiquidGlass.submit(). Give it the work as a function
// that returns a promise: a tick when it resolves, a shake when it rejects.
async function submitWork(button, work) {
  const root = button.closest('.glass-submit');
  if (button.getAttribute('aria-disabled') === 'true') return;
  const status = root.querySelector('.glass-submit__status');
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  // The measured width goes in at once and is laid out: it is where the spring starts from.
  root.style.transition = 'none';
  root.style.setProperty('--glass-submit-w', button.offsetWidth + 'px');
  root.classList.add('is-sized');
  void button.offsetWidth;
  root.style.removeProperty('transition');
  root.classList.add('is-busy');
  button.setAttribute('aria-disabled', 'true');
  status.textContent = root.dataset.busy;
  const ok = await Promise.resolve().then(work).then(() => true, () => false);
  root.classList.replace('is-busy', ok ? 'is-done' : 'is-refused');
  status.textContent = ok ? root.dataset.done : root.dataset.error;
  await wait(ok ? 1500 : 560);
  root.classList.remove('is-done', 'is-refused');
  await wait(650);
  root.classList.remove('is-sized');
  root.style.removeProperty('--glass-submit-w');
  button.removeAttribute('aria-disabled');
  status.textContent = '';
}

// Replace the timer with your request.
document.getElementById('save').addEventListener('click', (e) => {
  submitWork(e.currentTarget, () => new Promise((done) => setTimeout(done, 1400)));
});
