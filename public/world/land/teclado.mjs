// El teclado escondido detrás de la placa de la máquina. Se marca un código y, si sirve, baja el total de la bolsa.
import { codigo, condiciones, cuanto, limpio, probar, quitar } from '../codigo.mjs';
import { ico } from './iconos.mjs';

const TECLAS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'], LARGO = 12;
export class Teclado {
  // ruido: para los pitidos; alCambiar: cuando se pone o se quita un código; alCerrar; verBolsa.
  constructor({ ruido, alCambiar, alCerrar, verBolsa }) {
    Object.assign(this, { ruido, alCambiar, alCerrar, verBolsa, marcado: '' });
    const d = this.caja = document.createElement('dialog');
    d.className = 'teclado';
    d.setAttribute('aria-label', 'Teclado de códigos');
    document.body.append(d);
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tecla]');
      if (b) return this.tocar(b.dataset.tecla);
      if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
    });
    d.addEventListener('close', () => this.alCerrar());
    d.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || this.premio) return;
      // Con teclado de verdad, Enter es "Listo"; si la persona llegó con Tab a una tecla, Enter la aprieta.
      if (/^[a-z0-9]$/i.test(e.key)) { e.preventDefault(); this.escribe = true; this.tocar(e.key.toUpperCase()); } else if (e.key === 'Backspace') { e.preventDefault(); this.tocar('borrar'); } else if (e.key === 'Tab') this.escribe = false; else if (e.key === 'Enter' && this.escribe) { e.preventDefault(); this.tocar('listo'); }
    });
    d.addEventListener('paste', (e) => { if (this.premio) return; e.preventDefault(); this.escribe = true; this.marcado = limpio(e.clipboardData.getData('text')); this.decir(''); });
  }
  abrir() { this.marcado = ''; this.mal = this.escribe = false; this.premio = codigo(); this.pintar(); this.caja.showModal(); }
  pintar() {
    const c = this.premio;
    this.caja.innerHTML = `<div class="teclado-dentro"><button type="button" class="tecla" data-tecla="cerrar" aria-label="Cerrar el teclado">${ico('x')}</button>` + (c
      ? `<h2>Código puesto</h2><div class="boleto"><span>Código</span><b>${c.codigo}</b><strong>−${cuanto(c)}</strong></div><p class="teclado-nota">Ya está en tu bolsa y va en tu pedido. ${condiciones(c)}</p><div class="teclado-pie"><button type="button" class="agregar" data-tecla="bolsa">Ver mi bolsa</button></div><div class="teclado-enlaces"><button type="button" data-tecla="otro">Marcar otro</button><button type="button" data-tecla="quitar">Quitar el código</button></div>`
      : `<h2>Teclado secreto</h2><div class="pantallita" role="status"><span class="marcado"></span><small></small></div><div class="teclas">${TECLAS.map((t) => `<button type="button" class="tecla" data-tecla="${t}">${t}</button>`).join('')}</div><div class="teclado-pie"><button type="button" class="opcion" data-tecla="borrar">Borrar</button><button type="button" class="agregar" data-tecla="listo">Listo</button></div>`) + '</div>';
    if (!c) this.decir('');
  }
  decir(texto, mal = false) {
    const p = this.caja.querySelector('.pantallita');
    if (!p) return;
    p.classList.toggle('no-sirve', mal);
    p.children[0].textContent = this.marcado;
    p.children[1].textContent = texto || (this.marcado ? '' : 'Marcá tu código');
  }
  async tocar(t) {
    if (t === 'cerrar') return this.caja.close();
    if (t === 'bolsa') { this.caja.close(); return this.verBolsa(); }
    if (t === 'otro' || t === 'quitar') { if (t === 'quitar') { quitar(); this.alCambiar(null); } this.premio = null; this.marcado = ''; this.pintar(); return this.caja.querySelector('.teclas button').focus(); }
    if (this.espera) return;
    if (t === 'borrar') { this.marcado = this.marcado.slice(0, -1); this.ruido('tecla', 2); return this.decir(''); }
    if (t !== 'listo') { if (this.mal) { this.marcado = ''; this.mal = false; } if (this.marcado.length < LARGO) this.marcado += t; this.ruido('tecla', TECLAS.indexOf(t)); return this.decir(''); }
    if (!this.marcado) return this.decir('Marcá tu código');
    this.espera = true; this.decir('Revisando…');
    try { this.premio = await probar(this.marcado); this.ruido('premio'); this.alCambiar(this.premio); this.pintar(); this.caja.querySelector('.agregar').focus(); } catch (e) { this.mal = true; this.ruido('error'); this.decir(e.message, true); }
    this.espera = false;
  }
}
