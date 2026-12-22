/**
 * File upload: a .glass-upload that swells under dragged files and lists the ones it holds.
 *
 * Liquid Glass Components v3.1.0. MIT License. https://github.com/jcm-developer/liquid-glass-components
 * Part of liquid-glass.js. Load after core.js, or use liquid-glass.js, which holds every
 * module in order.
 */
(function (global) {
  'use strict';
  const C = global.LiquidGlass && global.LiquidGlass._core;
  if (!C) return;

  /* ── File upload ── */

  /**
   * Writes a file size the way a person reads it.
   *
   * @param {number} bytes - The size in bytes.
   * @return {string} The size in B, KB or MB, in the reader's number format.
   */
  function fileSize(bytes) {
    if (bytes < 1000) return bytes + ' B';
    const kb = bytes / 1000;
    if (kb < 1000) return Math.round(kb).toLocaleString() + ' KB';
    return (kb / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' MB';
  }

  /**
   * Lists the files a .glass-upload's input holds, and sets .is-over while something is
   * dragged over it. The input itself takes the drop, so the files are the form's own.
   *
   * @param {HTMLElement} el - The .glass-upload.
   */
  function initUpload(el) {
    if (el.__glassUpload) return;
    const input = el.querySelector('.glass-upload__input');
    const list = el.querySelector('.glass-upload__list');
    if (!input) return;
    el.__glassUpload = true;
    const over = (on) => el.classList.toggle('is-over', on);
    input.addEventListener('dragenter', () => { if (!input.disabled) over(true); });
    input.addEventListener('dragleave', () => over(false));
    input.addEventListener('drop', () => over(false));

    const show = () => {
      if (!list) return;
      list.replaceChildren(...[...input.files].map((file, i) => {
        const row = document.createElement('li');
        row.className = 'glass-upload__file';
        row.style.setProperty('--glass-upload-i', i);
        const name = document.createElement('span');
        name.className = 'glass-upload__name';
        name.textContent = file.name;
        const size = document.createElement('span');
        size.className = 'glass-upload__size';
        size.textContent = fileSize(file.size);
        row.append(name, size);
        return row;
      }));
    };
    input.addEventListener('change', show);
    // A reset empties the input after its event.
    if (input.form) input.form.addEventListener('reset', () => setTimeout(show, 0));
    show();
  }

  C.register('.glass-upload', initUpload);
})(typeof window !== 'undefined' ? window : this);
