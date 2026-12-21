// Static stepper: its buttons move the number within data-min and data-max. The engine adds
// the roll, the give at a limit and press and hold in the animated copy.
document.querySelectorAll('.glass-stepper').forEach((stepper) => {
  const output = stepper.querySelector('.glass-stepper__value');
  const buttons = stepper.querySelectorAll('[data-glass-step]');
  const min = Number(stepper.dataset.min ?? -Infinity);
  const max = Number(stepper.dataset.max ?? Infinity);
  const step = Number(stepper.dataset.step || 1);
  const limits = () => buttons.forEach((b) => {
    const v = Number(output.textContent) + Number(b.dataset.glassStep) * step;
    if (v < min || v > max) b.setAttribute('aria-disabled', 'true');
    else b.removeAttribute('aria-disabled');
  });
  buttons.forEach((b) => b.addEventListener('click', () => {
    const v = Number(output.textContent) + Number(b.dataset.glassStep) * step;
    if (v < min || v > max) return;
    output.textContent = v;
    limits();
  }));
  limits();
});
