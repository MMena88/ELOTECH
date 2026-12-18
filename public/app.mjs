// GUME Inventario: lo que se ve y se toca. Los cálculos viven en engine.js y los datos, en tu almacén (/api/datos).
import { Maquina, estado } from './maquina.mjs';
import { mini, pintarMinis } from './dibujos.mjs';
import { ico } from './iconos.mjs';
import { montarCodigos } from './codigos.mjs';

const E = window.GumeEngine, EJEMPLO = document.documentElement.hasAttribute('data-ejemplo');
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const USD = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = (n) => { n = Number(n) || 0; return USD.format(Math.abs(n) < 0.005 ? 0 : n); };
// Sin centavos cuando son ceros: para las cifras grandes.
const corto = (n) => money(n).replace(/\.00$/, '');
const pct = (n) => (Number.isFinite(n) ? (n * 100).toFixed(1) : '0.0') + '%';
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const hoy = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
const fecha = (iso) => { const p = iso.split('-'); return +p[2] + ' ' + MES[p[1] - 1] + ' ' + p[0]; };
const sum = (arr, k) => arr.reduce((a, x) => a + (Number(x[k]) || 0), 0);
const sign = (n) => (n < -0.004 ? 'neg' : n > 0.004 ? 'pos' : '');
const mgCls = (m) => (m < -0.0004 ? 'bad' : m < 0.15 ? 'low' : m < 0.3 ? 'mid' : 'ok');
const mgPill = (m) => `<span class="mg ${mgCls(m)}">${pct(m)}</span>`;
const menos = (n) => (n > 0.004 ? '−' + money(n) : money(0));
const entero = (v) => { const n = Number(v); return Number.isInteger(n) && n >= 1 ? n : 0; };
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

let DB = null, C = null, P = {}, configurado = true, rapido = null, maquina = null, codigos = null;
const st = { view: 'maquina', filtro: 'todos', q: '', cEdit: null, vEdit: null, cMas: false, vMas: false, gMas: false, gAnio: 'todos', gMes: 'todos', vPrecioTocado: false, pEdit: null, pDesde: null };
const VISTAS = [['maquina', 'Máquina', 'maquina'], ['compras', 'Compras', 'entra'], ['ventas', 'Ventas', 'etiqueta'], ['ganancias', 'Ganancias', 'barras'], ['resumen', 'Resumen', 'lista']];
// Los códigos viven dentro de Ventas: tienen su enlace, pero no un lugar propio en el menú.
const DENTRO = { codigos: ['ventas', 'Códigos'] };
// Los enlaces de antes siguen llevando a su lugar.
const ANTES = { inicio: 'resumen', stock: 'maquina' };

// ---------- servidor ----------
let ejemplo = null;
async function api(ruta, cuerpo) {
  if (EJEMPLO) { ejemplo = ejemplo || import('./demo.mjs').then((m) => m.servidorDeEjemplo(E)); return (await ejemplo)(ruta, cuerpo); }
  let r;
  try { r = await fetch(ruta, cuerpo ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), credentials: 'same-origin' } : { credentials: 'same-origin', cache: 'no-store' }); }
  catch (e) { throw new Error('Sin conexión. Revisá tu internet e intentá de nuevo.'); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && ruta !== '/api/auth') { configurado = true; mostrarLogin(); throw new Error(j.error || 'Tu sesión terminó.'); }
  if (!r.ok) throw new Error(j.error || 'Algo salió mal (' + r.status + ').');
  return j;
}
async function guardar(cuerpo, antesDePintar) {
  const j = await api('/api/datos', cuerpo);
  DB = j.datos;
  if (antesDePintar) antesDePintar();
  render();
  return j;
}
let toastT;
function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'toast show' + (err ? ' err' : '');
  clearTimeout(toastT); toastT = setTimeout(() => { t.className = 'toast'; }, 3600);
}
const ocupado = (btn, si) => { btn.disabled = si; btn.style.opacity = si ? '.6' : ''; };
// Pregunta antes de algo que no tiene vuelta atrás.
function seguro(titulo, texto, boton) {
  const d = $('#d-seguro');
  $('#ds-title').textContent = titulo; $('#ds-texto').textContent = texto; $('#ds-si').textContent = boton;
  d.showModal();
  return new Promise((r) => {
    const fin = (si) => () => { $('#ds-si').onclick = $('#ds-no').onclick = d.onclose = null; if (d.open) d.close(); r(si); };
    $('#ds-si').onclick = fin(true); $('#ds-no').onclick = fin(false); d.onclose = fin(false);
  });
}

// ---------- acceso ----------
function mostrarLogin() {
  codigos.olvidar();
  $('#app').hidden = true; $('#login').hidden = false;
  if (maquina) maquina.mostrar(false);
  $('#login-title').textContent = configurado ? 'Entrá a tu inventario' : 'Creá tu contraseña';
  $('#login-help').textContent = configurado ? 'Escribí tu contraseña.' : 'Es la primera vez que entrás. Elegí una contraseña de al menos 6 caracteres; solo vos la vas a usar.';
  $('#login-confirm-wrap').hidden = configurado;
  $('#login-confirm').required = !configurado;
  $('#login-pass').setAttribute('autocomplete', configurado ? 'current-password' : 'new-password');
  $('#login-btn span').textContent = configurado ? 'Entrar' : 'Crear contraseña y entrar';
  setTimeout(() => $('#login-pass').focus(), 60);
}
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#login-error'), btn = $('#login-btn'), clave = $('#login-pass').value;
  err.textContent = '';
  if (clave.length < 6) { err.textContent = 'La contraseña debe tener al menos 6 caracteres.'; return; }
  if (!configurado && clave !== $('#login-confirm').value) { err.textContent = 'Las contraseñas no coinciden.'; return; }
  ocupado(btn, true);
  try {
    await api('/api/auth', { accion: configurado ? 'entrar' : 'configurar', clave });
    $('#login-pass').value = ''; $('#login-confirm').value = ''; configurado = true;
    await cargar();
  } catch (x) { err.textContent = x.message; }
  ocupado(btn, false);
});
async function cargar() {
  const j = await api('/api/datos');
  DB = j.datos;
  $('#login').hidden = true; $('#app').hidden = false;
  resetCompra(true); resetVenta(true);
  ir(location.hash.slice(1), true);
  render();
}
async function iniciar() {
  try { const a = await api('/api/auth'); configurado = a.configurado; a.sesion ? await cargar() : mostrarLogin(); }
  catch (e) { mostrarLogin(); $('#login-error').textContent = e.message; }
}

// ---------- secciones ----------
$('#nav').innerHTML = VISTAS.map(([id, n, i]) => `<a class="nav-item" href="#${id}">${ico(i, 15)}<span>${n}</span></a>`).join('');
$$('i[data-ico]').forEach((i) => { i.innerHTML = ico(i.dataset.ico, i.dataset.lado || 16); });
function ir(v, sinScroll) {
  v = ANTES[v] || v;
  const x = DENTRO[v] ? [v, DENTRO[v][1]] : VISTAS.find(([id]) => id === v) || VISTAS[0], menu = DENTRO[v] ? DENTRO[v][0] : x[0];
  v = st.view = x[0];
  document.body.classList.toggle('en-maquina', v === 'maquina');
  document.title = 'GUME Inventario | ' + x[1];
  $$('.view').forEach((s) => s.classList.toggle('on', s.id === 'v-' + v));
  $$('.nav-item').forEach((a) => { const on = a.hash === '#' + menu; a.classList.toggle('current', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  maquina.mostrar(v === 'maquina');
  if (v === 'codigos') codigos.abrir();
  if (!sinScroll) window.scrollTo(0, 0);
  dibujarGraficos();
}
window.addEventListener('hashchange', () => { if (DB) { cerrarDialogos(); ir(location.hash.slice(1)); } });
const cerrarDialogos = () => $$('dialog[open]').forEach((d) => d.close());

// ---------- piezas ----------
const nombre = (id) => (P[id] ? P[id].nombre : 'Producto borrado');
const ventas = () => C.movimientos.filter((m) => m.tipo === 'venta'), compras = () => C.movimientos.filter((m) => m.tipo === 'compra');
const desc = (a, b) => -E.ordenar(a, b);
const minisDe = (raiz) => pintarMinis(raiz, (id) => P[id]);
const pon = (sel, html) => { const el = $(sel); el.innerHTML = html; minisDe(el); return el; };
const kpi = (ic, cls, label, val, vcls = '') => `<div class="kpi"><span class="ic ${cls}">${ico(ic, 18)}</span><div><small>${label}</small><strong class="${vcls}">${val}</strong></div></div>`;
const de = (id) => { const p = P[id], s = C.productos[id]; return { id, nombre: p.nombre, n: s.stock, min: p.stockMin || 0, comprado: s.comprado, p }; };
function categorias() { return [...new Set(DB.productos.filter((p) => p.activo && p.categoria).map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, 'es')); }
const botones = (id) => `<div class="acts"><button type="button" data-editmov="${id}" aria-label="Editar">${ico('lapiz', 16)}</button><button type="button" data-delmov="${id}" aria-label="Borrar">${ico('basura', 16)}</button></div>`;
function movRow(f, acciones) {
  const compra = f.tipo === 'compra', meta = [f.cantidad + ' × ' + money(compra ? f.costoUnit : f.precioUnit) + (compra && Number(f.gastos) ? ' + ' + money(f.gastos) + ' de gastos' : '')];
  if (!compra && f.gastosVenta) meta.push('envío y gastos ' + money(f.gastosVenta));
  if (compra ? f.proveedor : f.cliente) meta.push(compra ? f.proveedor : f.cliente);
  if (f.nota) meta.push(f.nota);
  const monto = compra ? money(f.total) + `<small>promedio ${money(f.promDespues)}</small>` : money(f.ingreso) + `<small class="${sign(f.ganancia)}">${f.ganancia >= 0 ? '+' : ''}${money(f.ganancia)}</small>`;
  return `<div class="mov">${mini(f.productoId)}<div><h4>${esc(nombre(f.productoId))}</h4><p><b class="${compra ? '' : 'es-venta'}">${compra ? 'Compra' : 'Venta'}</b> · ${fecha(f.fecha)}<br>${esc(meta.join(' · '))}</p></div><div class="amt">${monto}${acciones ? botones(f.id) : ''}</div></div>`;
}
function barra(ing, costo, gastos) {
  const base = Math.max(ing, costo + gastos) || 1, gan = Math.max(ing - costo - gastos, 0), seg = (k, v) => (v > 0 ? `<i class="${k}" style="width:${(v / base * 100).toFixed(2)}%"></i>` : '');
  return `<div class="split-bar${ing - costo - gastos < -0.004 ? ' loss' : ''}" aria-hidden="true">${seg('c', costo)}${seg('g', gastos)}${seg('p', gan)}</div>`;
}
function tarjeta(o) {
  const gan = o.ing - o.costo - o.gastos, m = o.ing ? gan / o.ing : 0;
  return `<div class="sale ${o.cls || ''}"><div class="sale-top">${o.img}<div><h4>${esc(o.titulo)}</h4><p>${esc(o.meta)}</p></div><div class="sale-mg">${mgPill(m)}<small>margen</small></div></div>${barra(o.ing, o.costo, o.gastos)}<dl class="sale-nums"><div><dt>Vendido</dt><dd>${money(o.ing)}</dd></div><div><dt>${o.costoLbl || 'Costo'}</dt><dd>${menos(o.costo)}</dd></div><div><dt>Envío y gastos</dt><dd>${menos(o.gastos)}</dd></div><div><dt>Ganancia</dt><dd class="${sign(gan)}">${money(gan)}</dd></div></dl>${o.acts || ''}</div>`;
}
const ventaCard = (f, acciones) => tarjeta({ img: mini(f.productoId), titulo: nombre(f.productoId), meta: fecha(f.fecha) + ' · ' + f.cantidad + ' × ' + money(f.precioUnit) + (f.cliente ? ' · ' + f.cliente : '') + (f.nota ? ' · ' + f.nota : ''), ing: f.ingreso, costo: f.costo, gastos: f.gastosVenta, costoLbl: 'Costo', acts: acciones ? botones(f.id) : '' });
const totalCard = (lista, titulo) => tarjeta({ cls: 'total', img: `<span class="sale-img">${ico('coin', 30)}</span>`, titulo, meta: plural(sum(lista, 'cantidad'), 'unidad', 'unidades') + ' en ' + plural(lista.length, 'venta', 'ventas'), ing: sum(lista, 'ingreso'), costo: sum(lista, 'costo'), gastos: sum(lista, 'gastosVenta') });
const verMas = (k, texto) => `<button type="button" class="btn ghost more" data-mas="${k}">${texto}</button>`;

// ---------- gráfico de barras ----------
const graficos = {};
function meses12(base) {
  const y = +base.slice(0, 4), m = +base.slice(5, 7);
  return Array.from({ length: 12 }, (_, i) => { const t = y * 12 + m - 12 + i; return Math.floor(t / 12) + '-' + String(t % 12 + 1).padStart(2, '0'); });
}
function datosMeses(keys, vs) {
  const g = {};
  vs.forEach((v) => { const k = v.fecha.slice(0, 7); g[k] = (g[k] || 0) + v.ganancia; });
  return keys.map((k) => ({ l: MES[+k.slice(5, 7) - 1], t: MESL[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4), v: g[k] || 0 }));
}
const mil = (v) => { const a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 1000 ? '$' + (a / 1000).toFixed(a >= 10000 ? 0 : 1) + 'k' : '$' + Math.round(a)); };
function grafico(sel, data) { graficos[sel] = data; dibujar(sel); }
function dibujar(sel) {
  const el = $(sel), data = graficos[sel];
  if (!el || !data || !el.clientWidth) return;
  if (!data.some((d) => Math.abs(d.v) > 0.004)) { el.innerHTML = '<p class="chart-empty">Cuando registrés ventas, acá vas a ver la ganancia de cada mes.</p>'; return; }
  const W = el.clientWidth, H = 220, pt = 24, pb = 26, v = data.map((d) => d.v).concat(0), max = Math.max(...v), rango = max - Math.min(...v) || 1, ih = H - pt - pb, y0 = Math.round(pt + ih * max / rango), bw = W / data.length, salta = bw < 27;
  let s = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Ganancia por mes: ${data.filter((d) => d.v).map((d) => d.t + ' ' + money(d.v)).join(', ')}" shape-rendering="crispEdges">`;
  data.forEach((d, i) => {
    const w = Math.round(Math.min(bw * 0.66, 48)), x = Math.round(i * bw + (bw - w) / 2), cx = x + w / 2;
    if (Math.abs(d.v) > 0.004) {
      const h = Math.max(Math.round(Math.abs(d.v) / rango * ih), 4), y = d.v >= 0 ? y0 - h : y0, [a, b, c] = d.v < 0 ? ['#ff8a76', '#ffc4b9', '#b84a5c'] : ['#4fe0a0', '#b8ffe0', '#239069'];
      s += `<g><title>${d.t}: ${money(d.v)}</title><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${a}"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="${b}"/><rect x="${x + w - 4}" y="${y + 3}" width="4" height="${Math.max(0, h - 3)}" fill="${c}"/></g>`;
      if (bw >= 24) s += `<text class="val" x="${cx}" y="${d.v >= 0 ? y - 6 : y + h + 15}" text-anchor="middle">${mil(d.v)}</text>`;
    }
    if (!salta || (data.length - 1 - i) % 2 === 0) s += `<text x="${cx}" y="${H - 7}" text-anchor="middle">${d.l}</text>`;
  });
  el.innerHTML = s + `<rect class="axis" x="0" y="${y0}" width="${W}" height="2" fill="#4a3fa0"/></svg>`;
}
const dibujarGraficos = () => Object.keys(graficos).forEach(dibujar);
let rz;
window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(dibujarGraficos, 150); });

// ---------- todo ----------
function render() {
  P = {};
  DB.productos.forEach((p) => { P[p.id] = p; });
  C = E.calcular(DB);
  renderResumen(); renderVendidoProd(); renderLista(); llenarSelects(); renderCompras(); renderVentas(); previewCompra(); previewVenta(); renderGanancias();
  $('#categorias').innerHTML = categorias().map((c) => `<option value="${esc(c)}">`).join('');
  maquina.poner(DB.productos.filter((p) => p.activo).map((p) => de(p.id)), masVendido());
  codigos.actualizar();
}
// El que más unidades ha vendido; si empatan, el que se vendió más recientemente.
function masVendido() {
  const ultima = {};
  ventas().forEach((v) => { if (v.fecha > (ultima[v.productoId] || '')) ultima[v.productoId] = v.fecha; });
  const p = DB.productos.filter((q) => q.activo && C.productos[q.id].vendido > 0).sort((a, b) => C.productos[b.id].vendido - C.productos[a.id].vendido || (ultima[b.id] > ultima[a.id] ? 1 : -1))[0];
  return p ? p.id : null;
}

// ---------- resumen ----------
function renderResumen() {
  const vs = ventas(), mes = hoy().slice(0, 7), vm = vs.filter((v) => v.fecha.slice(0, 7) === mes), stocks = Object.values(C.productos), tot = sum(vs, 'ganancia'), ing = sum(vs, 'ingreso'), gm = sum(vm, 'ganancia');
  const d = new Intl.DateTimeFormat('es-SV', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
  $('#hoy-txt').textContent = d.charAt(0).toUpperCase() + d.slice(1);
  $('#h-ganancia').textContent = corto(tot); $('#h-ganancia').classList.toggle('neg', tot < -0.004);
  $('#h-sub').textContent = vs.length ? plural(sum(vs, 'cantidad'), 'unidad vendida', 'unidades vendidas') + ' en ' + plural(vs.length, 'venta', 'ventas') + ' · margen ' + pct(ing ? tot / ing : 0) : 'Todavía no registrás ventas';
  $('#h-mes').textContent = corto(gm); $('#h-valor').textContent = corto(sum(stocks, 'valor'));
  $('#kpis-inicio').innerHTML = kpi('cajas', '', 'Unidades en la máquina', sum(stocks, 'stock')) + kpi('etiqueta', 'v', 'Vendido este mes', corto(sum(vm, 'ingreso'))) + kpi('barras', 'g', 'Vendido en total', corto(ing)) + kpi('entra', 'o', 'Invertido en compras', corto(sum(compras(), 'total')));
  grafico('#chart-inicio', datosMeses(meses12(mes), vs));
  const faltan = DB.productos.filter((p) => p.activo && ['poco', 'cero'].includes(estado(de(p.id)))).sort((a, b) => C.productos[a.id].stock - C.productos[b.id].stock);
  pon('#alertas', faltan.length
    ? faltan.slice(0, 6).map((p) => { const s = C.productos[p.id]; return `<div class="mov">${mini(p.id)}<div><h4>${esc(p.nombre)}</h4><p>${s.stock <= 0 ? 'Agotado' : 'Queda' + (s.stock === 1 ? ' 1' : 'n ' + s.stock)} · has vendido ${s.vendido}</p></div><div class="amt"><button type="button" class="btn ghost" data-comprar="${p.id}">Comprar</button></div></div>`; }).join('')
    : `<p class="empty">${DB.movimientos.length ? 'Ningún producto llegó a su mínimo.' : 'Registrá tu primera compra para empezar a llenar la máquina.'}</p>`);
  const rec = C.movimientos.slice().sort(desc).slice(0, 6);
  pon('#recientes', rec.length ? rec.map((f) => movRow(f)).join('') : '<p class="empty">Acá van a aparecer tus compras y ventas.</p>');
}
function renderVendidoProd() {
  const vs = ventas(), g = {};
  vs.forEach((v) => { const a = g[v.productoId] || (g[v.productoId] = { u: 0, n: 0, i: 0, c: 0, x: 0 }); a.u += v.cantidad; a.n++; a.i += v.ingreso; a.c += v.costo; a.x += v.gastosVenta; });
  const ids = Object.keys(g).sort((a, b) => g[b].i - g[a].i);
  pon('#vendido-prod', ids.length
    ? totalCard(vs, 'Total vendido') + ids.slice(0, 6).map((id) => { const a = g[id]; return tarjeta({ img: mini(id), titulo: nombre(id), meta: plural(a.u, 'vendida', 'vendidas') + ' · a ' + money(a.i / a.u) + ' cada una en promedio', ing: a.i, costo: a.c, gastos: a.x }); }).join('') + (ids.length > 6 ? `<p class="empty">Hay ${plural(ids.length - 6, 'producto más', 'productos más')} en Ganancias.</p>` : '')
    : '<p class="empty">Cuando registrés ventas, acá vas a ver cuánto vendiste de cada producto y con qué margen.</p>');
}
function renderLista() {
  const chips = [['todos', 'Todos'], ['con', 'Con stock'], ['agotados', 'Sin stock'], ...categorias().map((c) => ['cat:' + c, c])];
  if (DB.productos.some((p) => !p.activo)) chips.push(['archivados', 'Archivados']);
  if (!chips.some(([k]) => k === st.filtro)) st.filtro = 'todos';
  $('#stock-chips').innerHTML = chips.map(([k, t]) => `<button type="button" class="chip${st.filtro === k ? ' on' : ''}" data-filtro="${esc(k)}" aria-pressed="${st.filtro === k}">${esc(t)}</button>`).join('');
  const q = norm(st.q), lista = DB.productos.filter((p) => {
    const s = C.productos[p.id];
    if ((st.filtro === 'archivados') === p.activo) return false;
    if ((st.filtro === 'con' && s.stock <= 0) || (st.filtro === 'agotados' && s.stock > 0) || (st.filtro.startsWith('cat:') && p.categoria !== st.filtro.slice(4))) return false;
    return !q || norm(p.nombre + ' ' + p.marca + ' ' + p.categoria).includes(q);
  });
  pon('#products', lista.map((p) => { const s = C.productos[p.id]; return `<button type="button" class="pc${p.activo ? '' : ' off'}" data-prod="${p.id}" aria-label="${esc(p.nombre)}, ${plural(s.stock, 'unidad', 'unidades')}">${mini(p.id)}<span><b>${esc(p.nombre)}</b><small>${s.comprado ? 'Costo ' + money(s.costoProm) + ' · valor ' + money(s.valor) : 'Sin compras todavía'}</small></span><span class="num ${estado(de(p.id))}">${s.stock}</span></button>`; }).join(''));
  $('#products').hidden = !lista.length;
  $('#stock-empty').hidden = lista.length > 0;
}

// ---------- la ficha de la máquina ----------
function llenar(id, donde) {
  if (rapido && rapido.id !== id) rapido = null;
  if (!P[id]) return;
  donde.closest('.ficha').classList.toggle('con-form', !!rapido);
  if (rapido) return formulario(donde);
  const p = P[id], q = de(id), s = C.productos[id], e = estado(q), esperado = p.precioRef > 0 && s.comprado ? (p.precioRef - s.costoProm) / p.precioRef : null;
  const dice = { bien: q.n === 1 ? 'disponible' : 'disponibles', poco: (q.n === 1 ? 'disponible' : 'disponibles') + ',<br>por agotarse', cero: 'Agotado', nuevo: 'Sin compras<br>todavía' }[e];
  donde.innerHTML = `<div class="repisa"><p class="quedan ${e}"><b>${q.n}</b><span>${dice}</span></p>${p.precioRef ? `<span class="precio">${corto(p.precioRef)}</span>` : ''}</div>
<div class="detalle"><div><p class="de">${esc([p.marca, p.categoria].filter(Boolean).join(' · '))}${id === maquina.caliente ? `<span class="mas-vendido">${ico('fuego', 14)}El más vendido</span>` : ''}</p><h2>${esc(p.nombre)}</h2></div>
<dl class="datos"><div><dt>Costo promedio</dt><dd>${s.comprado ? money(s.costoProm) : '—'}</dd></div><div><dt>Valor en stock</dt><dd>${money(s.valor)}</dd></div><div><dt>Margen esperado</dt><dd class="${esperado === null ? '' : sign(esperado)}">${esperado === null ? '—' : pct(esperado)}</dd></div><div><dt>Vendidas</dt><dd>${s.vendido}</dd></div><div><dt>Vendido</dt><dd>${money(s.ingreso)}</dd></div><div><dt>Ganancia</dt><dd class="${sign(s.ganancia)}">${money(s.ganancia)}</dd></div></dl>
<div class="otras">${s.kardex.length ? `<button type="button" data-movs="${id}">${ico('lista', 14)}Ver movimientos</button>` : ''}<button type="button" data-editprod="${id}">${ico('lapiz', 14)}Editar producto</button></div></div>
<div class="pie"><button type="button" class="accion" data-rapido="venta"${q.n > 0 ? '' : ' disabled'}>${ico('etiqueta', 18)}Vender</button><button type="button" class="accion entra" data-rapido="compra">${ico('entra', 18)}Comprar</button></div>`;
}
// Vender o comprar sin salir de la máquina: lo justo a la vista y el resto en "Más datos".
const caja = (n, valor, extra = '') => `<span class="caja"><i>$</i><input name="${n}" type="number" inputmode="decimal" min="0" step="0.01" placeholder="0.00" value="${valor}" ${extra}></span>`;
const texto = (n, valor, extra = '') => `<span class="caja ancha"><input name="${n}" value="${esc(valor)}" ${extra}></span>`;
function abrirRapido(tipo) {
  const id = maquina.sel, s = C.productos[id], ultima = s.kardex.filter((f) => f.tipo === 'compra').pop();
  rapido = { tipo, id, cantidad: 1, fecha: hoy(), ...(tipo === 'venta' ? { precioUnit: P[id].precioRef || '', envio: '', otros: '', cliente: '', nota: '' } : { costoUnit: ultima ? ultima.costoUnit : '', gastos: '', proveedor: ultima ? ultima.proveedor || '' : '', nota: '' }) };
  maquina.pintarFicha();
  $('.contenido .detalle').scrollTop = 0;
  $('.contenido [data-paso="1"]').focus({ preventScroll: true });
}
function formulario(donde) {
  const r = rapido, p = P[r.id], venta = r.tipo === 'venta', q = de(r.id);
  donde.innerHTML = `<div class="repisa cabecera"><p class="quedan ${estado(q)}">${mini(r.id)}<span>${venta ? 'Vender' : 'Comprar'}<br><strong>${esc(p.nombre)}</strong></span></p></div>
<form class="detalle rapido" id="f-rapido" novalidate>
<div class="renglon"><span>Cantidad<small>${venta ? 'Hay ' + plural(q.n, 'disponible', 'disponibles') : 'Ahora hay ' + q.n}</small></span><div class="cuantos"><button type="button" class="paso" data-paso="-1" aria-label="Una menos">${ico('menos', 14)}</button><input name="cantidad" type="number" inputmode="numeric" min="1" step="1" value="${r.cantidad}" aria-label="Cantidad"><button type="button" class="paso" data-paso="1" aria-label="Una más">${ico('mas', 14)}</button></div></div>
${venta ? `<label><span>Precio por unidad</span>${caja('precioUnit', r.precioUnit)}</label><label><span>Envío<small>Lo que pagaste por entregar</small></span>${caja('envio', r.envio)}</label>` : `<label><span>Costo por unidad</span>${caja('costoUnit', r.costoUnit)}</label><label><span>Gastos de la compra<small>Courier, envío o impuestos</small></span>${caja('gastos', r.gastos)}</label>`}
<details><summary>Más datos</summary><div><label><span>Fecha</span><span class="caja ancha"><input name="fecha" type="date" value="${r.fecha}" max="${hoy()}"></span></label>${venta ? `<label><span>Otros gastos<small>Comisión, empaque</small></span>${caja('otros', r.otros)}</label><label><span>Cliente</span>${texto('cliente', r.cliente, 'maxlength="60"')}</label>` : `<label><span>Proveedor</span>${texto('proveedor', r.proveedor, 'maxlength="60"')}</label>`}<label><span>Nota</span>${texto('nota', r.nota, 'maxlength="200"')}</label></div></details>
<div class="cuentas" id="r-cuentas" aria-live="polite"></div><p class="form-error" id="r-error" role="alert"></p></form>
<div class="pie"><button type="button" class="accion atras" data-rapido="" aria-label="Volver a la ficha">${ico('izq', 18)}</button><button type="submit" form="f-rapido" class="accion${venta ? '' : ' entra'}">${ico(venta ? 'etiqueta' : 'entra', 18)}Guardar ${venta ? 'venta' : 'compra'}</button></div>`;
  minisDe(donde);
  cuentas();
}
function leerRapido() {
  const f = $('#f-rapido');
  $$('input', f).forEach((i) => { rapido[i.name] = i.value; });
  const { tipo, id, ...datos } = rapido;
  return { tipo, productoId: id, ...datos };
}
// Lo que va a quedar, calculado con los mismos números que se guardan.
function cuentas() {
  const el = $('#r-cuentas');
  if (!el || !rapido) return null;
  const m = leerRapido(), venta = m.tipo === 'venta', f = entero(m.cantidad) && m.fecha ? simular(m) : null;
  if (!f || (venta ? m.precioUnit : m.costoUnit) === '') { el.innerHTML = `<span>${venta ? 'Escribí la cantidad y el precio.' : 'Escribí la cantidad y el costo.'}</span>`; return null; }
  el.innerHTML = venta
    ? f.cantidad > f.stockAntes ? `<span>${f.stockAntes ? 'Solo hay ' + f.stockAntes : 'No había'} en esa fecha</span><b class="neg">${f.stockAntes}</b>` : `<span>Ganancia<small>Margen ${pct(f.margen)} · quedan ${f.stockDespues}</small></span><b class="${sign(f.ganancia)}">${money(f.ganancia)}</b>`
    : `<span>Nuevo costo promedio<small>Total ${money(f.total)} · quedan ${f.stockDespues}</small></span><b class="aqua">${money(f.promDespues)}</b>`;
  return f;
}
async function guardarRapido(btn) {
  const m = leerRapido(), venta = m.tipo === 'venta', err = $('#r-error'), f = cuentas(), cuantas = entero(m.cantidad), id = m.productoId, antes = C.productos[id].stock;
  err.textContent = '';
  if (!cuantas) { err.textContent = 'La cantidad debe ser un número entero mayor que cero.'; return; }
  if (!m.fecha) { err.textContent = 'Elegí la fecha.'; return; }
  const precio = venta ? m.precioUnit : m.costoUnit;
  if (precio === '' || Number(precio) < 0) { err.textContent = venta ? 'Escribí el precio por unidad.' : 'Escribí el costo por unidad.'; return; }
  if ([m.envio, m.otros, m.gastos].some((v) => v && Number(v) < 0)) { err.textContent = 'Los gastos no pueden ser negativos.'; return; }
  if (venta && f.cantidad > f.stockAntes) { err.textContent = 'No alcanza el stock para esta venta.'; return; }
  ocupado(btn, true);
  try {
    // La máquina espera con lo de antes para que se vea salir o entrar cada unidad.
    const j = await guardar({ accion: 'guardarMovimiento', movimiento: m }, () => { maquina.ocupada = true; rapido = null; });
    const hecho = C.movimientos.find((x) => x.id === j.id) || f, s = C.productos[id];
    if (venta) {
      await maquina.vender(id, cuantas, antes, { rotulo: cuantas === 1 ? 'VENDIDO' : cuantas + ' VENDIDOS', cifra: (hecho.ganancia >= 0 ? '+' : '') + corto(Math.round(hecho.ganancia)), lcd: corto(Math.round(hecho.ingreso)) });
      toast('Venta guardada · ganancia ' + money(hecho.ganancia));
    } else {
      await maquina.entrar(id, cuantas, antes, { rotulo: cuantas === 1 ? 'ENTRÓ' : 'ENTRARON', cifra: '+' + cuantas, lcd: s.stock + 'U' });
      toast('Compra guardada · costo promedio ' + money(s.costoProm));
    }
  } catch (x) { if ($('#r-error')) $('#r-error').textContent = x.message; else toast(x.message, true); }
  if (maquina.ocupada) maquina.termina();
  if (btn.isConnected) ocupado(btn, false);
}
function abrirMovimientos(id) {
  const s = C.productos[id];
  pon('#d-movimientos-body', `<div class="sheet-head"><h2 id="dm-title">Movimientos</h2><button type="button" class="boton" data-close aria-label="Cerrar">${ico('x')}</button></div><p class="suave">${esc(nombre(id))}</p><div class="list">${s.kardex.slice().reverse().map((f) => movRow(f, true)).join('')}</div>`);
  if (!$('#d-movimientos').open) $('#d-movimientos').showModal();
}

// ---------- listas para elegir producto ----------
function llenarSelects() {
  const act = DB.productos.filter((p) => p.activo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  [['#c-producto', true], ['#v-producto', false]].forEach(([s, crea]) => {
    const sel = $(s), cur = sel.value, lista = act.slice();
    if (cur && P[cur] && !P[cur].activo) lista.push(P[cur]);
    sel.innerHTML = '<option value="">Elegí un producto…</option>' + lista.map((p) => { const n = C.productos[p.id].stock; return `<option value="${p.id}">${esc(p.nombre)} · ${n > 0 ? n + ' disp.' : 'sin stock'}</option>`; }).join('') + (crea ? '<option value="__nuevo">＋ Crear producto nuevo…</option>' : '');
    sel.value = cur && P[cur] ? cur : '';
  });
}
// ---------- vista previa exacta, también para fechas pasadas ----------
function simular(m) {
  const orig = m.id ? DB.movimientos.find((x) => x.id === m.id) : null, temp = { ...m, id: '__sim', creado: orig ? orig.creado : Date.now() };
  return E.calcular({ productos: DB.productos, movimientos: DB.movimientos.filter((x) => x.id !== m.id).concat([temp]) }).productos[m.productoId].kardex.find((f) => f.id === '__sim');
}
const pvProd = (p) => { const s = C.productos[p.id]; return `<div class="pv-prod">${mini(p.id)}<div><strong>${esc(p.nombre)}</strong><small>Hoy hay ${s.stock} · costo promedio ${s.comprado ? money(s.costoProm) : '—'}</small></div></div>`; };
const line = (a, b, cls = '') => `<div class="pv-line"><span>${a}</span><b class="${cls}">${b}</b></div>`;
const stockTxt = (f) => f.stockAntes + `<span class="pv-arrow">${ico('flecha', 12)}</span>` + (f.stockDespues < 0 ? 'faltan ' + -f.stockDespues : f.stockDespues);

// ---------- compras ----------
const leerCompra = () => ({ id: st.cEdit || undefined, tipo: 'compra', productoId: $('#c-producto').value, fecha: $('#c-fecha').value, cantidad: $('#c-cantidad').value, costoUnit: $('#c-costo').value, gastos: $('#c-gastos').value, proveedor: $('#c-proveedor').value, nota: $('#c-nota').value });
function previewCompra() {
  if (!DB) return;
  const m = leerCompra(), p = P[m.productoId];
  if (!p) { pon('#c-preview', '<h3>Vista previa</h3><p class="pv-empty">Elegí el producto y escribí cuántas unidades compraste y a cuánto. Acá vas a ver cómo queda tu costo promedio.</p><div class="pv-big"><small>Ejemplo</small><em>Tenías 1 a $10 y comprás 1 a $20. Tu costo promedio queda en</em><strong>$15.00</strong></div>'); return; }
  const f = entero(m.cantidad) && m.fecha ? simular(m) : null, h = '<h3>Vista previa</h3>' + pvProd(p);
  pon('#c-preview', f ? h + line('Total de la compra', money(f.total)) + line('Costo real por unidad', money(f.costoReal)) + line('Stock al ' + fecha(f.fecha), stockTxt(f)) + `<div class="pv-big"><small>Nuevo costo promedio</small><strong>${money(f.promDespues)}</strong><em>${f.stockAntes > 0 ? 'Antes ' + money(f.promAntes) + ', con ' + plural(f.stockAntes, 'unidad', 'unidades') : 'No había unidades, así que queda al costo de esta compra'}</em></div>` : h + '<p class="pv-empty">Escribí la cantidad y el costo por unidad.</p>');
}
function resetCompra(silencio) {
  st.cEdit = null;
  $('#f-compra').reset(); $('#c-fecha').value = hoy(); $('#c-edit').hidden = true; $('#c-guardar span').textContent = 'Guardar compra'; $('#c-error').textContent = '';
  if (!silencio) previewCompra();
}
$('#f-compra').addEventListener('input', previewCompra);
$('#c-producto').addEventListener('change', function () { if (this.value === '__nuevo') { this.value = ''; previewCompra(); abrirFormProducto(null, 'compra'); } });
$('#c-cancel').addEventListener('click', () => resetCompra());
$('#f-compra').addEventListener('submit', async (e) => {
  e.preventDefault();
  const m = leerCompra(), err = $('#c-error'), btn = $('#c-guardar'), editando = !!st.cEdit;
  err.textContent = '';
  if (!P[m.productoId]) { err.textContent = 'Elegí un producto.'; return; }
  if (!m.fecha) { err.textContent = 'Elegí la fecha.'; return; }
  if (!entero(m.cantidad)) { err.textContent = 'La cantidad debe ser un número entero mayor que cero.'; return; }
  if (m.costoUnit === '' || Number(m.costoUnit) < 0) { err.textContent = 'Escribí el costo por unidad.'; return; }
  if (m.gastos !== '' && Number(m.gastos) < 0) { err.textContent = 'Los gastos no pueden ser negativos.'; return; }
  ocupado(btn, true);
  try {
    await guardar({ accion: 'guardarMovimiento', movimiento: m });
    const s = C.productos[m.productoId];
    toast((editando ? 'Compra actualizada' : 'Compra guardada') + ' · ' + nombre(m.productoId) + ': ' + s.stock + ' a ' + money(s.costoProm) + ' promedio');
    resetCompra();
  } catch (x) { err.textContent = x.message; }
  ocupado(btn, false);
});
function renderCompras() {
  const q = norm($('#c-q').value), lista = compras().filter((f) => !q || norm(nombre(f.productoId) + ' ' + f.proveedor + ' ' + f.nota + ' ' + f.fecha).includes(q)).sort(desc), vis = st.cMas ? lista : lista.slice(0, 20);
  pon('#lista-compras', lista.length ? vis.map((f) => movRow(f, true)).join('') + (lista.length > vis.length ? verMas('cMas', 'Ver las ' + lista.length + ' compras') : '') : `<p class="empty">${q ? 'No hay compras con esa búsqueda.' : 'Todavía no registrás compras.'}</p>`);
}
$('#c-q').addEventListener('input', renderCompras);

// ---------- ventas ----------
const leerVenta = () => ({ id: st.vEdit || undefined, tipo: 'venta', productoId: $('#v-producto').value, fecha: $('#v-fecha').value, cantidad: $('#v-cantidad').value, precioUnit: $('#v-precio').value, envio: $('#v-envio').value, otros: $('#v-otros').value, cliente: $('#v-cliente').value, nota: $('#v-nota').value });
let ventaValida = false;
function previewVenta() {
  if (!DB) return;
  const m = leerVenta(), p = P[m.productoId], alerta = (t) => `<div class="pv-warn">${ico('alerta', 16)}<span>${t}</span></div>`;
  ventaValida = false;
  if (!p) { pon('#v-preview', '<h3>Vista previa</h3><p class="pv-empty">Elegí el producto, la cantidad y el precio al que lo vendiste. Acá vas a ver tu ganancia antes de guardar.</p><div class="pv-big"><small>Cómo se calcula</small><em>Precio de venta, menos el costo promedio, el envío y los otros gastos</em></div>'); return; }
  const f = entero(m.cantidad) && m.fecha ? simular(m) : null;
  let h = '<h3>Vista previa</h3>' + pvProd(p);
  if (!C.productos[p.id].comprado) { pon('#v-preview', h + alerta('Este producto no tiene compras registradas. Registrá primero la compra para saber cuánto te costó.')); return; }
  if (!f) { pon('#v-preview', h + '<p class="pv-empty">Escribí la cantidad y el precio de venta.</p>'); return; }
  h += line(`Venta (${f.cantidad} × ${money(m.precioUnit)})`, money(f.ingreso)) + line(`Costo (${f.cantidad} × ${money(f.costoUnitVenta)})`, menos(f.costo)) + line('Envío y otros gastos', menos(f.gastosVenta)) + line('Stock al ' + fecha(f.fecha), stockTxt(f));
  h += `<div class="pv-big"><small>Ganancia de esta venta</small><strong class="${sign(f.ganancia)}">${money(f.ganancia)}</strong><em>Margen ${pct(f.margen)}</em></div>`;
  if (f.cantidad > f.stockAntes) h += alerta(f.stockAntes ? `Al ${fecha(f.fecha)} solo tenías ${f.stockAntes} de este producto.` : `Al ${fecha(f.fecha)} no tenías unidades de este producto.`); else ventaValida = true;
  pon('#v-preview', h);
}
function resetVenta(silencio) {
  st.vEdit = null; st.vPrecioTocado = false;
  $('#f-venta').reset(); $('#v-fecha').value = hoy(); $('#v-edit').hidden = true; $('#v-guardar span').textContent = 'Guardar venta'; $('#v-error').textContent = '';
  if (!silencio) previewVenta();
}
function precioSugerido() { const p = P[$('#v-producto').value]; if (p && !st.vPrecioTocado) $('#v-precio').value = p.precioRef || ''; }
$('#v-precio').addEventListener('input', function () { st.vPrecioTocado = this.value !== ''; });
$('#v-producto').addEventListener('change', () => { precioSugerido(); previewVenta(); });
$('#f-venta').addEventListener('input', previewVenta);
$('#v-cancel').addEventListener('click', () => resetVenta());
$('#f-venta').addEventListener('submit', async (e) => {
  e.preventDefault();
  const m = leerVenta(), err = $('#v-error'), btn = $('#v-guardar'), editando = !!st.vEdit;
  err.textContent = '';
  if (!P[m.productoId]) { err.textContent = 'Elegí un producto.'; return; }
  if (!m.fecha) { err.textContent = 'Elegí la fecha.'; return; }
  if (!entero(m.cantidad)) { err.textContent = 'La cantidad debe ser un número entero mayor que cero.'; return; }
  if (m.precioUnit === '' || Number(m.precioUnit) < 0) { err.textContent = 'Escribí el precio de venta por unidad.'; return; }
  if (Number(m.envio) < 0 || Number(m.otros) < 0) { err.textContent = 'El envío y los otros gastos no pueden ser negativos.'; return; }
  previewVenta();
  if (!ventaValida) { err.textContent = 'No alcanza el stock para esta venta.'; return; }
  ocupado(btn, true);
  try {
    const j = await guardar({ accion: 'guardarMovimiento', movimiento: m }), f = C.movimientos.find((x) => x.id === j.id);
    toast((editando ? 'Venta actualizada' : 'Venta guardada') + (f ? ' · ganancia ' + money(f.ganancia) : ''));
    resetVenta();
  } catch (x) { err.textContent = x.message; }
  ocupado(btn, false);
});
function renderVentas() {
  const q = norm($('#v-q').value), lista = ventas().filter((f) => !q || norm(nombre(f.productoId) + ' ' + f.cliente + ' ' + f.nota + ' ' + f.fecha).includes(q)).sort(desc), vis = st.vMas ? lista : lista.slice(0, 20);
  pon('#lista-ventas', lista.length ? vis.map((f) => ventaCard(f, true)).join('') + (lista.length > vis.length ? verMas('vMas', 'Ver las ' + lista.length + ' ventas') : '') : `<p class="empty">${q ? 'No hay ventas con esa búsqueda.' : 'Todavía no registrás ventas.'}</p>`);
}
$('#v-q').addEventListener('input', renderVentas);

// ---------- editar y borrar movimientos ----------
function editarMov(id) {
  const m = DB.movimientos.find((x) => x.id === id), pone = (o) => Object.entries(o).forEach(([k, v]) => { $(k).value = v; });
  if (!m) return;
  cerrarDialogos(); maquina.cerrar();
  if (m.tipo === 'compra') {
    resetCompra(true); st.cEdit = id; $('#c-producto').value = m.productoId; llenarSelects();
    if (!$('#c-producto').value && P[m.productoId]) { $('#c-producto').insertAdjacentHTML('beforeend', `<option value="${m.productoId}">${esc(nombre(m.productoId))}</option>`); }
    pone({ '#c-producto': m.productoId, '#c-fecha': m.fecha, '#c-cantidad': m.cantidad, '#c-costo': m.costoUnit, '#c-gastos': m.gastos || '', '#c-proveedor': m.proveedor || '', '#c-nota': m.nota || '' });
    $('#c-edit').hidden = false; $('#c-guardar span').textContent = 'Guardar cambios';
    previewCompra(); ir('compras');
  } else {
    resetVenta(true); st.vEdit = id; st.vPrecioTocado = true; llenarSelects();
    if (P[m.productoId] && !P[m.productoId].activo) $('#v-producto').insertAdjacentHTML('beforeend', `<option value="${m.productoId}">${esc(nombre(m.productoId))}</option>`);
    pone({ '#v-producto': m.productoId, '#v-fecha': m.fecha, '#v-cantidad': m.cantidad, '#v-precio': m.precioUnit, '#v-envio': m.envio || '', '#v-otros': m.otros || '', '#v-cliente': m.cliente || '', '#v-nota': m.nota || '' });
    $('#v-edit').hidden = false; $('#v-guardar span').textContent = 'Guardar cambios';
    previewVenta(); ir('ventas');
  }
}
async function borrarMov(id) {
  const m = DB.movimientos.find((x) => x.id === id);
  if (!m) return;
  const tipo = m.tipo === 'compra' ? 'compra' : 'venta', enLista = $('#d-movimientos').open;
  if (!await seguro('¿Borrar esta ' + tipo + '?', m.cantidad + ' × ' + nombre(m.productoId) + ', del ' + fecha(m.fecha) + '.\nEl stock, el costo promedio y las ganancias se recalculan.', 'Borrar ' + tipo)) return;
  try {
    await guardar({ accion: 'borrarMovimiento', id });
    if (st.cEdit === id) resetCompra();
    if (st.vEdit === id) resetVenta();
    if (enLista) C.productos[m.productoId].kardex.length ? abrirMovimientos(m.productoId) : $('#d-movimientos').close();
    toast(tipo === 'compra' ? 'Compra borrada' : 'Venta borrada');
  } catch (x) { toast(x.message, true); }
}

// ---------- ganancias ----------
function renderGanancias() {
  const vs = ventas(), actual = hoy().slice(0, 4), anios = [...new Set([actual, ...vs.map((v) => v.fecha.slice(0, 4))])].sort().reverse();
  if (st.gAnio !== 'todos' && !anios.includes(st.gAnio)) st.gAnio = 'todos';
  if (st.gAnio === 'todos') st.gMes = 'todos';
  $('#g-anio').innerHTML = '<option value="todos">Todo el historial</option>' + anios.map((a) => `<option value="${a}">${a}</option>`).join('');
  $('#g-anio').value = st.gAnio;
  $('#g-mes').innerHTML = '<option value="todos">Todos los meses</option>' + MESL.map((m, i) => `<option value="${String(i + 1).padStart(2, '0')}">${m}</option>`).join('');
  $('#g-mes').value = st.gMes; $('#g-mes').disabled = st.gAnio === 'todos';
  const delAnio = (v) => st.gAnio === 'todos' || v.fecha.slice(0, 4) === st.gAnio, sel = vs.filter((v) => delAnio(v) && (st.gMes === 'todos' || v.fecha.slice(5, 7) === st.gMes));
  const ing = sum(sel, 'ingreso'), cos = sum(sel, 'costo'), gas = sum(sel, 'gastosVenta'), gan = sum(sel, 'ganancia'), mg = ing ? gan / ing : 0;
  $('#kpis-g').innerHTML = kpi('etiqueta', '', 'Vendido', money(ing)) + kpi('cajas', 'v', 'Costo de lo vendido', money(cos)) + kpi('camion', 'o', 'Envíos y otros gastos', money(gas)) + kpi('coin', 'g', 'Ganancia', money(gan), sign(gan)) + kpi('mitad', 'g', 'Margen', sel.length ? pct(mg) : '—', sel.length ? 'mgt ' + mgCls(mg) : '');
  const periodo = st.gAnio === 'todos' ? 'todo el historial' : st.gMes === 'todos' ? st.gAnio : MESL[+st.gMes - 1] + ' ' + st.gAnio;
  $('#g-ventas-title').textContent = 'Venta por venta, ' + periodo;
  const lv = sel.slice().sort(desc), vis = st.gMas ? lv : lv.slice(0, 10);
  pon('#g-ventas', lv.length ? totalCard(lv, 'Total del período') + vis.map((f) => ventaCard(f)).join('') + (lv.length > vis.length ? verMas('gMas', 'Ver las ' + lv.length + ' ventas') : '') : '<p class="empty">No hay ventas en este período.</p>');
  const keys = st.gAnio === 'todos' ? meses12(hoy().slice(0, 7)) : MESL.map((m, i) => st.gAnio + '-' + String(i + 1).padStart(2, '0'));
  $('#g-chart-title').textContent = st.gAnio === 'todos' ? 'Ganancia de los últimos 12 meses' : 'Ganancia por mes, ' + st.gAnio;
  grafico('#chart-g', datosMeses(keys, vs.filter(delAnio)));
  const junta = (llave) => { const g = {}; sel.forEach((v) => { const k = llave(v), a = g[k] || (g[k] = { u: 0, i: 0, c: 0, g: 0, gan: 0 }); a.u += v.cantidad; a.i += v.ingreso; a.c += v.costo; a.g += v.gastosVenta; a.gan += v.ganancia; }); return g; };
  const vacio = '<p class="empty">No hay ventas en este período.</p>', porMes = junta((v) => v.fecha.slice(0, 7)), porProd = junta((v) => v.productoId);
  $('#t-meses').innerHTML = sel.length ? '<table><thead><tr><th>Mes</th><th>Unid.</th><th>Vendido</th><th>Costo</th><th>Gastos</th><th>Ganancia</th><th>Margen</th></tr></thead><tbody>' + Object.keys(porMes).sort().reverse().map((k) => { const g = porMes[k]; return `<tr><td>${MESL[+k.slice(5, 7) - 1]} ${k.slice(0, 4)}</td><td>${g.u}</td><td>${money(g.i)}</td><td>${money(g.c)}</td><td>${money(g.g)}</td><td class="${sign(g.gan)}">${money(g.gan)}</td><td>${pct(g.i ? g.gan / g.i : 0)}</td></tr>`; }).join('') + `</tbody><tfoot><tr><td>Total</td><td>${sum(sel, 'cantidad')}</td><td>${money(ing)}</td><td>${money(cos)}</td><td>${money(gas)}</td><td class="${sign(gan)}">${money(gan)}</td><td>${pct(mg)}</td></tr></tfoot></table>` : vacio;
  $('#t-productos').innerHTML = sel.length ? '<table><thead><tr><th>Producto</th><th>Unid.</th><th>Vendido</th><th>Ganancia</th><th>Margen</th></tr></thead><tbody>' + Object.keys(porProd).sort((a, b) => porProd[b].gan - porProd[a].gan).map((id) => { const g = porProd[id]; return `<tr><td class="name">${esc(nombre(id))}</td><td>${g.u}</td><td>${money(g.i)}</td><td class="${sign(g.gan)}">${money(g.gan)}</td><td>${pct(g.i ? g.gan / g.i : 0)}</td></tr>`; }).join('') + '</tbody></table>' : vacio;
}
$('#g-anio').addEventListener('change', function () { st.gAnio = this.value; st.gMas = false; if (st.gAnio === 'todos') st.gMes = 'todos'; renderGanancias(); });
$('#g-mes').addEventListener('change', function () { st.gMes = this.value; st.gMas = false; renderGanancias(); });

// ---------- descargas para Excel ----------
// Una muestra no puede guardar archivos en el teléfono; la app de verdad sí.
function descargar(blob, archivo) {
  if (EJEMPLO) { toast('En tu app se descarga; en esta muestra no.'); return false; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = archivo;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('Archivo descargado');
}
function csv(archivo, filas) {
  const t = filas.map((r) => r.map((c) => { const s = String(c ?? ''); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(',')).join('\r\n');
  descargar(new Blob(['\ufeff' + t], { type: 'text/csv;charset=utf-8' }), archivo);
}
const n2 = (n) => (Number(n) || 0).toFixed(2);
function exportar(tipo) {
  const stamp = hoy();
  if (tipo === 'ventas') {
    const periodo = st.gAnio === 'todos' ? 'todo' : st.gAnio + (st.gMes === 'todos' ? '' : '-' + st.gMes);
    const vs = ventas().filter((v) => (st.gAnio === 'todos' || v.fecha.slice(0, 4) === st.gAnio) && (st.gMes === 'todos' || v.fecha.slice(5, 7) === st.gMes)).sort(E.ordenar);
    csv('gume-ventas-' + periodo + '.csv', [['Fecha', 'Producto', 'Cantidad', 'Precio unitario', 'Venta', 'Costo promedio unitario', 'Costo de lo vendido', 'Envío', 'Otros gastos', 'Ganancia', 'Margen %', 'Cliente', 'Nota'], ...vs.map((v) => [v.fecha, nombre(v.productoId), v.cantidad, n2(v.precioUnit), n2(v.ingreso), n2(v.costoUnitVenta), n2(v.costo), n2(v.envio), n2(v.otros), n2(v.ganancia), (v.margen * 100).toFixed(1), v.cliente || '', v.nota || ''])]);
  } else if (tipo === 'compras') {
    csv('gume-compras-' + stamp + '.csv', [['Fecha', 'Producto', 'Cantidad', 'Costo unitario', 'Gastos de la compra', 'Total', 'Costo real unitario', 'Costo promedio después', 'Stock después', 'Proveedor', 'Nota'], ...compras().sort(E.ordenar).map((c) => [c.fecha, nombre(c.productoId), c.cantidad, n2(c.costoUnit), n2(c.gastos), n2(c.total), n2(c.costoReal), n2(c.promDespues), c.stockDespues, c.proveedor || '', c.nota || ''])]);
  } else {
    csv('gume-stock-' + stamp + '.csv', [['Producto', 'Marca', 'Categoría', 'Disponible', 'Costo promedio', 'Valor a costo', 'Precio de venta', 'Valor a precio de venta', 'Unidades compradas', 'Unidades vendidas', 'Ganancia acumulada', 'Activo'], ...DB.productos.map((p) => { const s = C.productos[p.id]; return [p.nombre, p.marca, p.categoria, s.stock, n2(s.costoProm), n2(s.valor), n2(p.precioRef), n2(s.stock * (p.precioRef || 0)), s.comprado, s.vendido, n2(s.ganancia), p.activo ? 'Sí' : 'No']; })]);
  }
}

// ---------- productos ----------
function abrirFormProducto(id, desde) {
  const p = id ? P[id] : null;
  st.pEdit = id || null; st.pDesde = desde || null;
  $('#fp-title').textContent = p ? 'Editar producto' : 'Nuevo producto';
  $('#p-nombre').value = p ? p.nombre : ''; $('#p-marca').value = p ? p.marca : ''; $('#p-categoria').value = p ? p.categoria : ''; $('#p-precio').value = p && p.precioRef ? p.precioRef : ''; $('#p-min').value = p ? p.stockMin : 1; $('#p-imagen').value = p ? p.imagen : ''; $('#p-activo').checked = p ? p.activo : true;
  $('#p-error').textContent = '';
  $('#p-borrar').hidden = !p || DB.movimientos.some((m) => m.productoId === id);
  $('#d-form-producto').showModal();
  setTimeout(() => { if (!p) $('#p-nombre').focus(); }, 60);
}
$('#nuevo-producto').addEventListener('click', () => abrirFormProducto(null));
$('#f-producto').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#p-error'), btn = $('[type=submit]', e.target);
  err.textContent = '';
  const producto = { id: st.pEdit || undefined, nombre: $('#p-nombre').value, marca: $('#p-marca').value, categoria: $('#p-categoria').value, precioRef: $('#p-precio').value, stockMin: $('#p-min').value === '' ? 0 : Number($('#p-min').value), imagen: $('#p-imagen').value, activo: $('#p-activo').checked };
  if (!producto.nombre.trim()) { err.textContent = 'Escribí el nombre del producto.'; return; }
  ocupado(btn, true);
  try {
    const j = await guardar({ accion: 'guardarProducto', producto });
    $('#d-form-producto').close();
    toast(st.pEdit ? 'Producto actualizado' : 'Producto creado');
    if (st.pDesde === 'compra') { $('#c-producto').value = j.id; previewCompra(); $('#c-cantidad').focus(); }
    else if (st.view === 'maquina' && !st.pEdit && producto.activo) maquina.elegir(j.id);
  } catch (x) { err.textContent = x.message; }
  ocupado(btn, false);
});
$('#p-borrar').addEventListener('click', async () => {
  const id = st.pEdit;
  if (!id || !await seguro('¿Borrar ' + nombre(id) + '?', 'No tiene compras ni ventas, así que no se pierde ningún registro.', 'Borrar producto')) return;
  try { await guardar({ accion: 'borrarProducto', id }); $('#d-form-producto').close(); maquina.cerrar(); toast('Producto borrado'); } catch (x) { $('#p-error').textContent = x.message; }
});

// ---------- ajustes ----------
$('#open-settings').addEventListener('click', () => { $('#k-error').textContent = ''; $('#d-ajustes').showModal(); });
$('#backup-down').addEventListener('click', () => { descargar(new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' }), 'gume-inventario-respaldo-' + hoy() + '.json'); });
$('#backup-up').addEventListener('change', async function () {
  const file = this.files[0];
  if (!file) return;
  try {
    let d;
    try { d = JSON.parse(await file.text()); } catch (e) { throw new Error('Ese archivo no se pudo leer.'); }
    if (!d || !Array.isArray(d.productos) || !Array.isArray(d.movimientos)) throw new Error('Ese archivo no es un respaldo de GUME Inventario.');
    if (await seguro('¿Reemplazar todos tus datos?', 'Se cambian por los del respaldo: ' + plural(d.productos.length, 'producto', 'productos') + ' y ' + plural(d.movimientos.length, 'movimiento', 'movimientos') + '.', 'Reemplazar')) { await guardar({ accion: 'restaurar', datos: d }); $('#d-ajustes').close(); toast('Respaldo restaurado'); }
  } catch (x) { toast(x.message, true); }
  this.value = '';
});
$('#f-clave').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('#k-error');
  err.textContent = '';
  if ($('#k-nueva').value.length < 6) { err.textContent = 'La nueva contraseña debe tener al menos 6 caracteres.'; return; }
  try { await api('/api/auth', { accion: 'cambiar', actual: $('#k-actual').value, nueva: $('#k-nueva').value }); e.target.reset(); $('#d-ajustes').close(); toast('Contraseña cambiada'); } catch (x) { err.textContent = x.message; }
});
$('#logout').addEventListener('click', async () => {
  try { await api('/api/auth', { accion: 'salir' }); } catch (e) {}
  cerrarDialogos(); DB = null; configurado = true; mostrarLogin();
});

// ---------- toques ----------
const HACER = {
  go: (v) => { location.hash = v; },
  comprar: (id) => { cerrarDialogos(); resetCompra(true); $('#c-producto').value = id; previewCompra(); location.hash = 'compras'; setTimeout(() => $('#c-cantidad').focus(), 120); },
  rapido: (tipo) => { if (tipo) return abrirRapido(tipo); rapido = null; maquina.pintarFicha(); },
  movs: abrirMovimientos,
  editprod: (id) => abrirFormProducto(id),
  editmov: editarMov,
  delmov: borrarMov,
  filtro: (f) => { st.filtro = f; renderLista(); },
  export: exportar,
  mas: (k) => { st[k] = true; renderCompras(); renderVentas(); renderGanancias(); },
  close: (v, b) => b.closest('dialog').close(),
  paso: (n) => { const i = $('#f-rapido [name=cantidad]'), tope = rapido.tipo === 'venta' ? C.productos[rapido.id].stock : 999; i.value = Math.max(1, Math.min(tope, (entero(i.value) || 0) + Number(n))); cuentas(); },
  // Un producto archivado no está en la máquina: se abre para editarlo.
  prod: (id) => { if (!P[id].activo) return abrirFormProducto(id); location.hash = 'maquina'; ir('maquina'); maquina.elegir(id); }
};
document.addEventListener('click', (e) => {
  for (const k of Object.keys(HACER)) { const b = e.target.closest('[data-' + k + ']'); if (b) { HACER[k](b.dataset[k], b); return; } }
});
document.addEventListener('input', (e) => { if (e.target.closest('#f-rapido')) cuentas(); });
document.addEventListener('submit', (e) => { if (e.target.id === 'f-rapido') { e.preventDefault(); guardarRapido(e.submitter || $('.contenido .pie [type=submit]')); } });
$$('dialog').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
$('#stock-q').addEventListener('input', function () { st.q = this.value; renderLista(); });

maquina = new Maquina({ caja: $('#maquina'), boton: $('#clima'), parlante: $('#sonido'), panel: $('#panel-cielo'), llenar, nuevo: () => abrirFormProducto(null), alCerrar: () => { if (rapido) { rapido = null; setTimeout(() => maquina.pintarFicha(), 340); } } });
codigos = montarCodigos({ $, api, money, corto, pct, esc, hoy, toast, seguro, ocupado, mgPill, productos: () => (DB ? DB.productos.filter((p) => p.activo).map((p) => ({ nombre: p.nombre, precio: p.precioRef || 0, costo: C.productos[p.id].comprado ? C.productos[p.id].costoProm : 0 })) : []) });
if (EJEMPLO) $('.top').insertAdjacentHTML('beforeend', '<span class="ejemplo">Datos de ejemplo</span>');
iniciar();
