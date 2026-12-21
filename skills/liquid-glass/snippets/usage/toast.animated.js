// The engine builds the toaster on the first toast: no markup needed.
document.getElementById('notify').addEventListener('click', () => {
  LiquidGlass.toast.success('Changes saved', { description: 'Friday at 10:00' });
});
