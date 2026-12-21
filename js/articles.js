const filters = document.querySelectorAll('.filters button');
const rows = document.querySelectorAll('.row');
const list = document.getElementById('rows');
const preview = document.getElementById('preview');

if (checkElements()) {
  filterRows();
  showPreview();
}

function checkElements() {
  const missing = [];
  if (!filters.length) missing.push('filters');
  if (!rows.length) missing.push('rows');
  if (!list) missing.push('list');
  if (!preview) missing.push('preview');
  if (missing.length) console.warn('Articles: missing', missing.join(', '));
  return missing.length === 0;
}

function filterRows() {
  for (const button of filters) {
    button.addEventListener('click', () => {
      const topic = button.dataset.topic;
      filters.forEach((b) => b.setAttribute('aria-pressed', b === button));
      rows.forEach((row) => {
        row.hidden = topic !== 'all' && row.dataset.topic !== topic;
      });
    });
  }
}

function showPreview() {
  list.addEventListener('pointermove', (e) => {
    const row = e.target.closest('.row');
    preview.hidden = !row;
    if (!row) return;

    const box = list.getBoundingClientRect();
    preview.style.left = `${e.clientX - box.left + 36}px`;
    preview.style.top = `${e.clientY - box.top - 150}px`;
  });

  list.addEventListener('pointerleave', () => {
    preview.hidden = true;
  });
}
