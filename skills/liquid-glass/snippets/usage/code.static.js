// Static code field: puts each digit in its cell and fires glass:complete when the last one is
// in. Set aria-invalid="true" on the input to refuse the code; typing again clears it.
document.querySelectorAll('.glass-code').forEach((field) => {
  const input = field.querySelector('.glass-code__input');
  const cells = [...field.querySelectorAll('.glass-code__cell')];
  const point = () => {
    const at = Math.min(input.selectionStart || 0, cells.length - 1);
    cells.forEach((cell, i) => cell.classList.toggle('is-current', i === at));
  };
  const show = () => {
    cells.forEach((cell, i) => {
      const digit = input.value[i] || '';
      if (cell.textContent.trim() === digit && (digit || !cell.firstChild)) return;
      cell.replaceChildren();
      if (!digit) return;
      const drop = document.createElement('span');
      drop.className = 'glass-code__digit';
      drop.textContent = digit;
      cell.append(drop);
    });
    point();
  };
  cells.forEach((cell, i) => cell.style.setProperty('--glass-code-i', i));
  input.addEventListener('input', () => {
    if (/\D/.test(input.value)) input.value = input.value.replace(/\D/g, '');
    input.removeAttribute('aria-invalid');
    field.classList.remove('is-refused', 'is-accepted');
    show();
    if (input.value.length === cells.length) {
      field.dispatchEvent(new CustomEvent('glass:complete', { bubbles: true, detail: { value: input.value } }));
    }
  });
  // The press picks the digit under it, since the input's own letters are not under the cells.
  input.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const at = cells.findIndex((cell) => e.clientX <= cell.getBoundingClientRect().right);
    const from = Math.min(at < 0 ? cells.length : at, input.value.length);
    input.focus();
    input.setSelectionRange(from, Math.min(from + 1, input.value.length));
    point();
  });
  input.addEventListener('keyup', point);
  new MutationObserver(() => {
    field.classList.toggle('is-refused', input.getAttribute('aria-invalid') === 'true');
  }).observe(input, { attributes: true, attributeFilter: ['aria-invalid'] });
  show();
});
