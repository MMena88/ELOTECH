import { getSupabaseCredentials, saveSupabaseCredentials, clearSupabaseCredentials, testConnection, isSupabaseConfigured } from './supabaseClient.js';

export function initSupabaseModal(onChange) {
  const modal = document.getElementById('supabase-modal');
  const url = document.getElementById('supabase-url-input');
  const key = document.getElementById('supabase-key-input');
  const feedback = document.getElementById('supabase-feedback');
  function updateStatus() {
    document.getElementById('supabase-status-badge').textContent = isSupabaseConfigured() ? 'Base de datos conectada.' : 'Los pedidos se guardan en este dispositivo.';
  }
  document.querySelectorAll('.open-supabase-modal-btn').forEach(button => button.addEventListener('click', () => {
    const saved = getSupabaseCredentials();
    url.value = saved.url;
    key.value = saved.key;
    feedback.textContent = '';
    updateStatus();
    modal.showModal();
  }));
  document.getElementById('supabase-config-form').addEventListener('submit', async event => {
    event.preventDefault();
    feedback.textContent = 'Comprobando conexión…';
    const result = await testConnection(url.value.trim(), key.value.trim());
    if (!result.success) { feedback.textContent = 'No se pudo conectar. '+result.message; return; }
    saveSupabaseCredentials(url.value, key.value);
    feedback.textContent = 'Conexión guardada.';
    updateStatus();
    await onChange();
  });
  document.getElementById('supabase-reset-btn').addEventListener('click', async () => {
    clearSupabaseCredentials();
    const saved = getSupabaseCredentials();
    url.value = saved.url; key.value = saved.key;
    feedback.textContent = 'Configuración de este navegador restablecida.';
    updateStatus();
    await onChange();
  });
}
