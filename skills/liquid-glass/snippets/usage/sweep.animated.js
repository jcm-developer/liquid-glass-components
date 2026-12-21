// The page turns behind a wave once the work is done. Where nothing can play (reduced motion,
// no view transitions), sweep() returns false and the page turns by itself.
const pay = document.getElementById('pay');
const paid = () => {
  document.getElementById('price').textContent = 'Paid';
  pay.textContent = 'Paid';
  pay.disabled = true;
};
pay.addEventListener('click', () => {
  const work = new Promise((done) => setTimeout(done, 600));
  const turned = LiquidGlass.sweep({
    control: pay,
    from: 'center',
    colors: ['#009646', '#35ba00', '#8ceb5a', '#c4ff78'],
    work,
    change: paid,
  });
  if (!turned) work.then(paid);
});
