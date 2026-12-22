// Static composer: Enter sends (Shift + Enter breaks the line; a touch keyboard always breaks
// it), a suggestion fills the field, and 'glass:send' ({ value }) carries the message. The field
// grows by itself where field-sizing is supported, else by its height here.
document.querySelectorAll('.glass-composer').forEach((form) => {
  const field = form.querySelector('.glass-composer__field');
  const grow = () => {
    if (CSS.supports('field-sizing', 'content')) return;
    field.style.height = 'auto';
    field.style.height = field.scrollHeight + 'px';
  };
  field.addEventListener('input', grow);
  field.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || matchMedia('(pointer: coarse)').matches) return;
    e.preventDefault();
    form.requestSubmit();
  });
  form.addEventListener('click', (e) => {
    const suggestion = e.target.closest('.glass-composer__suggestion');
    if (!suggestion) return;
    field.value = suggestion.textContent.trim();
    field.focus();
    grow();
  });
  form.addEventListener('submit', (e) => {
    const value = field.value.trim();
    if (!value || form.getAttribute('aria-busy') === 'true') {
      e.preventDefault();
      return;
    }
    if (form.hasAttribute('action')) return;
    e.preventDefault();
    if (form.dispatchEvent(new CustomEvent('glass:send', { bubbles: true, cancelable: true, detail: { value } }))) {
      field.value = '';
      grow();
    }
  });
});
