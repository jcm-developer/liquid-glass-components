// Static file upload: lists the chosen files and marks the well while files are over it. The
// input takes the press and the drop by itself.
document.querySelectorAll('.glass-upload').forEach((upload) => {
  const input = upload.querySelector('.glass-upload__input');
  const list = upload.querySelector('.glass-upload__list');
  input.addEventListener('dragenter', () => upload.classList.add('is-over'));
  ['dragleave', 'drop'].forEach((type) => input.addEventListener(type, () => upload.classList.remove('is-over')));
  input.addEventListener('change', () => {
    list.replaceChildren(...[...input.files].map((file) => {
      const row = document.createElement('li');
      row.className = 'glass-upload__file';
      const name = document.createElement('span');
      name.className = 'glass-upload__name';
      name.textContent = file.name;
      const size = document.createElement('span');
      size.className = 'glass-upload__size';
      size.textContent = Math.max(1, Math.round(file.size / 1000)).toLocaleString() + ' KB';
      row.append(name, size);
      return row;
    }));
  });
});
