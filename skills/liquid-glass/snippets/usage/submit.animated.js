// Give it the work as a function that returns a promise: a tick when it resolves, a shake when
// it rejects. Replace the timer with your request.
document.getElementById('save').addEventListener('click', (e) => {
  LiquidGlass.submit(e.currentTarget, () => new Promise((done) => setTimeout(done, 1400)));
});
