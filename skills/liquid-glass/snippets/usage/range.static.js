// Static range slider: keeps the two values in order, and the fill, the thumbs and the <output>
// in step with them.
document.querySelectorAll('.glass-range').forEach((range) => {
  const inputs = [...range.querySelectorAll('.glass-range__input')];
  const output = range.closest('.glass-slider-wrap').querySelector('output');
  const min = Number(inputs[0].min || 0);
  const max = Number(inputs[0].max || 100);
  const gap = Number(range.dataset.gap || 0);
  const dress = (value) => (range.dataset.prefix || '') + value + (range.dataset.suffix || '');
  const paint = () => {
    const [low, high] = inputs.map((input) => (input.value - min) / (max - min));
    range.style.setProperty('--glass-range-lo', low);
    range.style.setProperty('--glass-range-hi', high);
    range.classList.toggle('is-far', low > 0.5);
    if (output) output.textContent = inputs.map((input) => dress(input.value)).join(' – ');
  };
  inputs[0].addEventListener('input', () => {
    inputs[0].value = Math.min(inputs[0].value, inputs[1].value - gap);
    paint();
  });
  inputs[1].addEventListener('input', () => {
    inputs[1].value = Math.max(inputs[1].value, Number(inputs[0].value) + gap);
    paint();
  });
  paint();
});
