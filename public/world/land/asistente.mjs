// El asistente de GUME: el robot de la calle explica cómo se compra, contesta preguntas y muestra los pasos en la propia máquina.
// Lo que la persona escribe lo contesta la IA de la tienda (/api/asistente). Si la IA no está, contesta con lo que ya sabe la página.
import { ico } from './iconos.mjs';
import { sinMovimiento } from './cielo.mjs';
import { fichas, miniatura } from './tienda.mjs';
import { Robot } from './vida.mjs';
import { wa } from '../acceso.mjs';

const AQUI = new URL('.', import.meta.url).href, VISTO = 'gume_land_asistente_v1';
const limpia = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const SALUDO = '¡Hola! Soy el asistente de GUME. Te explico cómo comprar y te ayudo a elegir. ¿Qué necesitás?';
const FRASES = ['¿Te ayudo a comprar?', '¡Hola!', '¿Cómo compro?', '¿Buscás un regalo?'];
const RAPIDAS = [['como', '¿Cómo compro?'], ['pago', '¿Cómo pago?'], ['entrega', '¿Y la entrega?'], ['recomienda', 'Recomendame algo'], ['persona', 'Hablar con GUME']];
const BUSCAS = [['audio', 'Música y audio'], ['tele', 'Para la tele'], ['casa', 'Casa con Alexa'], ['agua', 'Botellas y vasos'], ['regalo', 'Un regalo'], ['hasta 40', 'Hasta $40']];
// Cada paso: cómo se lee en la conversación, qué dice el robot en el paseo, qué se alumbra y si hace falta una ficha abierta.
const PASOS = (cuenta) => [
  { lista: 'Tocá en la máquina el producto que te guste.', foco: '.vitrina', dice: 'Tocá el producto que te guste: cae en la bandeja y se abre su ficha.' },
  { lista: 'En su ficha ves el precio, los colores y la foto. Para llevarlo, tocá «Agregar a mi bolsa».', foco: '.ficha .agregar', ficha: true, dice: 'En la ficha ves el precio, los colores y la foto. Para llevarlo, tocá aquí.' },
  { lista: 'Abrí tu bolsa, arriba a la derecha, y revisá el total.', foco: '#bolsa', dice: 'Todo queda en tu bolsa. Abrila aquí para revisar el total.' },
  cuenta
    ? { lista: 'Confirmá el pedido y pagalo por WhatsApp. Ahí coordinamos la entrega.', dice: 'Confirmás el pedido y lo pagás por WhatsApp. Ahí coordinamos la entrega con vos.' }
    : { lista: 'Tocá «Pedir por WhatsApp». Ahí coordinamos el pago y la entrega.', dice: 'Por último, tocás «Pedir por WhatsApp». Ahí coordinamos el pago y la entrega con vos.' }
];

// ---------- Lo que sabe sin la IA ----------
// Palabras que la gente usa y a qué producto llevan.
const PISTAS = { airpods: 'audifono audifonos airpods auriculares musica audio iphone gym correr cancelacion ruido apple', dji: 'microfono micro grabar video tiktok podcast entrevista camara dji audio', timebox: 'parlante bocina musica audio pixeles divoom reloj escritorio', watch: 'reloj smartwatch watch ejercicio gym correr entrenar iphone apple', fire4k: 'tele tv televisor netflix series peliculas 4k fire stick', firehd: 'tele tv televisor netflix series peliculas hd fire stick', echotime: 'alexa despertador alarma casa reloj cuarto musica', spot: 'alexa despertador alarma casa reloj cuarto musica', lentes: 'lentes gafas anteojos inteligentes oho', magsafe: 'cargador bateria carga power bank powerbank magsafe iphone anker celular viaje', yeti: 'microfono streaming stream juegos gamer podcast usb yeti logitech audio compu', sway: 'botella agua termo owala gym pajilla freesip', slider20: 'vaso termo cafe agua owala', slider12: 'vaso termo cafe agua owala chico' };
// De qué color habla la gente y cómo se llama ese color en la tienda.
const TONOS = { rosad: ['rosado', 'pink', 'magenta'], azul: ['denim', 'azul oceano'], celest: ['denim', 'azul oceano', 'beach house'], negr: ['negro'], blanc: ['blanco', 'white'], verd: ['verde', 'denim'], morad: ['dreamy field', 'magenta'], lila: ['dreamy field'], lil: ['dreamy field'], cafe: ['grey/brown'], caf: ['grey/brown'], durazn: ['peach', 'daybreak'], fucsi: ['magenta'] };
const CLASES = { audio: ['airpods', 'dji', 'yeti', 'timebox'], tele: ['fire4k', 'firehd'], casa: ['spot', 'echotime'], agua: ['sway', 'slider20', 'slider12'], regalo: ['slider12', 'spot', 'timebox'] };
const CONTACTO = { persona: true };
export function responder(pregunta, { cuenta = false } = {}) {
  const t = limpia(pregunta).trim(), hay = (r) => r.test(t), todos = fichas();
  if (hay(/^(hola|buenas|buenos dias|buen dia|hey|que tal|que onda)\b/) && t.length < 26) return { texto: '¡Hola! Contame qué buscás o cuánto querés gastar y te recomiendo.' };
  if (hay(/gracias|muy amable|^(ok|dale|va|listo|perfecto|genial)\b/) && t.length < 40) return { texto: '¡Con gusto! Si te surge otra duda, aquí estoy.' };
  if (hay(/como (se )?(compro|compra|comprar|pido|pedir|hago|funciona|es el proceso|adquiero|ordeno)|pasos|proceso|como le hago/)) return { texto: 'Comprar es rápido:', pasos: PASOS(cuenta).map((p) => p.lista), guia: true };
  if (hay(/mi pedido|mi compra|rastre|estado del pedido|ya pague|donde (viene|va|esta) mi/)) return { texto: cuenta ? 'Tus pedidos están en Bóveda, en «Mis pedidos». Para saber cómo va la entrega, escribinos por WhatsApp.' : 'Si pediste con tu cuenta, entrá y lo ves en Bóveda, en «Mis pedidos». Si pediste sin cuenta, escribinos por WhatsApp y te decimos cómo va.', ...CONTACTO };
  if (hay(/envi(o|an|os)|entrega|domicilio|delivery|cuanto tarda|llega|retir|recog/)) return { texto: 'La entrega la coordinamos con vos por WhatsApp. Ahí te confirmamos el tiempo y el costo para tu zona.', ...CONTACTO };
  if (hay(/cuotas|a plazos|credito/)) return { texto: 'Para pagar en cuotas, escribinos por WhatsApp y vemos qué opciones hay.', ...CONTACTO };
  if (hay(/pago|pagar|tarjeta|transferencia|efectivo|cripto|bitcoin|contra entrega/)) return { texto: 'Podés pagar en efectivo contra entrega, con transferencia, con tarjeta o con cripto. Lo coordinamos por WhatsApp cuando hacés tu pedido.', ...CONTACTO };
  if (hay(/garantia|original|sellado|nuevos?\b|autentic|devol|cambio|factura/)) return { texto: 'Eso te lo confirmamos por WhatsApp según el producto, para darte el dato exacto.', ...CONTACTO };
  if (hay(/codigo|cupon|promo|descuento|rebaja|oferta/)) return { texto: 'Si tenés un código, buscá la placa que brilla en la máquina, a la derecha del letrero de GUME. Tocala, marcá tu código y baja el total de tu bolsa.' };
  if (hay(/cashback|puntos|recompensa|gume cash|semilla|premio/)) return { texto: 'Con tu cuenta, tus compras te dan GUME Cash para usar en la próxima.', registro: !cuenta };
  if (hay(/cuenta|registr|iniciar sesion|contrasena|clave/)) return { texto: 'La cuenta es opcional. Sirve para ver tus pedidos y juntar GUME Cash. Se abre con el botón de la persona, arriba a la derecha.', registro: !cuenta };
  if (hay(/whatsapp|telefono|numero|contacto|humano|persona|asesor|hablar con/)) return { texto: 'Escribinos por WhatsApp al +503 7922-4623 y te atendemos.', ...CONTACTO };
  if (hay(/horario|a que hora|abren|cierran|direccion|ubicacion|ubicados|donde (estan|quedan)|local|sucursal/)) return { texto: 'Ese dato te lo damos por WhatsApp, al +503 7922-4623.', ...CONTACTO };
  // Productos: por presupuesto, por nombre o por para qué lo quiere.
  const m = t.match(/\$\s*(\d+)|(\d+)\s*(?:dolares|usd|\$)|(?:menos de|hasta|maximo|max|presupuesto(?: de)?|tengo(?: como)?|unos)\s*\$?\s*(\d+)/), tope = m ? +(m[1] || m[2] || m[3]) * 100 : 0;
  const palabras = t.split(/[^a-z0-9]+/).filter((p) => p.length > 1), raiz = (p) => p.replace(/(as|os|es|s|a|o)$/, ''), tonos = palabras.flatMap((p) => TONOS[raiz(p)] || []);
  const puntos = todos.map((f) => {
    const nombre = limpia(f.nombre + ' ' + f.marca).split(/[^a-z0-9]+/), pista = PISTAS[f.id].split(' '), suyas = pista.map(raiz), porNombre = palabras.filter((p) => p.length > 2 && nombre.includes(p) || /^\d+$/.test(p) && nombre.includes(p) && nombre.includes('oz')).length;
    return { f, porNombre, n: 3 * porNombre + 1.5 * palabras.filter((p) => !nombre.includes(p) && (pista.includes(p) || p.length > 3 && suyas.includes(raiz(p)))).length + (f.colores.some((c) => tonos.includes(limpia(c))) ? 1 : 0) };
  });
  for (const [clase, ids] of Object.entries(CLASES)) if (palabras.includes(clase)) ids.forEach((id, k) => { puntos.find((x) => x.f.id === id).n += 2 - k * 0.1; });
  const mejor = Math.max(...puntos.map((x) => x.n));
  let lista = mejor ? puntos.filter((x) => x.n >= mejor * 0.6).sort((a, b) => b.n - a.n).map((x) => x.f) : [];
  if (tope) {
    const caben = (lista.length ? lista : todos).filter((f) => f.precio_c <= tope).sort((a, b) => b.precio_c - a.precio_c);
    if (caben.length) return { texto: `Con $${tope / 100} te alcanza para ${caben.length > 1 ? 'estos' : 'este'}:`, fichas: caben.slice(0, 3).map((f) => f.id) };
    const barato = [...(lista.length ? lista : todos)].sort((a, b) => a.precio_c - b.precio_c).slice(0, 2);
    return { texto: `Con $${tope / 100} no me alcanza para ${lista.length ? 'uno de esos' : 'ninguno'}. Lo más cerca que tenemos es:`, fichas: barato.map((f) => f.id) };
  }
  if (hay(/barat|economic|accesible/)) return { texto: 'Lo más accesible que tenemos:', fichas: [...(lista.length && lista.length < todos.length ? lista : todos)].sort((a, b) => a.precio_c - b.precio_c).slice(0, 3).map((f) => f.id) };
  if (lista.length) {
    const f = lista[0];
    if (lista.length === 1 || puntos.filter((x) => x.n === mejor && x.porNombre).length === 1) return { texto: `${f.nombre} cuesta ${f.precio}. ${f.texto}${f.colores.length ? ' Colores: ' + f.colores.join(', ') + '.' : ''}`, fichas: [f.id] };
    return { texto: 'Te recomiendo estos:', fichas: lista.slice(0, 3).map((x) => x.id) };
  }
  if (hay(/quiero (comprar|pedir)/)) return { texto: 'Comprar es rápido:', pasos: PASOS(cuenta).map((p) => p.lista), guia: true };
  if (hay(/recomiend|recomend|que (tienen|venden|hay)|catalogo|productos|opciones|busco|regal/)) return { texto: '¿Para qué lo buscás?', buscar: true };
  return { texto: 'Eso no lo sé con seguridad. Te lo respondemos por WhatsApp, o contame qué producto buscás y te ayudo.', ...CONTACTO };
}

// ---------- La ventana ----------
export class Asistente {
  // tienda: la máquina; bolsa(): qué lleva, en palabras; conCuenta(); cuenta(): abre el registro; ruido.
  constructor(q) {
    this.q = q; this.hilo = []; this.sinIA = 0; this.robot = new Robot();
    this.img = new Image(); this.img.onload = () => this.pintar(); this.img.src = AQUI + 'robot.webp';
    const d = this.caja = document.createElement('dialog'), g = this.paseo = document.createElement('dialog');
    d.className = 'asistente'; d.setAttribute('aria-labelledby', 'asis-titulo');
    d.innerHTML = `<div class="asis-dentro"><header class="asis-cabeza"><span class="asis-cuadro"><canvas width="20" height="27"></canvas></span><div><h2 id="asis-titulo">Asistente GUME</h2><p>Te ayudo a comprar</p></div><button type="button" class="tecla" data-asis="cerrar" aria-label="Cerrar el asistente">${ico('x')}</button></header>
<div class="asis-hilo" role="log" aria-label="Conversación" tabindex="0"></div>
<div class="asis-rapidas" role="group" aria-label="Preguntas frecuentes">${RAPIDAS.map(([k, t]) => `<button type="button" class="opcion" data-asis="${k}">${t}</button>`).join('')}</div>
<form class="asis-escribir"><input type="text" name="texto" maxlength="300" placeholder="Escribí tu pregunta" aria-label="Escribí tu pregunta" autocomplete="off" enterkeyhint="send"><button type="submit" class="agregar" aria-label="Enviar">${ico('enviar', 20)}</button></form>
<p class="asis-nota">Respuestas automáticas: pueden fallar. No compartás datos de tarjetas aquí.</p></div>`;
    g.className = 'paseo'; g.setAttribute('aria-label', 'Cómo comprar en GUME, paso a paso');
    g.innerHTML = `<div class="foco"></div><section class="guia"><canvas width="20" height="27" aria-hidden="true"></canvas><div><p class="guia-paso"></p><p class="guia-dice" aria-live="polite"></p></div><div class="guia-pie"><button type="button" class="opcion" data-paseo="salir">Salir</button><button type="button" class="agregar" data-paseo="sigue">Siguiente</button></div></section>`;
    document.body.append(d, g);
    this.ve = { hilo: d.querySelector('.asis-hilo'), rapidas: d.querySelector('.asis-rapidas'), campo: d.querySelector('input'), lienzos: [d.querySelector('canvas'), g.querySelector('canvas')], foco: g.querySelector('.foco'), guia: g.querySelector('.guia'), paso: g.querySelector('.guia-paso'), dice: g.querySelector('.guia-dice'), sigue: g.querySelector('[data-paseo=sigue]'), salir: g.querySelector('[data-paseo=salir]') };
    d.addEventListener('click', (e) => {
      const b = e.target.closest('[data-asis]');
      if (b) return this.tocar(b.dataset.asis, b);
      if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
    });
    d.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); const t = this.ve.campo.value.trim(); if (!t || this.ocupado) return; this.ve.campo.value = ''; this.preguntar(t); });
    d.addEventListener('close', () => { this.descansar(); this.q.ruido('tecla', 2); });
    g.addEventListener('click', (e) => { const b = e.target.closest('[data-paseo]'); if (b) this.avanzar(b.dataset.paseo); });
    g.addEventListener('close', () => { if (this.enFicha) { this.enFicha = false; this.q.tienda.muestra(false); } this.descansar(); });
    this.colocar = this.colocar.bind(this);
    addEventListener('resize', this.colocar);
    if (window.visualViewport) visualViewport.addEventListener('resize', this.colocar), visualViewport.addEventListener('scroll', this.colocar);
    this.invitar();
  }
  // El robot se ofrece solo unas pocas veces, y deja de hacerlo cuando ya lo abrieron.
  invitar() {
    let ya = false, n = 0;
    try { ya = localStorage.getItem(VISTO) === '1'; } catch {}
    const turno = () => { if (this.abierto || n >= (ya ? 1 : FRASES.length)) return; if (this.q.tienda.ofrecer(FRASES[n], 6)) n++; setTimeout(turno, n ? 32000 : 4000); };
    setTimeout(turno, ya ? 9000 : 2800);
  }
  abrir() {
    if (this.caja.open) return;
    this.abierto = true;
    try { localStorage.setItem(VISTO, '1'); } catch {}
    this.caja.showModal(); this.colocar(); this.animar();
    if (!this.hilo.length && !this.ve.hilo.children.length) this.decir({ texto: SALUDO }); else this.robot.poner('feliz', 1);
    // En celular no se abre el teclado solo: taparía las preguntas.
    if (matchMedia('(hover:hover) and (min-width:1000px)').matches) this.ve.campo.focus(); else this.caja.querySelector('[data-asis=cerrar]').focus({ preventScroll: true });
    this.alFinal();
  }
  // Con el teclado del celular abierto, la ventana se acomoda en lo que queda libre.
  colocar() {
    if (this.caja.open) {
      const v = window.visualViewport, alto = v ? v.height : innerHeight, arriba = v ? v.offsetTop : 0, ancho = innerWidth >= 1000, tope = Math.min(660, alto - 12);
      const suyo = [...this.ve.hilo.children].reduce((a, b) => a + b.offsetHeight + 10, 20) + this.caja.firstChild.offsetHeight - this.ve.hilo.offsetHeight, h = Math.round(Math.min(tope, Math.max(430, suyo)));
      Object.assign(this.caja.style, { height: h + 'px', top: Math.round(arriba + alto - h - (ancho ? Math.max(6, (alto - h) / 2) : 6)) + 'px' });
      this.caja.classList.toggle('apretada', tope < 440);
      this.alFinal();
    }
    if (this.paseo.open) this.alumbrar();
  }
  alFinal() { const h = this.ve.hilo; h.scrollTop = h.scrollHeight; }
  // ---- El retrato del robot ----
  pintar() { if (!this.img.complete || !this.img.naturalWidth) return; for (const c of this.ve.lienzos) { const g = c.getContext('2d'); g.clearRect(0, 0, 20, 27); this.robot.dibujar(g, this.img, this.img, 0, 5); } }
  animar() {
    if (sinMovimiento()) return this.pintar();
    if (this.anda) return;
    this.anda = true;
    let antes = performance.now();
    const cuadro = (t) => { if (!this.caja.open && !this.paseo.open) { this.anda = false; return; } this.robot.pasar(Math.min(0.1, (t - antes) / 1000)); antes = t; this.pintar(); requestAnimationFrame(cuadro); };
    requestAnimationFrame(cuadro);
  }
  gesto(hace, segundos) { this.robot.poner(sinMovimiento() && hace === 'habla' ? 'espera' : hace, segundos); this.pintar(); }
  descansar() { this.robot.poner('espera'); }
  // ---- La conversación ----
  burbuja(de) { const b = document.createElement('div'); b.className = 'dice ' + de; this.ve.hilo.append(b); return b; }
  // Lo que se lee entra siempre como texto, nunca como código de la página.
  parrafo(b, texto) { for (const l of String(texto).split(/\n+/)) { const p = document.createElement('p'); p.textContent = l.replace(/\*\*|__|^[-•*]\s+/g, ''); if (p.textContent.trim()) b.append(p); } }
  boton(texto, que, clase = 'opcion') { const b = document.createElement('button'); b.type = 'button'; b.className = clase; b.dataset.asis = que; b.textContent = texto; return b; }
  decir({ texto, pasos, fichas: ids = [], guia, persona, registro, buscar }) {
    const b = this.burbuja('robot'), todos = fichas();
    this.parrafo(b, texto);
    if (pasos) { const o = document.createElement('ol'); pasos.forEach((t) => { const li = document.createElement('li'); li.textContent = t; o.append(li); }); b.append(o); }
    if (ids.length) {
      const l = document.createElement('div'); l.className = 'asis-fichas';
      ids.forEach((id) => { const f = todos.find((x) => x.id === id); if (!f) return; const c = this.boton('', 'ficha:' + id, 'asis-ficha'); c.innerHTML = miniatura(id) + '<span><b></b><small></small></span>'; c.querySelector('b').textContent = f.nombre; c.querySelector('small').textContent = f.precio + ' · Ver ficha'; l.append(c); });
      b.append(l);
    }
    const pie = document.createElement('div'); pie.className = 'asis-pie';
    if (guia) pie.append(this.boton('Mostrame en la máquina', 'guia', 'opcion fuerte'));
    if (buscar) BUSCAS.forEach(([k, t]) => pie.append(this.boton(t, 'busca:' + k)));
    if (registro) pie.append(this.boton('Crear mi cuenta', 'cuenta'));
    if (persona) { const a = document.createElement('a'); a.className = 'opcion verde'; a.target = '_blank'; a.rel = 'noopener'; a.href = wa(this.mensaje()); a.textContent = 'Escribir por WhatsApp'; pie.append(a); }
    if (pie.children.length) b.append(pie);
    this.gesto('habla', Math.min(2.6, 0.7 + texto.length / 60));
    this.colocar();
    // Si la respuesta es más alta que la ventana, se lee desde el principio.
    if (b.offsetHeight > this.ve.hilo.clientHeight) b.scrollIntoView({ block: 'start' });
  }
  mensaje() { const b = this.q.bolsa(), u = [...this.hilo].reverse().find((m) => m.de === 'persona'); return 'Hola GUME, tengo una consulta.' + (u ? ' ' + u.texto : '') + (b ? ` En mi bolsa llevo: ${b}.` : ''); }
  tocar(que, b) {
    const [k, dato] = que.split(':');
    if (k === 'cerrar') return this.caja.close();
    if (k === 'guia') return this.guiar();
    if (k === 'cuenta') { this.caja.close(); return this.q.cuenta(); }
    if (k === 'ficha') { this.caja.close(); return this.q.tienda.elegir(dato, null); }
    if (this.ocupado) return;
    this.q.ruido('tecla', 5);
    // Las preguntas de siempre se contestan al instante: no hace falta la IA.
    const texto = b.textContent; this.anotar('persona', texto); this.parrafo(this.burbuja('persona'), texto);
    const r = k === 'recomienda' ? { texto: '¿Para qué lo buscás?', buscar: true } : responder(k === 'busca' ? dato : k === 'persona' ? 'whatsapp' : texto, { cuenta: this.q.conCuenta() });
    this.contestar(r, 420);
  }
  anotar(de, texto) { this.hilo.push({ de, texto: String(texto).slice(0, 500) }); if (this.hilo.length > 20) this.hilo.shift(); }
  async contestar(r, ms) {
    this.ocupado = true;
    const espera = this.burbuja('robot pensando'); espera.setAttribute('aria-label', 'Escribiendo'); espera.innerHTML = '<i></i><i></i><i></i>';
    this.gesto('piensa'); this.colocar();
    const [m] = await Promise.all([r, new Promise((ok) => setTimeout(ok, ms))]);
    espera.remove(); this.ocupado = false;
    this.anotar('robot', m.texto + (m.pasos ? ' ' + m.pasos.join(' ') : '') + (m.fichas ? ' ' + fichas().filter((f) => m.fichas.includes(f.id)).map((f) => f.nombre).join(', ') : ''));
    if (this.caja.open) this.q.ruido('bip');
    this.decir(m);
  }
  preguntar(texto) {
    this.anotar('persona', texto); this.parrafo(this.burbuja('persona'), texto);
    const propia = responder(texto, { cuenta: this.q.conCuenta() });
    this.contestar(this.conIA().then((dijo) => {
      if (!dijo) return propia;
      // La IA pone las palabras; los botones y las fichas salen de lo que la página sí conoce.
      const t = limpia(dijo), ids = fichas().map((f) => [f.id, t.indexOf(limpia(f.nombre))]).filter(([, k]) => k >= 0).sort((a, b) => a[1] - b[1]).map(([id]) => id);
      return { texto: dijo, fichas: ids.slice(0, 3), guia: propia.guia, registro: propia.registro, persona: propia.persona || /whatsapp/.test(t) };
    }), 600);
  }
  async conIA() {
    if (Date.now() < this.sinIA) return '';
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 14000);
    try {
      const r = await fetch('/api/asistente', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: corte.signal, body: JSON.stringify({ mensajes: this.hilo.slice(-10), catalogo: fichas().map(({ nombre, clase, precio, texto, specs, colores }) => ({ nombre, clase, precio, texto, specs, colores })), bolsa: this.q.bolsa(), cuenta: this.q.conCuenta() }) });
      if (r.ok) return String((await r.json()).texto || '').slice(0, 900);
      // Si la IA no está disponible, no se le vuelve a preguntar por un rato y contesta la página.
      if (r.status !== 429) this.sinIA = Date.now() + 300000;
    } catch (e) { if (e.name !== 'AbortError') this.sinIA = Date.now() + 60000; } finally { clearTimeout(reloj); }
    return '';
  }
  // ---- El paseo: los pasos, alumbrados en la máquina ----
  guiar() {
    this.caja.close();
    this.q.irATienda();
    this.pasos = PASOS(this.q.conCuenta()); this.paso = 0;
    this.paseo.showModal(); this.animar(); this.mostrarPaso();
  }
  async mostrarPaso() {
    const p = this.pasos[this.paso], { paso, dice, sigue, salir } = this.ve, ultimo = this.paso === this.pasos.length - 1, turno = this.paso;
    paso.textContent = `Paso ${this.paso + 1} de ${this.pasos.length}`;
    dice.textContent = p.dice;
    sigue.textContent = ultimo ? '¡A comprar!' : 'Siguiente'; salir.textContent = ultimo ? 'Tengo una duda' : 'Salir';
    this.gesto(ultimo ? 'listo' : 'habla', ultimo ? 0 : 2);
    this.q.ruido(ultimo ? 'premio' : 'bip');
    if (!!p.ficha !== !!this.enFicha) { this.enFicha = !!p.ficha; this.q.tienda.muestra(this.enFicha); this.alumbrar(); await new Promise((ok) => setTimeout(ok, 400)); if (turno !== this.paso || !this.paseo.open) return; }
    this.alumbrar();
    sigue.focus({ preventScroll: true });
  }
  alumbrar() {
    const p = this.pasos[this.paso], { foco, guia } = this.ve, e = p.foco && document.querySelector(p.foco), r = e && e.getBoundingClientRect(), se = r && r.width && r.bottom > 0 && r.top < innerHeight;
    foco.classList.toggle('sin-foco', !se);
    if (!se) foco.removeAttribute('style');
    let arriba = false;
    if (se) {
      const m = 8, x0 = Math.max(4, r.left - m), y0 = Math.max(4, r.top - m), x1 = Math.min(innerWidth - 4, r.right + m), y1 = Math.min(innerHeight - 4, r.bottom + m);
      Object.assign(foco.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
      arriba = (y0 + y1) / 2 > innerHeight * 0.56;
    }
    guia.classList.toggle('arriba', arriba);
  }
  avanzar(que) {
    const ultimo = this.paso === this.pasos.length - 1;
    if (que === 'salir') { this.paseo.close(); if (ultimo) this.abrir(); return; }
    if (ultimo) return this.paseo.close();
    this.paso++; this.mostrarPaso();
  }
}
