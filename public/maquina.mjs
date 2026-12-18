// La máquina del inventario: cada producto en su espacio, con tantas unidades formadas hacia atrás como quedan en stock.
import { Ambiente } from './ambiente.mjs';
import { ESPACIO, MARCO, Y0, medidas, sinMovimiento } from './calle.mjs';
import { chico, grande, hoja, hondo, lienzo } from './dibujos.mjs';
import { Fuego, silueta } from './fuego.mjs';
import { ico } from './iconos.mjs';

const AQUI = new URL('./arte/', import.meta.url).href, [AN, AL] = ESPACIO, [IZQ, CAB, , PIE] = MARCO;
// En un espacio se ven hasta siete unidades; el número de la repisa dice cuántas son en total. Cada una va 2 a la izquierda y 4 arriba de la de adelante.
const VISIBLES = 7, LADO = 2, SUBE = 4, REPISA = 49;
const COSTADO = '(min-width: 1000px)';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const unidades = (n) => n + (n === 1 ? ' unidad' : ' unidades');
// Cómo está un producto: agotado, por agotarse o bien. Sin compras todavía no hay nada que avisar.
export const estado = (q) => (q.n <= 0 ? (q.comprado ? 'cero' : 'nuevo') : q.n <= q.min ? 'poco' : 'bien');

const calle = () => `<h1 class="oculto">Mi inventario: elegí un producto de la máquina</h1>
<div class="calle"><div class="calle-alto"><div class="mundo">
<canvas class="escena" aria-hidden="true"></canvas>
<div class="vitrina"></div>
<div class="lcd" aria-hidden="true"><span class="hola">HOLA</span><span class="lcd-hora"></span><span class="lcd-precio"></span></div>
<p class="toca" aria-hidden="true"></p>
<div class="letrero" aria-live="polite"><span></span><b></b></div>
<div class="puerta" aria-hidden="true"><img src="${AQUI}puerta.webp" alt=""><canvas width="22" height="26"></canvas></div>
<canvas class="escena" aria-hidden="true"></canvas>
<div class="suelo"></div>
</div></div></div>`;
const ficha = () => `<div class="ficha-capa">
<button type="button" class="velo" tabindex="-1" data-maq="cerrar" aria-label="Cerrar la ficha"></button>
<section class="ficha"><div class="marco"><div><div><div class="ficha-dentro">
<div class="estante"><div class="estante-cerca"><div class="etapas"></div><canvas class="fila" width="240" height="200" role="img"></canvas></div>
<button type="button" class="tecla antes" data-maq="antes" aria-label="Producto anterior">${ico('izq', 18)}</button><button type="button" class="tecla despues" data-maq="despues" aria-label="Producto siguiente">${ico('der', 18)}</button></div>
<div class="contenido"></div>
<button type="button" class="tecla cerrar-ficha" data-maq="cerrar" aria-label="Cerrar la ficha">${ico('x')}</button>
</div></div></div></div></section>
</div>`;

export class Maquina {
  // caja: donde va la máquina; boton, parlante y panel: la hora, el clima y el sonido; llenar(id, donde): lo que se lee en la ficha; nuevo(): crear un producto.
  constructor({ caja, boton, parlante, panel, llenar, nuevo, alCerrar = () => {} }) {
    Object.assign(this, { caja, llenar, nuevo, alCerrar, lista: [], sel: null, abierta: false, ocupada: false });
    caja.innerHTML = calle() + ficha();
    const q = (s) => caja.querySelector(s), [fondo, frente] = caja.querySelectorAll('.escena');
    this.ve = { calle: q('.calle'), alto: q('.calle-alto'), mundo: q('.mundo'), vitrina: q('.vitrina'), lcd: q('.lcd'), hora: q('.lcd-hora'), precio: q('.lcd-precio'), toca: q('.toca'), letrero: q('.letrero'), puerta: q('.puerta'), caido: q('.puerta canvas'), capa: q('.ficha-capa'), ficha: q('.ficha'), etapas: q('.etapas'), fila: q('.fila'), contenido: q('.contenido') };
    this.ambiente = new Ambiente({ calle: this.ve.calle, fondo, frente, boton, parlante, panel, alPintar: ({ reloj }) => { this.ve.hora.textContent = reloj; } });
    caja.addEventListener('click', (e) => {
      const h = e.target.closest('[data-espacio]'), b = e.target.closest('[data-maq]');
      if (h) h.dataset.espacio === '+' ? this.nuevo() : this.elegir(h.dataset.espacio);
      if (b) this.tocar(b.dataset.maq);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.abierta && !this.costado.matches && !document.querySelector('dialog[open]')) this.cerrar(); });
    this.costado = matchMedia(COSTADO);
    this.medir = this.medir.bind(this);
    addEventListener('resize', this.medir);
    this.costado.addEventListener('change', this.medir);
    this.piezas = hoja('carril').then((img) => { this.hoja = img; this.dibujarTodo(); });
    this.ve.toca.textContent = 'TOCÁ UN PRODUCTO';
    setInterval(() => { if (this.visible) this.anunciar(); }, 3600);
    // El más vendido arde en su espacio. Con poco movimiento queda un solo cuadro.
    this.fuego = new Fuego(lienzo(1, 1), lienzo(1, 1), { lado: 3 });
    setInterval(() => { if (this.visible && !document.hidden && !sinMovimiento()) this.avivar(); }, 80);
  }
  mostrar(si) {
    if (si === !!this.visible) return;
    this.visible = si;
    this.caja.hidden = !si;
    if (si) this.medir(); else this.abierta = false;
    this.ambiente.mostrar(si);
    if (si) this.pintarFicha();
    this.pintarCapa();
  }
  // lista: [{id, nombre, n, min, comprado, p}]. Se guarda lo nuevo, pero si hay una venta o una compra en marcha se dibuja al terminar.
  // caliente: el que más se ha vendido.
  poner(lista, caliente) {
    this.lista = lista; this.caliente = caliente;
    if (!lista.some((q) => q.id === this.sel)) this.sel = lista.length ? lista[0].id : null;
    if (this.ocupada) return;
    this.medir();
    this.llenarEspacios();
    this.pintarFicha();
  }
  de(id) { return this.lista.find((q) => q.id === id); }

  // ---- Tamaño ----
  // La máquina entra entera en celular, con la ciudad asomando arriba; con más de tres repisas se desliza. Cada cuadrito cae en píxeles completos de la pantalla.
  medir() {
    if (!this.visible) return;
    const { calle, alto, mundo, capa } = this.ve, costado = this.costado.matches;
    calle.style.height = '';
    const ancho = calle.clientWidth, libre = calle.clientHeight, paso = costado ? Math.max(1, Math.round(devicePixelRatio || 1)) : Math.max(2, devicePixelRatio || 1);
    const cuantos = this.lista.length + 1, movil = innerWidth <= 560;
    const prueba = (m) => {
      const r = Math.max(movil ? 3 : 2, Math.ceil(cuantos / m)), d = medidas(m, r), por = ancho / (d.ancho + 5), cabe = libre / (d.alto + (costado ? 2 : 22));
      return { m, r, ...d, px: Math.max(por < 2 ? 1.5 : 2, Math.min(costado ? 3 : 4, Math.floor(Math.min(por, Math.max(cabe, costado ? 1 : 2)) * paso + 0.02) / paso)) };
    };
    if (!ancho || !libre) return;
    const q = movil ? prueba(4) : [prueba(6), prueba(4)].sort((a, b) => b.px - a.px)[0], zoom = q.px / 3;
    q.x = 120 - Math.ceil((q.ancho - 1) / 2);
    q.y = 242 - q.alto;
    q.boca = q.m === 4 ? 17 : -30;
    const otra = !this.m || ['m', 'r'].some((k) => this.m[k] !== q[k]);
    this.m = q;
    mundo.style.transform = zoom === 1 ? '' : `scale(${zoom})`;
    const pide = Math.round((q.alto + (costado ? 2 : 22)) * q.px);
    alto.style.minHeight = pide + 'px';
    // En computadora, una máquina más alta que la ventana alarga la página y la ficha la acompaña.
    const larga = costado && pide > libre + 4;
    this.caja.classList.toggle('larga', larga);
    if (larga) calle.style.height = pide + 14 * q.px + 'px';
    // En una ventana baja se sacrifica el piso, no la máquina.
    mundo.style.bottom = costado && !larga ? Math.min(0, Math.round(libre - (q.alto + 10) * q.px)) + 'px' : '';
    const ve = Math.max(libre, pide) / q.px + (costado && !larga ? Math.max(0, 10 - libre / q.px + q.alto) : larga ? 14 : 0);
    this.ambiente.armar(movil, q);
    this.ambiente.ponerTecho(Math.max(Math.round(250 - ve), Y0 - this.ambiente.mas));
    if (!costado) {
      const pantalla = innerHeight, corto = pantalla < 720;
      const vitrina = corto ? Math.max(150, Math.min(220, pantalla - 502)) : 246;
      for (const [k, v] of [['--vitrina', vitrina + 'px'], ['--escala', corto ? vitrina / 236 : 1], ['--baja', corto ? '-24px' : '-14px']]) capa.style.setProperty(k, v);
      capa.classList.toggle('corta', corto);
    }
    if (otra) this.acomodar();
  }
  // Pone cada parte de la página sobre su lugar del dibujo.
  acomodar() {
    const { x, y, m, r, alto } = this.m, v = this.ve, I = x + IZQ, pie = y + alto - PIE, en = (el, a, b, w, h) => Object.assign(el.style, { left: a * 3 + 'px', top: b * 3 + 'px', width: w * 3 + 'px', height: h * 3 + 'px' });
    en(v.vitrina, I, y + CAB, m * AN, r * AL);
    en(v.lcd, I + m * AN - 12, pie + 8, 12, 7);
    en(v.letrero, I, pie + 8, 39, 30);
    en(v.puerta, I + 49, pie + 14, 67, 17);
    Object.assign(v.toca.style, { left: I * 3 + 'px', top: (pie + 8) * 3 + 49 + 'px' });
    this.llenarEspacios(true);
    // Si la máquina no entra entera, se empieza por los productos de arriba.
    requestAnimationFrame(() => { const c = v.calle; if (c.scrollHeight > c.clientHeight + 4) c.scrollTop = Math.max(0, c.scrollHeight - (alto + 20) * this.m.px); });
  }
  llenarEspacios(deNuevo) {
    if (!this.m) return;
    const total = this.m.m * this.m.r, v = this.ve.vitrina, ids = this.lista.map((q) => q.id).join('|');
    if (deNuevo || this.ids !== ids || v.children.length !== total + 1) {
      this.ids = ids;
      v.innerHTML = Array.from({ length: total }, (_, k) => {
        const q = this.lista[k], mas = k === this.lista.length, lugar = `style="left:${(k % this.m.m) * AN * 3}px;top:${Math.floor(k / this.m.m) * AL * 3}px"`, tela = `<canvas width="${AN}" height="${AL}"></canvas>`;
        return q || mas ? `<button type="button" class="hueco" data-espacio="${q ? q.id : '+'}" ${lugar}>${tela}</button>` : `<span class="hueco" ${lugar}>${tela}</span>`;
      }).join('') + '<canvas class="cae" width="22" height="26" hidden></canvas>';
    }
    this.dibujarTodo();
  }

  // ---- Dibujo de los espacios ----
  dibujarTodo() {
    if (!this.hoja || !this.m) return;
    [...this.ve.vitrina.children].forEach((b, k) => { if (b.classList.contains('hueco')) this.dibujar(b, k, this.lista[k]); });
  }
  async dibujar(b, k, q) {
    if (q) b.setAttribute('aria-label', q.nombre + ': ' + (q.n > 0 ? unidades(q.n) + (estado(q) === 'poco' ? ', por agotarse' : '') : q.comprado ? 'agotado' : 'sin compras todavía') + (q.id === this.caliente ? ', el más vendido' : ''));
    else if (k === this.lista.length) b.setAttribute('aria-label', 'Agregar un producto nuevo');
    const tira = q && await this.tira(q.p);
    if (!b.isConnected) return;
    const arde = q && q.id === this.caliente && q.n > 0;
    if (arde) this.prender(await chico(q.p), q);
    this.pintarCarril(b.firstChild, k % this.m.m % 3, tira, q ? q.n : 0, { seña: q ? estado(q) : k === this.lista.length ? 'mas' : '', fuego: arde });
  }
  // ---- El fuego del más vendido ----
  prender(dibujo, q) {
    const sello = [q.id, q.p.nombre, q.p.imagen].join('|');
    if (this.fuego.sello === sello) return;
    this.fuego.sello = sello;
    // La foto de otra página no deja leer sus puntos: arde una forma parecida.
    try { this.fuego.poner(silueta(dibujo, 0, 0, 22, 26)); } catch (e) { const c = lienzo(22, 26), g = c.getContext('2d'); g.fillRect(2, 5, 18, 20); this.fuego.poner(silueta(c, 0, 0, 22, 26)); }
    this.fuego.pintar(performance.now() / 1000);
  }
  async avivar() {
    const k = this.lista.findIndex((q) => q.id === this.caliente), q = this.lista[k], b = q && this.espacio(q.id);
    if (!b || q.n < 1 || this.ocupada || !this.fuego.cuadros || !this.hoja) return;
    const tira = await this.tira(q.p);
    if (this.ocupada || !b.isConnected) return;
    this.fuego.pintar(performance.now() / 1000);
    this.pintarCarril(b.firstChild, k % this.m.m % 3, tira, q.n, { seña: estado(q), fuego: true });
  }
  async tira(p) { const c = await chico(p); if (!c.tira) c.tira = hondo(c, VISIBLES, 0.085); return c.tira; }
  // n unidades, avanzando "pasa" lugares hacia adelante; "entra" es la que va llegando y "falta" cuánto le falta para posarse.
  pintarCarril(tela, fondo, tira, n, { seña = '', pasa = 0, entra = -1, falta = 0, fuego = false } = {}) {
    const g = tela.getContext('2d'), s = this.hoja, r = (c, a, b, e, f) => { g.fillStyle = c; g.fillRect(a, b, e, f); };
    g.clearRect(0, 0, AN, AL);
    g.drawImage(s, fondo * AN, 0, AN, AL, 0, 0, AN, AL);
    if (seña) {
      const t = seña === 'mas' ? '+' : String(Math.max(0, n)), w = t.length * 6 - 1, x = 22 - (w >> 1), fila = { poco: 1, cero: 2 }[seña] || 0;
      r('#0c1450', x - 3, REPISA, w + 6, 8); r('#2a3f9e', x - 3, REPISA, w + 6, 1);
      [...t].forEach((d, i) => g.drawImage(s, (d === '+' ? 10 : +d) * 6, 98 + 8 * fila, 5, 7, x + i * 6, REPISA + 1, 5, 7));
      if (seña !== 'mas') { r('#4b5fc0', 4, REPISA + 2, 3, 5); r({ poco: '#ffb02e', cero: '#ff5a48' }[seña] || '#3f57b8', 4, REPISA + 3, 3, 3); }
    }
    // De atrás hacia adelante: la mitad de arriba del resorte, la unidad que sostiene y, si el lugar está vacío, la mitad de abajo.
    for (let k = VISIBLES; k >= 0; k--) {
      if (k < VISIBLES) g.drawImage(s, k * 22, 58, 22, 20, 12 - LADO * k, 32 - SUBE * k, 22, 20);
      if (fuego && !k) g.drawImage(this.fuego.atras, 12 - this.fuego.lado, REPISA - 26 - this.fuego.arriba);
      if (k < n && (k < VISIBLES || pasa)) g.drawImage(tira, Math.min(k, VISIBLES - 1) * 22, 0, 22, 26, 12 - Math.round(LADO * (k - pasa)), REPISA - 26 - Math.round(SUBE * (k - pasa)) - (k === entra ? Math.round(falta * 12) : 0), 22, 26);
      else if (k < VISIBLES) g.drawImage(s, k * 22, 78, 22, 20, 12 - LADO * k, 32 - SUBE * k, 22, 20);
    }
    if (fuego) g.drawImage(this.fuego.frente, 12 - this.fuego.lado, REPISA - 26 - this.fuego.arriba);
  }

  // ---- Elegir ----
  elegir(id) {
    if (this.ocupada) return;
    this.ambiente.abrir(false);
    this.sel = id;
    this.pintarFicha();
    this.mostrarFicha(true);
  }
  tocar(que) {
    if (que === 'cerrar') return this.cerrar();
    const n = this.lista.length, k = this.lista.findIndex((q) => q.id === this.sel) + (que === 'antes' ? -1 : 1);
    if (!n || this.ocupada) return;
    this.sel = this.lista[(k + n) % n].id;
    this.pintarFicha();
  }
  mostrarFicha(si) {
    if (si && !this.abierta) this.antes = document.activeElement;
    this.abierta = si;
    this.pintarCapa();
    if (!si && !this.costado.matches && this.antes && this.antes.isConnected) this.antes.focus({ preventScroll: true });
  }
  cerrar() { this.mostrarFicha(false); this.alCerrar(); }
  pintarCapa() {
    const { capa, ficha, vitrina, letrero, precio } = this.ve, costado = this.costado.matches, q = this.de(this.sel), viva = !!q && (this.abierta || costado);
    capa.classList.toggle('abierta', this.abierta);
    if (costado) ficha.removeAttribute('role'); else ficha.setAttribute('role', 'dialog');
    ficha.setAttribute('aria-label', q ? q.nombre : 'Ficha');
    [...vitrina.children].forEach((b) => b.classList.toggle('marcado', viva && b.dataset.espacio === this.sel));
    this.caja.classList.toggle('con-ficha', viva);
    if (this.ocupada) return;
    this.caja.classList.toggle('vendiendo', viva);
    if (viva) { letrero.children[0].textContent = corta(q.nombre); letrero.children[1].textContent = String(q.n); precio.textContent = q.n + 'U'; }
  }
  // Lo que dice la pantalla azul mientras nadie toca nada.
  anunciar() {
    const u = this.lista.reduce((a, q) => a + q.n, 0), pocos = this.lista.filter((q) => ['poco', 'cero'].includes(estado(q))).length;
    const frases = ['TOCÁ UN PRODUCTO', u + (u === 1 ? ' UNIDAD' : ' UNIDADES') + ' ADENTRO', ...(pocos ? [pocos + ' POR REPONER'] : [])];
    this.frase = ((this.frase ?? 0) + 1) % frases.length;
    this.ve.toca.textContent = frases[this.frase];
  }
  // La ficha: de fondo, las mismas unidades formadas pero de cerca.
  async pintarFicha() {
    const q = this.de(this.sel);
    this.pintarCapa();
    if (!this.visible || !q) { if (!q) this.ve.contenido.innerHTML = ''; return; }
    this.llenar(q.id, this.ve.contenido);
    const s = estado(q), v = this.ve;
    v.etapas.style.backgroundPositionY = -({ poco: 3, cero: 1 }[s] ?? 2) * 600 + 'px';
    v.fila.setAttribute('aria-label', q.nombre + ', ' + unidades(q.n));
    const c = await grande(q.p);
    if (this.sel !== q.id) return;
    if (!c.tira) c.tira = hondo(c, 6, 0.12, '#2f62c8');
    const g = v.fila.getContext('2d'), ve = Math.min(q.n, 6);
    g.clearRect(0, 0, 240, 200);
    // Agotado: queda su silueta, como el lugar vacío que es.
    if (!ve) { g.globalAlpha = 0.3; g.drawImage(hondo(c, 2, 1, '#123a94'), 96, 0, 96, 72, 72, 95, 96, 72); g.globalAlpha = 1; return; }
    // Las de atrás quedan dentro de la vitrina; la de adelante se asoma.
    const corre = 72 + Math.min(16, (ve - 1) * 6);
    g.save();
    g.beginPath(); g.rect(64, 104, 113, 70); g.clip();
    for (let k = ve - 1; k > 0; k--) g.drawImage(c.tira, k * 96, 0, 96, 72, corre - 11 * k, 95 - 4 * k, 96, 72);
    g.restore();
    g.drawImage(c.tira, 0, 0, 96, 72, corre, 95, 96, 72);
  }

  // ---- Lo que sale y lo que entra ----
  espacio(id) { return [...this.ve.vitrina.children].find((b) => b.dataset.espacio === id); }
  // Mueve algo de 0 a 1 en "ms", a saltos de un cuadrito.
  mueve(ms, pinta) { return new Promise((fin) => { const t0 = performance.now(), paso = (t) => { const v = Math.min(1, (t - t0) / ms); pinta(v); v < 1 ? requestAnimationFrame(paso) : fin(); }; requestAnimationFrame(paso); }); }
  // Abre la animación: cierra la ficha, marca el espacio y deja escrito qué está pasando.
  async empieza(id, rotulo, cifra, lcd) {
    this.ocupada = true;
    const { letrero, precio, calle } = this.ve;
    if (!this.costado.matches) { this.mostrarFicha(false); await espera(sinMovimiento() ? 0 : 300); }
    const b = this.espacio(id);
    b.classList.add('marcado');
    this.caja.classList.add('vendiendo');
    letrero.children[0].textContent = rotulo; letrero.children[1].textContent = cifra; precio.textContent = lcd;
    if (calle.scrollHeight > calle.clientHeight + 4) calle.scrollTo({ top: Math.min(b.offsetTop / 3 * this.m.px, calle.scrollHeight), behavior: 'smooth' });
    return b;
  }
  termina() {
    this.ocupada = false;
    this.ve.puerta.classList.remove('abierta');
    this.medir();
    this.llenarEspacios();
    this.pintarFicha();
    this.pintarCapa();
  }
  // Salen "cuantas" unidades: el resorte gira, la fila avanza, la primera cae y aparece en la bandeja.
  async vender(id, cuantas, antes, { rotulo, cifra, lcd }) {
    const q = this.de(id), k = this.lista.indexOf(q);
    if (!q || k < 0 || !this.visible || !this.m || !this.hoja) return;
    const b = await this.empieza(id, rotulo, cifra, lcd), tira = await this.tira(q.p), dibujo = await chico(q.p), fondo = k % this.m.m % 3, { cae, sonido } = { cae: this.ve.vitrina.lastElementChild, sonido: this.ambiente.sonido }, quieto = sinMovimiento();
    const caja = this.ve.caido, d = caja.getContext('2d'), parejo = antes - cuantas, seña = (n) => estado({ ...q, n, comprado: 1 });
    cae.getContext('2d').clearRect(0, 0, 22, 26); cae.getContext('2d').drawImage(dibujo, 0, 0);
    d.clearRect(0, 0, 22, 26); d.drawImage(dibujo, 0, 0);
    // Los altos caen acostados en la bandeja.
    const talla = dibujo.talla || (dibujo.talla = mide(dibujo)), acostado = talla.alto > 20;
    Object.assign(caja.style, { top: (acostado ? 42 - 3 * talla.derecha : -27) + 'px', transform: acostado ? 'rotate(90deg)' : '' });
    const pinta = (n, mas) => this.pintarCarril(b.firstChild, fondo, tira, n, { seña: seña(n), ...mas });
    if (!quieto) for (let u = 0, n = antes; u < cuantas; u++, n--) {
      // Las primeras tres se ven caer una por una; el resto sale de corrido con la última.
      if (u === 2 && cuantas > 3) { n = parejo + 1; u = cuantas - 1; }
      const dura = u ? 260 : 430;
      sonido.girar(dura / 1000 + 0.06);
      await this.mueve(dura, (f) => pinta(n, { pasa: f }));
      const x = (k % this.m.m) * AN + 12 + LADO, y = Math.floor(k / this.m.m) * AL + REPISA - 26 + SUBE, hondura = this.m.r * AL - y;
      Object.assign(cae.style, { left: x * 3 + 'px', top: y * 3 + 'px' });
      cae.hidden = false;
      pinta(n - 1);
      this.mueve(300 + 60 * (this.m.r - Math.floor(k / this.m.m)), (f) => { cae.style.transform = `translateY(${Math.round(hondura * f * f) * 3}px)`; }).then(() => { cae.hidden = true; cae.style.transform = ''; sonido.golpe(); this.ve.puerta.classList.add('abierta'); });
      await espera(u < cuantas - 1 ? 180 : 620);
    }
    pinta(parejo);
    this.ve.puerta.classList.add('abierta');
    await espera(1500);
    this.termina();
  }
  // Entran "cuantas" unidades: cada una se posa detrás de las que ya había.
  async entrar(id, cuantas, antes, { rotulo, cifra, lcd }) {
    const q = this.de(id), k = this.lista.indexOf(q);
    if (!q || k < 0 || !this.visible || !this.m || !this.hoja) return;
    const b = await this.empieza(id, rotulo, cifra, lcd), tira = await this.tira(q.p), fondo = k % this.m.m % 3, seña = (n) => estado({ ...q, n, comprado: 1 });
    const pinta = (n, mas) => this.pintarCarril(b.firstChild, fondo, tira, n, { seña: seña(n), ...mas }), hasta = antes + cuantas;
    if (!sinMovimiento()) for (let n = antes + 1; n <= hasta && n <= VISIBLES; n++) {
      await this.mueve(190, (f) => pinta(n, { entra: n - 1, falta: (1 - f) ** 2 }));
      this.ambiente.sonido.golpe(0.45);
      await espera(50);
    }
    pinta(hasta);
    await espera(1500);
    this.termina();
  }
}
// Nombre en mayúsculas que entra en la pantalla azul: hasta tres renglones cortos.
function corta(s) { const t = s.toUpperCase(); return t.length > 24 ? t.slice(0, 23).trim() + '.' : t; }
// Cuántos cuadritos de alto ocupa un dibujo chico y hasta qué columna llega. Si no se puede leer (una foto de otra página), se toma por parado.
function mide(c) {
  let arriba = 26, derecha = 0;
  try { const d = c.getContext('2d').getImageData(0, 0, 22, 26).data; for (let i = 3; i < d.length; i += 4) if (d[i]) { arriba = Math.min(arriba, Math.floor(i / 88)); derecha = Math.max(derecha, (i >> 2) % 22); } } catch (e) { return { alto: 18, derecha: 18 }; }
  return { alto: 26 - arriba, derecha };
}
