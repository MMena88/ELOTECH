export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
}

export function icon(name) {
  return '<svg class="icon" aria-hidden="true" focusable="false"><use href="/interface.svg#' + name + '"></use></svg>';
}

export function bindDialog(dialog) {
  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-close]') || event.target === dialog) dialog.close();
  });
}
