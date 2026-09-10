// Controlador del Modal de Configuración de Supabase para ELOTECH

import { 
  getSupabaseCredentials, 
  saveSupabaseCredentials, 
  clearSupabaseCredentials, 
  testConnection, 
  isSupabaseConfigured 
} from './supabaseClient.js';
import { sounds } from './sound.js';

export function initSupabaseModal(onConfigChanged) {
  const modal = document.getElementById('supabase-modal');
  const openBtns = document.querySelectorAll('.open-supabase-modal-btn');
  const closeBtn = document.getElementById('supabase-close-btn');
  const form = document.getElementById('supabase-config-form');
  const urlInput = document.getElementById('supabase-url-input');
  const keyInput = document.getElementById('supabase-key-input');
  const statusBadge = document.getElementById('supabase-status-badge');
  const feedbackEl = document.getElementById('supabase-feedback');
  const resetBtn = document.getElementById('supabase-reset-btn');

  function updateStatusDisplay() {
    const isConfigured = isSupabaseConfigured();
    const badges = document.querySelectorAll('.supabase-live-status');
    badges.forEach(badge => {
      if (isConfigured) {
        badge.className = 'status-indicator connected supabase-live-status';
        badge.innerHTML = '<span class="dot"></span> Supabase Conectado';
      } else {
        badge.className = 'status-indicator demo supabase-live-status';
        badge.innerHTML = '<span class="dot"></span> Modo Demo (Local)';
      }
    });

    if (statusBadge) {
      if (isConfigured) {
        statusBadge.innerHTML = '<span class="status-pill green">🟢 Base de Datos Conectada</span>';
      } else {
        statusBadge.innerHTML = '<span class="status-pill yellow">🟡 Modo Demo Local Activo</span>';
      }
    }
  }

  // Cargar valores existentes
  const creds = getSupabaseCredentials();
  if (urlInput) urlInput.value = creds.url;
  if (keyInput) keyInput.value = creds.key;
  updateStatusDisplay();

  openBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      sounds.playClick();
      const currentCreds = getSupabaseCredentials();
      if (urlInput) urlInput.value = currentCreds.url;
      if (keyInput) keyInput.value = currentCreds.key;
      if (feedbackEl) feedbackEl.innerHTML = '';
      if (modal) modal.classList.add('active');
    });
  });

  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => {
      sounds.playClick();
      modal.classList.remove('active');
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      sounds.playClick();

      const url = urlInput.value.trim();
      const key = keyInput.value.trim();

      if (!url || !key) {
        feedbackEl.innerHTML = '<div class="alert error">Por favor ingresa tanto la URL como la Anon Key.</div>';
        return;
      }

      feedbackEl.innerHTML = '<div class="alert info">Verificando conexión con Supabase...</div>';

      const result = await testConnection(url, key);
      if (result.success) {
        saveSupabaseCredentials(url, key);
        feedbackEl.innerHTML = '<div class="alert success">✅ ¡Conexión exitosa! Configuración guardada en este navegador.</div>';
        updateStatusDisplay();
        if (onConfigChanged) onConfigChanged();
        setTimeout(() => {
          modal.classList.remove('active');
        }, 1200);
      } else {
        feedbackEl.innerHTML = `<div class="alert error">❌ Error de conexión: ${result.message}. Verifica que hayas ejecutado el archivo supabase-schema.sql</div>`;
      }
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      sounds.playClick();
      clearSupabaseCredentials();
      if (urlInput) urlInput.value = '';
      if (keyInput) keyInput.value = '';
      feedbackEl.innerHTML = '<div class="alert info">Restaurado a Modo Demo local.</div>';
      updateStatusDisplay();
      if (onConfigChanged) onConfigChanged();
    });
  }

  // Copiar SQL
  const copySqlBtn = document.getElementById('copy-sql-btn');
  if (copySqlBtn) {
    copySqlBtn.addEventListener('click', () => {
      sounds.playClick();
      fetch('/supabase-schema.sql')
        .then(r => r.text())
        .then(sql => {
          navigator.clipboard.writeText(sql);
          copySqlBtn.innerText = '¡SQL Copiado!';
          setTimeout(() => {
            copySqlBtn.innerText = '📋 Copiar Script SQL';
          }, 2000);
        })
        .catch(() => {
          copySqlBtn.innerText = 'Ver supabase-schema.sql';
        });
    });
  }
}
