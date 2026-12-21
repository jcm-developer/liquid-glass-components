// Static toast: shows the one toast for five seconds, with no pile and no spring.
const toaster = document.querySelector('.glass-toaster');
const toast = toaster.querySelector('.glass-toast');
let hideTimer = 0;
document.getElementById('notify').addEventListener('click', () => {
  if (!toaster.matches(':popover-open')) toaster.showPopover();
  toast.hidden = false;
  clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    toast.hidden = true;
    toaster.hidePopover();
  }, 5000);
});
