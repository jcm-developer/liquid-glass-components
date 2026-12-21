// Static slider: keeps the fill (--glass-slider-pct) and the <output> in step with the value.
document.querySelectorAll('input.glass-slider').forEach((input) => {
  const output = input.id ? document.querySelector('output[for="' + input.id + '"]') : null;
  const paint = () => {
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    input.style.setProperty('--glass-slider-pct', ((input.value - min) / (max - min)) * 100 + '%');
    if (output) output.textContent = input.value + (input.dataset.suffix || '');
  };
  input.addEventListener('input', paint);
  paint();
});
