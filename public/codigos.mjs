// Los códigos del teclado escondido de GUME Land: crearlos, apagarlos y ver cuánto deja cada venta con el descuento puesto.
import { ico } from './iconos.mjs';

// Los productos de la tienda y cómo se reconocen en el inventario.
const TIENDA = [
  ['airpods', 'AirPods Pro 3', /airpods/], ['watch', 'Apple Watch SE 3', /apple watch|watch se/], ['timebox', 'TimeBox Evo', /timebox|divoom/], ['dji', 'DJI Mic Mini', /dji|mic mini/], ['spot', 'Echo Spot', /echo ?spot/],
  ['fire4k', 'Fire TV Stick 4K', /fire ?tv.*4k|4k.*fire/], ['firehd', 'Fire TV Stick HD', /fire ?tv/], ['echotime', 'Echo Time', /echo ?time/], ['sway', 'FreeSip Sway 30 oz', /sway|freesip/],
  ['slider20', 'SmoothSip Slider 20 oz', /slider.*\b20\b|owala.*\b20 ?oz/], ['slider12', 'SmoothSip Slider 12 oz', /slider/],
  ['lentes', 'Oho Smart Glasses', /smart ?glasses|lentes|gafas/], ['magsafe', 'Anker MagSafe', /anker.*(magsafe|maggo)|(magsafe|maggo).*anker|power ?bank/], ['yeti', 'Logitech G Yeti GX', /yeti (gx|orb|nano|x\b)|blue yeti|logitech.*yeti/]
];
const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const enTienda = (p) => (TIENDA.find(([, , r]) => r.test(llano(p.nombre))) || [])[0];
const suNombre = (id) => (TIENDA.find(([k]) => k === id) || [])[1];
const TECLADO = 'gume-sv.vercel.app/land';

// productos(): lo que hay en el inventario, [{nombre, precio, costo}]; avisa con toast y pregunta con seguro.
export function montarCodigos({ $, api, money, corto, pct, esc, hoy, toast, seguro, ocupado, mgPill, productos }) {
  let lista = null, editando = null, cargando = null;
  const f = $('#f-codigo'), caja = { codigo: $('#q-codigo'), valor: $('#q-valor'), producto: $('#q-producto'), minimo: $('#q-minimo'), hasta: $('#q-hasta') };
  const diaLargo = (iso) => new Intl.DateTimeFormat('es-SV', { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
  const cuanto = (c) => (c.tipo === 'dolares' ? corto(c.valor / 100) : c.valor + '%');
  const vencido = (c) => !!c.hasta && c.hasta < hoy();
  caja.producto.innerHTML = '<option value="">Toda la tienda</option>' + TIENDA.map(([id, n]) => `<option value="${id}">${n}</option>`).join('');

  const leer = () => {
    const tipo = f.elements['q-tipo'].value, centavos = (v) => (v === '' ? 0 : Math.round(Number(v) * 100));
    return { codigo: caja.codigo.value, tipo, valor: tipo === 'dolares' ? centavos(caja.valor.value) : Number(caja.valor.value), producto: caja.producto.value || null, minimo_c: centavos(caja.minimo.value), hasta: caja.hasta.value || null, activo: editando ? editando.activo : true };
  };
  const boleto = (c, dice) => `<div class="boleto"><span>${dice}</span><b>${esc(c.codigo || 'TUCODIGO')}</b><strong>−${cuanto(c)}</strong></div>`;
  // Lo que deja la venta más chica que puede usar el código, producto por producto.
  function queda(c) {
    return productos().filter((p) => p.precio > 0 && p.costo > 0 && enTienda(p) && (!c.producto || enTienda(p) === c.producto)).map((p) => {
      const n = Math.max(1, Math.ceil(c.minimo_c / 100 / p.precio)), venta = p.precio * n, menos = Math.min(c.tipo === 'dolares' ? c.valor / 100 : venta * c.valor / 100, venta), gana = venta - menos - p.costo * n;
      return { nombre: p.nombre, n, gana, margen: venta - menos > 0 ? gana / (venta - menos) : -1 };
    }).sort((a, b) => a.margen - b.margen);
  }
  function previa() {
    const c = leer(), el = $('#q-preview');
    $('#q-signo').textContent = c.tipo === 'dolares' ? '$' : '%';
    $('#q-signo').parentNode.classList.toggle('al-final', c.tipo !== 'dolares');
    if (!(c.valor > 0)) { el.innerHTML = '<h3>Vista previa</h3><p class="pv-empty">Escribí el código y el descuento. Acá vas a ver cuánto te queda en cada producto antes de publicarlo.</p>'; return; }
    const q = queda(c), malos = q.filter((x) => x.gana < -0.004);
    el.innerHTML = '<h3>Vista previa</h3>' + boleto(c, c.producto ? suNombre(c.producto) : 'Toda la tienda')
      + (q.length ? `<p class="pv-titulo">Lo que te queda por venta</p>` + q.slice(0, 4).map((x) => `<div class="pv-line con-mg"><span>${esc(x.nombre)}${x.n > 1 ? ' × ' + x.n : ''}</span><b class="${x.gana < -0.004 ? 'neg' : ''}">${money(x.gana)}</b>${mgPill(x.margen)}</div>`).join('') + (q.length > 4 && malos.length < 5 ? `<p class="pv-nota">En los otros ${q.length - 4} te queda más margen.</p>` : '') : '<p class="pv-nota">Cuando registrés compras de ese producto, acá vas a ver cuánto te queda.</p>')
      + (malos.length ? `<div class="pv-warn">${ico('alerta', 16)}<span>${malos.length === 1 ? 'Con este código perdés dinero en ' + esc(malos[0].nombre) + '.' : 'Con este código perdés dinero en ' + malos.length + ' productos.'}</span></div>` : '');
  }
  function limpiar() {
    editando = null; f.reset();
    $('#q-edit').hidden = true; $('#q-title').textContent = 'Crear un código'; $('#q-guardar span').textContent = 'Guardar código'; $('#q-error').textContent = '';
    previa();
  }
  function pintar() {
    const el = $('#lista-codigos');
    if (!lista) { el.innerHTML = '<p class="empty">Cargando…</p>'; return; }
    el.innerHTML = lista.length ? lista.map((c) => {
      const estado = vencido(c) ? 'vencido' : c.activo ? 'vivo' : 'apagado', para = [c.producto ? 'Solo ' + suNombre(c.producto) : 'Toda la tienda', c.minimo_c && 'compra mínima ' + corto(c.minimo_c / 100), c.hasta && (estado === 'vencido' ? 'venció' : 'vence') + ' el ' + diaLargo(c.hasta)].filter(Boolean).join(' · ');
      return `<div class="codigo ${estado}">${boleto(c, { vivo: 'Activo', apagado: 'Apagado', vencido: 'Vencido' }[estado])}<p>${para}</p><div class="codigo-pie">${estado === 'vivo' ? `<button type="button" class="btn ghost" data-codigo-copiar="${c.codigo}" aria-label="Copiar el mensaje de ${c.codigo} para tus clientes">${ico('copia', 14)}Copiar</button>` : ''}${estado === 'vencido' ? '' : `<button type="button" class="btn ghost" data-codigo-apagar="${c.codigo}">${c.activo ? 'Apagar' : 'Prender'}</button>`}<span class="acts"><button type="button" data-codigo-editar="${c.codigo}" aria-label="Editar ${c.codigo}">${ico('lapiz', 16)}</button><button type="button" data-codigo-borrar="${c.codigo}" aria-label="Borrar ${c.codigo}">${ico('basura', 16)}</button></span></div></div>`;
    }).join('') : '<p class="empty">Todavía no tenés códigos. Creá el primero y pasáselo a tus clientes.</p>';
  }
  // Se piden al entrar a la sección, no antes.
  async function abrir() {
    if (!f.contains(document.activeElement)) previa();
    if (lista || cargando) return;
    pintar();
    cargando = api('/api/promos').then((j) => { lista = j.codigos; pintar(); }).catch((x) => { $('#lista-codigos').innerHTML = `<p class="empty">${esc(x.message)}</p>`; }).finally(() => { cargando = null; });
  }
  const mandar = async (cuerpo) => { lista = (await api('/api/promos', cuerpo)).codigos; pintar(); };
  const mensaje = (c) => `Código ${c.codigo}: ${cuanto(c)} de descuento en ${c.producto ? suNombre(c.producto) : 'GUME Land'}${c.minimo_c ? ', en compras desde ' + corto(c.minimo_c / 100) : ''}. Entrá a ${TECLADO}, buscá el teclado escondido de la máquina y marcalo.${c.hasta ? ' Vence el ' + diaLargo(c.hasta) + '.' : ''}`;
  const HACER = {
    copiar: async (c) => { const t = mensaje(c); try { await navigator.clipboard.writeText(t); toast('Mensaje copiado'); } catch (e) { if (navigator.share) navigator.share({ text: t }).catch(() => {}); else toast('No se pudo copiar', true); } },
    apagar: async (c, b) => { ocupado(b, true); try { await mandar({ accion: 'guardarCodigo', antes: c.codigo, codigo: { ...c, activo: !c.activo } }); toast(c.codigo + (c.activo ? ' apagado' : ' prendido')); } catch (x) { ocupado(b, false); toast(x.message, true); } },
    editar: (c) => {
      editando = c;
      f.elements['q-tipo'].value = c.tipo; caja.codigo.value = c.codigo; caja.valor.value = c.tipo === 'dolares' ? c.valor / 100 : c.valor; caja.producto.value = c.producto || ''; caja.minimo.value = c.minimo_c ? c.minimo_c / 100 : ''; caja.hasta.value = c.hasta || '';
      $('#q-edit').hidden = false; $('#q-title').textContent = 'Editar código'; $('#q-guardar span').textContent = 'Guardar cambios'; $('#q-error').textContent = '';
      previa(); window.scrollTo(0, 0);
    },
    borrar: async (c) => { if (!await seguro('¿Borrar ' + c.codigo + '?', 'Deja de servir en el teclado de GUME Land.', 'Borrar código')) return; try { await mandar({ accion: 'borrarCodigo', codigo: c.codigo }); if (editando && editando.codigo === c.codigo) limpiar(); toast('Código borrado'); } catch (x) { toast(x.message, true); } }
  };
  $('#v-codigos').addEventListener('click', (e) => {
    for (const k of Object.keys(HACER)) { const b = e.target.closest('[data-codigo-' + k + ']'), c = b && lista.find((x) => x.codigo === b.getAttribute('data-codigo-' + k)); if (c) return HACER[k](c, b); }
  });
  caja.codigo.addEventListener('input', function () { const t = llano(this.value).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); if (t !== this.value) this.value = t; });
  f.addEventListener('input', previa);
  $('#q-cancel').addEventListener('click', limpiar);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const c = leer(), err = $('#q-error'), btn = $('#q-guardar'), antes = editando;
    err.textContent = '';
    if (!/^[A-Z0-9]{4,12}$/.test(c.codigo)) { err.textContent = 'El código lleva de 4 a 12 letras o números.'; return; }
    if (!(c.valor > 0) || (c.tipo === 'porciento' && (!Number.isInteger(c.valor) || c.valor > 90))) { err.textContent = c.tipo === 'dolares' ? 'Escribí de cuántos dólares es el descuento.' : 'El porcentaje va de 1 a 90, sin decimales.'; return; }
    if (c.minimo_c < 0) { err.textContent = 'La compra mínima no puede ser negativa.'; return; }
    ocupado(btn, true);
    try { await mandar({ accion: 'guardarCodigo', codigo: c, ...(antes && { antes: antes.codigo }) }); limpiar(); toast(antes ? 'Código actualizado' : 'Código ' + c.codigo + ' listo. Ya se puede marcar en el teclado.'); } catch (x) { err.textContent = x.message; }
    ocupado(btn, false);
  });
  // Al cambiar de persona o cerrar la sesión no queda nada a la vista.
  return { abrir, olvidar() { lista = null; limpiar(); pintar(); }, actualizar() { if (!$('#v-codigos').classList.contains('on')) return; previa(); } };
}
