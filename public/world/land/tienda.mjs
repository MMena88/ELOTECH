// La tienda de GUME Land: una vending machine en la calle. Se toca un producto, cae, y se abre su ficha.
import { FRUIT, SKU, money } from '../garden.mjs';
import { Ambiente } from './ambiente.mjs';
import { Y0, sinMovimiento } from './cielo.mjs';
import { Fuego, silueta } from './fuego.mjs';
import { ico } from './iconos.mjs';
import { EMISORAS } from './sonido.mjs';
import { CALCO, PUERTITA, Vida } from './vida.mjs';

const AQUI = new URL('.', import.meta.url).href;
// Lo que se lee de cada producto. El precio, la fruta y el cashback salen del catálogo de garden.mjs.
// "i" es su dibujo en las láminas; los que vienen en varios colores traen uno por color, y "color" es el que se muestra primero.
const PRODUCTOS = [
  { id: 'airpods', i: 0, texto: 'Audífonos inalámbricos con cancelación activa de ruido y modo Transparencia.', specs: ['Cancelación activa de ruido', 'Modo Transparencia', 'Audio espacial', 'Resistencia al sudor'] },
  { id: 'dji', i: 3, texto: 'Micrófonos inalámbricos compactos para grabar voces con tu cámara o celular.', specs: ['Micrófono inalámbrico', 'Diseño ultraligero', 'Estuche de carga'] },
  { id: 'timebox', i: 2, texto: 'Parlante Bluetooth de Divoom con una pantalla de píxeles que podés personalizar.', specs: ['Pantalla LED de 16\u00a0×\u00a016', 'Bluetooth', 'Animaciones y juegos', 'Reloj y alarmas'] },
  { id: 'watch', i: 1, texto: 'Reloj inteligente para registrar tus entrenamientos y recibir notificaciones del iPhone.', specs: ['Pantalla Retina', 'Monitoreo de actividad', 'Notificaciones', 'Resistencia al agua'] },
  { id: 'fire4k', i: 8, texto: 'Reproductor HDMI para ver contenido en 4K Ultra HD y buscar películas con Alexa.', specs: ['Resolución 4K Ultra HD', 'Control por voz con Alexa', 'Conexión Wi-Fi'] },
  { id: 'firehd', i: 7, texto: 'Reproductor HDMI para ver series y películas en HD, con control por voz de Alexa.', specs: ['Resolución HD', 'Control por voz con Alexa', 'Conexión Wi-Fi'] },
  { id: 'echotime', i: 9, texto: 'Despertador inteligente con Alexa y pantalla circular táctil con carátulas personalizables.', specs: ['Alexa integrada', 'Alarmas', 'Carátulas personalizables', 'Sonido ambiental'] },
  { id: 'spot', color: 1, texto: 'Despertador inteligente con Alexa para ver la hora, poner alarmas y escuchar música.', specs: ['Asistente Alexa', 'Música', 'Alarmas y recordatorios', 'Control del hogar'], colores: [['Negro', '#282a33', 4], ['Azul océano', '#3e95bc', 5], ['Blanco', '#e7e7e3', 6]] },
  { id: 'lentes', i: 25, texto: 'Lentes inteligentes Oho.', specs: ['Lentes inteligentes'] },
  { id: 'magsafe', i: 24, texto: 'Power bank magnético: se pega atrás del iPhone y lo carga sin cable.', specs: ['Se pega con imán', 'Carga sin cable', 'Para iPhone'] },
  { id: 'yeti', i: 26, texto: 'Micrófono para juegos, llamadas y transmisiones en vivo.', specs: ['Para juegos y streaming', 'Luces RGB', 'Conexión USB'] },
  { id: 'sway', color: 0, texto: 'Botella Owala de 887 ml con asa y boquilla para tomar con pajilla o directamente del pico.', specs: ['30 oz · 887 ml', 'Boquilla dos en uno', 'Tapa a prueba de fugas', 'Libre de BPA'], colores: [['Denim', '#207585', 10], ['Daybreak', '#f8decc', 11], ['Beach House', '#b4bdd1', 12], ['White', '#f2f1e9', 13], ['Dreamy Field', '#d9a3c7', 14]] },
  { id: 'slider20', color: 2, texto: 'Vaso térmico Owala de 591 ml con tapa deslizante y aislamiento de doble pared.', specs: ['20 oz · 591 ml', 'Acero inoxidable', 'Doble pared', 'Tapa deslizante'], colores: [['Rosado', '#dc899e', 20], ['Verde', '#6e8b7f', 21], ['Blanco', '#eeebe7', 22], ['Negro', '#282831', 23]] },
  { id: 'slider12', color: 2, texto: 'Vaso térmico Owala de 355 ml con tapa deslizante para llevar tu café frío o caliente.', specs: ['12 oz · 355 ml', 'Acero inoxidable', 'Doble pared', 'Tapa deslizante'], colores: [['Denim', '#176276', 15], ['Pink', '#e8a3b8', 16], ['Magenta', '#d40976', 17], ['Grey/Brown', '#935a3e', 18], ['Peach', '#ffba85', 19]] }
];
// Los espacios de la vitrina: producto, color, x, y, ancho, alto, dibujo (x, y) y luz (x, y).
// Los electrónicos van arriba y las Owala siempre abajo: un estante nuevo de electrónicos entra encima de las Owala, no al final.
const HUECOS = [
  ['airpods', null, 15, 0, 57, 78, -3, -15, 21, 66], ['dji', null, 72, 0, 57, 78, -6, -15, 18, 66], ['timebox', null, 129, 0, 57, 78, -3, -15, 21, 66], ['watch', null, 186, 0, 57, 78, -6, -15, 18, 66],
  ['echotime', null, 15, 78, 57, 90, -3, -3, 21, 78], ['fire4k', null, 72, 78, 57, 90, -6, -3, 18, 78], ['spot', 2, 129, 78, 57, 90, -3, -3, 21, 78], ['firehd', null, 186, 78, 57, 90, -6, -3, 18, 78],
  ['lentes', null, 15, 168, 57, 78, -3, -15, 21, 66], ['magsafe', null, 72, 168, 57, 78, -6, -15, 18, 66], ['yeti', null, 129, 168, 57, 78, -3, -15, 21, 66], ['spot', 1, 186, 168, 57, 78, -6, -15, 18, 66],
  ['sway', 0, 15, 246, 45, 93, -9, 0, 15, 81], ['sway', 1, 60, 246, 45, 93, -9, 0, 15, 81], ['sway', 4, 105, 246, 48, 93, -9, 0, 15, 81], ['slider20', 0, 153, 246, 45, 93, -12, 0, 12, 81], ['slider20', 3, 198, 246, 45, 93, -12, 0, 12, 81],
  ['slider12', 0, 15, 339, 45, 66, -9, -27, 15, 54], ['slider12', 1, 60, 339, 45, 66, -9, -27, 15, 54], ['slider12', 2, 105, 339, 48, 66, -9, -27, 15, 54], ['slider12', 3, 153, 339, 45, 66, -12, -27, 12, 54], ['slider12', 4, 198, 339, 45, 66, -12, -27, 12, 54]
];
// Los que caen acostados en la bandeja, y cuánto suben para quedar apoyados.
const ACOSTADOS = { sway: -6, slider20: -3, slider12: -6 };
// Sobre fondo claro, el nombre de cada fruta va en un tono oscuro que se lea.
const OSCURO = { fresa: '#b3282f', cereza: '#a81f30', uvas: '#6f35ba', mango: '#8c4c00', manzana: '#765100', pina: '#765100', pitahaya: '#a62573' };
const RAREZA = { 'Común': 'común', 'Poco común': 'poco común', Especial: 'especial', Raro: 'rara', 'Épica': 'épica', Legendaria: 'legendaria', 'Mítica': 'mítica' };

const precio = (p) => (p.price % 100 ? money(p.price) : '$' + p.price / 100);
const chico = (i) => `${-(i % 8) * 66}px ${-Math.floor(i / 8) * 78}px`;
const COSTADO = '(min-width: 1000px)';
// El dibujo chico de un producto, para la bolsa. Sin color elegido va el que se muestra primero.
export function miniatura(id, color = '') {
  const p = PRODUCTOS.find((q) => q.id === id), i = p.colores ? (p.colores.find(([n]) => n === color) || p.colores[p.color])[2] : p.i;
  return `<span class="mini" aria-hidden="true" style="background-position:${-(i % 8) * 44}px ${-Math.floor(i / 8) * 52}px"></span>`;
}

// Lo que el asistente sabe de cada producto, con el precio de hoy.
export const fichas = () => PRODUCTOS.map((p) => ({ id: p.id, nombre: SKU[p.id].name, marca: SKU[p.id].brand, clase: SKU[p.id].category, precio_c: SKU[p.id].price, precio: precio(SKU[p.id]), texto: p.texto, specs: p.specs, colores: p.colores ? p.colores.map(([n]) => n) : [] }));

// Un botón transparente encima de algo pintado en la calle, con un margen para el dedo.
const toque = (que, [x, y, w, h], m, nombre) => `<button type="button" class="toque" data-toque="${que}" aria-label="${nombre}" style="left:${(x - m) * 3}px;top:${(y - m) * 3}px;width:${(w + 2 * m) * 3}px;height:${(h + 2 * m) * 3}px"></button>`;
const calle = () => `<h1 class="oculto">Tienda GUME: elegí un producto de la máquina</h1>
<div class="calle"><div class="calle-alto"><div class="mundo">
<canvas class="escena" aria-hidden="true"></canvas>
<canvas class="fuego" aria-hidden="true"></canvas>
<div class="vitrina">${HUECOS.map(([id, tono, x, y, an, al, dx, dy, bx, by], k) => {
    const p = PRODUCTOS.find((q) => q.id === id), i = tono === null ? p.i : p.colores[tono][2];
    return `<button type="button" class="hueco" data-hueco="${k}" style="left:${x}px;top:${y}px;width:${an}px;height:${al}px"><span class="luz" style="left:${bx}px;top:${by}px"></span><span class="chicos" style="left:${dx}px;top:${dy}px;background-position:${chico(i)}"></span></button>`;
  }).join('')}</div>
<canvas class="fuego" aria-hidden="true"></canvas>
<div class="lcd" aria-hidden="true"><span class="hola">HOLA</span><span class="lcd-hora"></span><span class="lcd-precio"></span></div>
<p class="toca">TOCÁ UN PRODUCTO</p>
<div class="letrero" aria-live="polite"><span></span><b></b></div>
<div class="puerta"><img src="${AQUI}puerta.webp" alt=""><canvas class="fuego"></canvas><span class="chicos"></span><canvas class="fuego"></canvas><span class="cosa"></span></div>
<canvas class="escena" aria-hidden="true"></canvas>
${toque('golpe', CALCO, 3, 'Darle un golpe a la máquina')}${toque('teclado', PUERTITA, 3, 'Placa de la máquina')}${toque('radio', [0, 0, 38, 30], 0, 'Radio')}${toque('robot', [0, 0, 24, 25], 0, 'Asistente GUME: te ayudo a comprar')}<button type="button" class="toque" data-toque="gato" tabindex="-1" aria-hidden="true" hidden></button>
<div class="cartelito" role="status"></div>
<button type="button" class="globo" tabindex="-1" aria-hidden="true"><span><b></b></span><i></i></button>
<div class="suelo"></div>
</div></div></div>`;
const ficha = () => `<div class="ficha-capa">
<button type="button" class="velo" tabindex="-1" data-maq="cerrar" aria-label="Cerrar la ficha"></button>
<section class="ficha"><div class="marco"><div><div><div class="ficha-dentro">
<div class="estante"><div class="estante-cerca"><div class="etapas"></div><div class="producto" role="img"><canvas class="fuego"></canvas><div class="grandes"></div><div class="fotos"></div><canvas class="fuego"></canvas></div></div>
<button type="button" class="tecla antes" data-maq="antes" aria-label="Producto anterior">${ico('izq', 18)}</button><button type="button" class="tecla despues" data-maq="despues" aria-label="Producto siguiente">${ico('der', 18)}</button></div>
<div class="repisa"><div role="group" aria-label="Cómo ver el producto"><button type="button" class="opcion" data-maq="pixel">Pixel</button><button type="button" class="opcion" data-maq="foto">Foto</button></div><span class="precio"></span></div>
<div class="detalle"></div>
<div class="pie"><button type="button" class="agregar" data-maq="agregar"><span class="falta">${ico('bag', 18)}Agregar a mi bolsa</span><span class="listo">${ico('check', 18)}Agregado a tu bolsa</span></button></div>
<button type="button" class="tecla cerrar-ficha" data-maq="cerrar" aria-label="Cerrar la ficha">${ico('x')}</button>
</div></div></div></div></section>
</div>`;

export class Tienda {
  // caja: donde va la máquina; agregar(id, color): lo mete a la bolsa y devuelve si se pudo.
  // golpe: hay() dice si queda el de hoy y dar() lo gasta y cuenta qué cayó; alCaer: cuando cayó una semilla; teclado: abre el teclado escondido; asistente: abre el chat del robot.
  constructor({ caja, boton, parlante, panel, agregar, golpe, alCaer, teclado, asistente }) {
    Object.assign(this, { caja, meter: agregar, golpe, alCaer, abrirTeclado: teclado, abrirAsistente: asistente, sel: 'airpods', fase: 'quieta', abierta: false, foto: false, colores: {}, reloj: [], cosa: null, caliente: null, visto: [42, -40, 198, 250] });
    caja.innerHTML = calle() + ficha();
    const q = (s) => caja.querySelector(s);
    this.ve = { calle: q('.calle'), alto: q('.calle-alto'), mundo: q('.mundo'), huecos: [...caja.querySelectorAll('.hueco')], hora: q('.lcd-hora'), precio: q('.lcd-precio'), letrero: q('.letrero'), puerta: q('.puerta'), caido: q('.puerta .chicos'), capa: q('.ficha-capa'), ficha: q('.ficha'), etapas: q('.etapas'), producto: q('.producto'), grandes: q('.grandes'), fotos: q('.fotos'), detalle: q('.detalle'), cartel: q('.repisa .precio'), toca: q('.toca'), cosa: q('.cosa'), cartelito: q('.cartelito'), globo: q('.globo'), toques: Object.fromEntries([...caja.querySelectorAll('[data-toque]')].map((b) => [b.dataset.toque, b])) };
    const llamas = [...caja.querySelectorAll('.fuego')];
    this.fuegos = { hueco: new Fuego(llamas[0], llamas[1]), bandeja: new Fuego(llamas[2], llamas[3]), ficha: new Fuego(llamas[4], llamas[5], { arriba: 34, lado: 14, e: 2 }) };
    this.hojas = Object.fromEntries(['chicos', 'grandes'].map((n) => { const img = new Image(); img.onload = () => { img.lista = true; this.encender(); }; img.src = AQUI + n + '.webp'; return [n, img]; }));
    this.vida = new Vida({ ver: () => this.visto, llueve: () => this.ambiente.escena.tiempo.lluvia, ocupada: () => this.fase !== 'quieta' || this.cosa !== null, hayGolpe: () => !!this.golpe && this.golpe.hay(), emisora: () => this.ambiente.sonido.alAire, pulso: () => this.ambiente.sonido.pulso(), quieto: () => !this.ambiente.escena || this.ambiente.escena.quieto, repintar: () => { const e = this.ambiente && this.ambiente.escena; if (e && e.quieto) e.pintar(); } });
    const [fondo, frente] = caja.querySelectorAll('.escena');
    this.ambiente = new Ambiente({ calle: this.ve.calle, fondo, frente, boton, parlante, panel, vida: (g, capa, d) => this.vida.pintar(g, capa, d), cuadro: (dt, t) => this.cuadro(dt, t), alPintar: ({ reloj, claro }) => { this.ve.hora.textContent = reloj; if (claro !== this.claro) { this.claro = claro; this.pintarFicha(); } if (this.ve.toques) this.pintarRadio(); } });
    caja.addEventListener('click', (e) => {
      const hueco = e.target.closest('[data-hueco]'), b = e.target.closest('[data-maq]'), c = e.target.closest('[data-color]'), d = e.target.closest('[data-toque]');
      if (d) this.alTocar(d.dataset.toque);
      if (e.target.closest('.globo')) this.alTocar('robot');
      if (hueco) { const [id, tono] = HUECOS[hueco.dataset.hueco]; this.elegir(id, tono); }
      if (b) this.tocar(b.dataset.maq);
      if (c) { this.colores[this.sel] = +c.dataset.color; this.pintarFicha(); this.pintarMaquina(); caja.querySelector('[data-color][aria-pressed=true]').focus({ preventScroll: true }); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.abierta && !this.costado.matches && !document.querySelector('dialog[open]')) this.cerrar(); });
    this.costado = matchMedia(COSTADO);
    this.medir = this.medir.bind(this);
    addEventListener('resize', this.medir);
    this.costado.addEventListener('change', this.medir);
  }
  mostrar(si) {
    if (si === !!this.visible) return;
    this.visible = si;
    this.caja.hidden = !si;
    if (si) this.medir();
    else { if (this.fase !== 'quieta') { this.parar(); Object.assign(this, { fase: 'quieta', abierta: false }); } clearTimeout(this.tCosa); this.cosa = null; this.caja.classList.remove('hablando'); this.callarGlobo(); }
    this.ambiente.mostrar(si);
    if (si) this.pintarTodo();
  }
  // La máquina entra entera, con la ciudad asomando arriba, y cada píxel del dibujo cae en píxeles completos de la pantalla.
  medir() {
    if (!this.visible) return;
    const { calle, alto, mundo, capa } = this.ve, costado = this.costado.matches, ancho = calle.clientWidth;
    let techo;
    this.ambiente.armar(innerWidth <= 560);
    if (costado) {
      mundo.style.transform = alto.style.minHeight = '';
      techo = Math.round((calle.getBoundingClientRect().top - mundo.getBoundingClientRect().top) / 3 + 190) + Y0;
    } else {
      const libre = calle.clientHeight, paso = Math.max(2, devicePixelRatio || 1);
      const px = Math.max(2, Math.floor(Math.min(libre / 266, ancho / 134) * paso + 0.02) / paso), zoom = Math.min(4, px) / 3;
      const pantalla = innerHeight, corto = pantalla < 720, vitrina = corto ? Math.max(177, Math.min(236, pantalla - 460)) : 264;
      mundo.style.transform = `scale(${zoom})`;
      alto.style.minHeight = Math.round(735 * zoom) + 'px';
      techo = Math.round(250 - Math.max(libre, 735 * zoom) / zoom / 3);
      for (const [k, v] of [['--vitrina', vitrina + 'px'], ['--escala', corto ? vitrina / 236 : 1], ['--baja', corto ? '-24px' : '0px']]) capa.style.setProperty(k, v);
      this.corto = corto;
      capa.classList.toggle('corta', corto);
    }
    this.ambiente.ponerTecho(techo);
    // Qué parte del dibujo queda a la vista: por ahí pasea el gato y ahí se pone el radio.
    const m = mundo.getBoundingClientRect(), c = calle.getBoundingClientRect(), u = m.width / 250, arriba = costado ? this.caja.getBoundingClientRect().top : c.top;
    const derecha = costado ? Math.min(innerWidth, capa.getBoundingClientRect().left - 6) : c.right, abajo = Math.min(innerHeight, costado ? this.caja.getBoundingClientRect().bottom : c.bottom);
    this.visto = [((costado ? 0 : c.left) - m.left) / u, (arriba - m.top) / u, (derecha - m.left) / u, (abajo - m.top) / u];
    const r = this.vida.lugar(), b = this.ve.toques.radio.style;
    b.left = r.x * 3 + 'px'; b.top = (r.y + 2) * 3 + 'px'; b.height = '84px';
    Object.assign(this.ve.cartelito.style, { left: (r.x + 19) * 3 + 'px', top: (r.y - 2) * 3 + 'px' });
    const o = this.vida.lugarDelRobot();
    Object.assign(this.ve.toques.robot.style, { left: (o.x - 2) * 3 + 'px', top: (o.pie - 23) * 3 + 'px' });
    Object.assign(this.ve.globo.style, { left: (o.x + 10) * 3 + 'px', top: (o.pie - 24) * 3 + 'px' });
    this.pintarFicha();
  }

  // ---- Lo que vive en la calle ----
  // En cada cuadro de la calle: el gato y el radio se mueven, y el fuego cambia unas trece veces por segundo.
  cuadro(dt, t) {
    this.vida.pasar(dt);
    if (t - (this.ultima || 0) >= 0.075 || t < this.ultima) { this.ultima = t; for (const k in this.fuegos) if (this.fuegos[k].prendido) this.fuegos[k].pintar(t); }
    const g = this.vida.gato.caja(), b = this.ve.toques.gato;
    if (b.hidden === !!g) b.hidden = !g;
    if (g) Object.assign(b.style, { left: g[0] * 3 + 'px', top: g[1] * 3 + 'px', width: g[2] * 3 + 'px', height: g[3] * 3 + 'px' });
    // La pantalla de la máquina avisa cada tanto que queda un golpe.
    const pide = Math.floor(t / 7) % 3 === 1 && this.golpe && this.golpe.hay(), texto = pide ? '¡DAME UN GOLPE!' : 'TOCÁ UN PRODUCTO';
    if (this.ve.toca.textContent !== texto) this.ve.toca.textContent = texto;
  }
  alTocar(que) {
    const { gato } = this.vida, { sonido } = this.ambiente;
    if (que === 'gato') { const r = gato.tocar(); if (r) sonido.ruido(r); }
    if (que === 'radio') this.girarRadio();
    if (que === 'golpe') this.golpear();
    if (que === 'robot') { this.callarGlobo(); this.vida.robot.poner('feliz', 1.2); this.vida.q.repintar(); sonido.ruido('bip'); this.ambiente.abrir(false); setTimeout(() => this.abrirAsistente(), sinMovimiento() ? 0 : 320); }
    if (que === 'teclado') { this.vida.abierta = true; this.vida.q.repintar(); sonido.ruido('puerta'); this.ambiente.abrir(false); setTimeout(() => this.abrirTeclado(), sinMovimiento() ? 0 : 260); }
  }
  cerrarTeclado() { this.vida.abierta = false; this.vida.q.repintar(); this.ve.toques.teclado.focus({ preventScroll: true }); }
  // El robot se ofrece a ayudar: un globito por un momento. No habla encima de una ficha ni de otra ventana.
  ofrecer(texto, segundos) {
    if (!this.visible || this.abierta && !this.costado.matches || this.fase !== 'quieta' && !this.costado.matches || document.querySelector('dialog[open]')) return false;
    const { globo } = this.ve, { robot } = this.vida;
    globo.querySelector('b').textContent = texto;
    globo.classList.add('sale');
    robot.poner(/^¿/.test(texto) ? 'pregunta' : 'habla', segundos); this.vida.q.repintar();
    clearTimeout(this.tGlobo);
    this.tGlobo = setTimeout(() => this.callarGlobo(), segundos * 1000);
    return true;
  }
  callarGlobo() { clearTimeout(this.tGlobo); if (!this.ve.globo.classList.contains('sale')) return; this.ve.globo.classList.remove('sale'); this.vida.robot.poner('espera'); this.vida.q.repintar(); }
  // Cada toque pasa a la emisora que sigue; después de la última se apaga.
  girarRadio() {
    // Si todo estaba en silencio, vuelve a la emisora en que se quedó.
    const { sonido } = this.ambiente, k = sonido.alAire < 0 ? Math.max(0, sonido.emisora) : sonido.emisora + 1 < EMISORAS.length ? sonido.emisora + 1 : -1;
    sonido.sintonizar(k);
    const c = this.ve.cartelito;
    c.innerHTML = k < 0 ? 'Apagado' : `${EMISORAS[k].nombre}<b>${EMISORAS[k].dial}</b>`;
    c.classList.add('sale');
    clearTimeout(this.tCartel);
    this.tCartel = setTimeout(() => c.classList.remove('sale'), 2400);
    this.pintarRadio();
    this.vida.q.repintar();
  }
  pintarRadio() { const k = this.ambiente ? this.ambiente.sonido.alAire : -1, b = this.ve.toques.radio, n = k < 0 ? 'Prender el radio' : `Radio: ${EMISORAS[k].nombre} ${EMISORAS[k].dial}. Cambiar de emisora`; if (b.getAttribute('aria-label') !== n) b.setAttribute('aria-label', n); }
  // Lo que dice la pantalla azul por un momento.
  decir(a, b, ms) {
    this.ve.letrero.children[0].textContent = a; this.ve.letrero.children[1].textContent = b;
    this.ve.letrero.dataset.dice = !b ? 'grito' : b.length < 8 ? 'precio' : '';
    this.caja.classList.add('hablando');
    clearTimeout(this.tDice);
    this.tDice = setTimeout(() => { this.caja.classList.remove('hablando'); this.pintarMaquina(); }, ms);
  }
  // Algo cae en la bandeja: 0 semilla, 1 hoja, 2 tuerca, 3 cupón.
  soltar(i, ms) {
    this.cosa = i;
    this.ve.cosa.style.backgroundPositionX = -66 * i + 'px';
    this.ve.cosa.classList.remove('cae'); void this.ve.cosa.offsetWidth; this.ve.cosa.classList.add('cae');
    this.ambiente.sonido.ruido('cae');
    this.pintarMaquina();
    clearTimeout(this.tCosa);
    this.tCosa = setTimeout(() => { this.cosa = null; this.pintarMaquina(); }, ms);
  }
  // El golpe del día. La máquina tiembla siempre; lo que cae se decide una sola vez por día.
  async golpear() {
    if (this.pegando) return;
    this.pegando = true;
    const { sonido } = this.ambiente, hay = this.golpe.hay(), { mundo } = this.ve, espera = (ms) => new Promise((r) => setTimeout(r, ms));
    this.parar();
    if (this.fase !== 'quieta') this.poner('quieta');
    this.ambiente.abrir(false);
    this.vida.impacto = 0; this.vida.gato.asustar(); this.vida.q.repintar();
    sonido.ruido('golpe'); sonido.trabar();
    try { navigator.vibrate && navigator.vibrate(35); } catch (e) {}
    mundo.classList.remove('tiembla'); void mundo.offsetWidth; mundo.classList.add('tiembla');
    if (!hay) { this.decir('YA ME PEGASTE HOY', 'MAÑANA OTRO', 2600); await espera(700); this.pegando = false; return; }
    this.decir('¡AUCH!', '', 1600);
    let r;
    try { [r] = await Promise.all([this.golpe.dar(), espera(950)]); } catch (e) { r = { falla: e.message }; }
    if (r.falla) this.decir('SE TRABÓ', 'PROBÁ DE NUEVO', 2600);
    else if (r.cayo) { this.soltar(0, 5200); this.decir('¡CAYÓ UNA SEMILLA!', 'SEMBRALA', 4200); sonido.ruido('premio'); await espera(1500); if (this.visible) this.alCaer(r); }
    else { const k = Math.random() < 0.5 ? 1 : 2; this.soltar(k, 3600); this.decir(k === 1 ? 'SOLO CAYÓ UNA HOJA' : 'SOLO CAYÓ UNA TUERCA', 'MAÑANA OTRO', 3600); }
    this.vida.q.repintar();
    this.pegando = false;
  }
  // Cuando se pone un código, cae su cupón y la pantalla lo celebra.
  celebrar(texto) { this.parar(); if (this.fase !== 'quieta') this.poner('quieta'); this.soltar(3, 6000); this.decir('CÓDIGO PUESTO', texto, 6000); }

  // ---- El fuego del más vendido ----
  calentar(id) { this.caliente = id; this.pintarTodo(); }
  encender() {
    const p = PRODUCTOS.find((q) => q.id === this.caliente), { chicos, grandes } = this.hojas, f = this.fuegos, activo = (k, si) => { const antes = f[k].prendido; f[k].prendido = si; if (antes && !si) f[k].limpiar(); else if (si && !antes) f[k].pintar(this.ultima || 0); };
    if (!p || !chicos.lista || !this.visible) return Object.keys(f).forEach((k) => activo(k, false));
    const k = HUECOS.findIndex(([id]) => id === p.id), [, tono, x, y, , , dx, dy] = HUECOS[k], i = tono === null ? p.i : p.colores[tono][2], suyo = this.sel === p.id, j = this.dibujo(p), acostado = p.id in ACOSTADOS;
    const arma = (cual, img, n, w, h, porFila, gira, pone) => { const sello = img.src + n + gira; if (f[cual].sello === sello) return; f[cual].sello = sello; f[cual].poner(silueta(img, n % porFila * w, Math.floor(n / porFila) * h, w, h, gira)); [f[cual].atras, f[cual].frente].forEach((c) => Object.assign(c.style, pone, { width: f[cual].W * 3 + 'px', height: f[cual].H * 3 + 'px' })); };
    arma('hueco', chicos, i, 22, 26, 8, false, { left: 243 + x + dx - 15 + 'px', top: 63 + y + dy - 54 + 'px' });
    activo('hueco', !(this.fase !== 'quieta' && this.fase !== 'marca' && suyo && this.espacio(p) === k));
    if (suyo) arma('bandeja', chicos, j, 22, 26, 8, acostado, acostado ? { left: 66 - 6 - 15 + 'px', top: ACOSTADOS[p.id] + 6 - 54 + 'px' } : { left: 66 - 15 + 'px', top: -27 - 54 + 'px' });
    activo('bandeja', suyo && (this.fase === 'llega' || this.fase === 'lista'));
    if (suyo && grandes.lista) arma('ficha', grandes, j, 96, 72, 6, false, { left: -42 + 'px', top: -102 + 'px' });
    activo('ficha', suyo && grandes.lista && !this.foto);
  }

  // ---- Lo que pasa al tocar ----
  luego(ms, hacer) { this.reloj.push(setTimeout(hacer, ms)); }
  parar() { this.reloj.forEach(clearTimeout); this.reloj = []; }
  poner(fase) { this.fase = fase; this.pintarMaquina(); }
  elegir(id, tono) {
    this.parar();
    this.ambiente.abrir(false);
    this.callarGlobo();
    this.sel = id;
    if (tono !== null) this.colores[id] = tono;
    if (!this.costado.matches) this.foto = false;
    this.caja.classList.remove('agregado');
    this.pintarFicha();
    if (sinMovimiento()) { this.poner('lista'); return this.mostrarFicha(true); }
    this.poner('marca');
    this.luego(320, () => this.poner('cae'));
    this.luego(780, () => this.poner('llega'));
    this.luego(1180, () => { this.poner('lista'); this.mostrarFicha(true); this.volver(); });
  }
  // En computadora la ficha no se cierra: al rato el producto vuelve solo a su lugar.
  volver() { if (this.costado.matches) this.luego(12000, () => this.poner('quieta')); }
  tocar(que) {
    if (que === 'cerrar') this.cerrar();
    if (que === 'antes' || que === 'despues') {
      const n = PRODUCTOS.length, k = PRODUCTOS.findIndex((p) => p.id === this.sel) + (que === 'antes' ? -1 : 1);
      this.parar();
      this.sel = PRODUCTOS[(k + n) % n].id;
      this.foto = false;
      this.caja.classList.remove('agregado');
      this.pintarFicha();
      this.poner('lista');
      this.volver();
    }
    if (que === 'pixel' || que === 'foto') { this.foto = que === 'foto'; this.pintarFicha(); }
    if (que === 'agregar') this.agregar();
  }
  mostrarFicha(si) {
    if (si && !this.abierta) this.antes = document.activeElement;
    this.abierta = si;
    this.pintarCapa();
    if (this.costado.matches) return;
    if (si) this.ve.detalle.scrollTop = 0;
    else if (this.antes && this.antes.isConnected) this.antes.focus({ preventScroll: true });
  }
  // Para el paseo del asistente: abre la ficha del más vendido sin que caiga nada, y después la guarda.
  muestra(si) {
    this.parar();
    if (this.fase !== 'quieta') this.poner('quieta');
    if (si) { this.sel = this.caliente || this.sel; this.foto = false; this.pintarFicha(); this.pintarMaquina(); }
    if (!this.costado.matches) this.mostrarFicha(si);
  }
  cerrar() {
    this.parar();
    this.mostrarFicha(false);
    this.luego(340, () => this.poner('quieta'));
  }
  agregar() {
    const p = this.producto();
    if (!this.meter(p.id, p.colores ? p.colores[this.tono(p)][0] : '')) return;
    this.caja.classList.add('agregado');
    clearTimeout(this.tAgregado);
    this.tAgregado = setTimeout(() => this.caja.classList.remove('agregado'), 1600);
  }
  producto() { return PRODUCTOS.find((p) => p.id === this.sel); }
  tono(p) { return this.colores[p.id] ?? p.color; }
  dibujo(p) { return p.colores ? p.colores[this.tono(p)][2] : p.i; }
  // El espacio que se vacía: el de ese color o, si ese color no está en la vitrina, el primero del producto.
  espacio(p) {
    const suyos = HUECOS.map((h, k) => k).filter((k) => HUECOS[k][0] === p.id);
    return suyos.find((k) => HUECOS[k][1] === this.tono(p)) ?? suyos[0];
  }

  // ---- Pintura ----
  // También la llama la página cuando cambian los precios del catálogo.
  pintarTodo() {
    this.ve.huecos.forEach((b, k) => { const [id, tono] = HUECOS[k], p = PRODUCTOS.find((q) => q.id === id); b.setAttribute('aria-label', SKU[id].name + (tono === null ? '' : ', ' + p.colores[tono][0]) + ', ' + precio(SKU[id]) + (id === this.caliente ? ', el más vendido' : '')); });
    this.pintarMaquina();
    this.pintarFicha();
    this.pintarCapa();
  }
  pintarMaquina() {
    const p = this.producto(), activo = this.fase !== 'quieta', vacio = this.espacio(p), v = this.ve, acostado = p.id in ACOSTADOS;
    v.huecos.forEach((b, k) => { b.dataset.fase = activo && k === vacio ? this.fase : ''; });
    this.caja.classList.toggle('vendiendo', activo);
    v.precio.textContent = activo ? precio(SKU[p.id]) : '';
    if (activo) { v.letrero.children[0].textContent = SKU[p.id].name.toUpperCase(); v.letrero.children[1].textContent = precio(SKU[p.id]); }
    if (activo) this.caja.classList.remove('hablando');
    v.puerta.classList.toggle('abierta', this.cosa !== null || this.fase === 'llega' || this.fase === 'lista');
    v.puerta.classList.toggle('con-cosa', this.cosa !== null);
    Object.assign(v.caido.style, { backgroundPosition: chico(this.dibujo(p)), top: (acostado ? ACOSTADOS[p.id] : -27) + 'px', transform: acostado ? 'rotate(90deg)' : '' });
    this.encender();
  }
  pintarCapa() {
    const { capa, ficha } = this.ve, costado = this.costado.matches;
    capa.classList.toggle('abierta', this.abierta);
    ficha.setAttribute('aria-label', SKU[this.sel].name);
    if (costado) ficha.removeAttribute('role'); else ficha.setAttribute('role', 'dialog');
  }
  pintarFicha() {
    if (!this.visible) return;
    const p = this.producto(), s = SKU[p.id], f = FRUIT[s.fruit], v = this.ve, i = this.dibujo(p), tono = p.colores && p.colores[this.tono(p)], donde = `${-(i % 6) * 288}px ${-Math.floor(i / 6) * 216}px`;
    if (p.sinFoto) this.foto = false;
    v.cartel.textContent = precio(s);
    v.grandes.style.backgroundPosition = v.fotos.style.backgroundPosition = donde;
    v.producto.setAttribute('aria-label', s.name + (tono ? ', ' + tono[0] : ''));
    v.producto.classList.toggle('en-foto', this.foto);
    if (this.foto) v.producto.classList.add('con-foto');
    // Cada fruta tiene su vitrina. Sin fila de colores sobra alto: ahí va la versión más alta.
    v.etapas.style.backgroundPositionY = -(f.art + (!p.colores && (this.costado.matches || !this.corto) ? 7 : 0)) * 600 + 'px';
    for (const b of this.caja.querySelectorAll('.repisa [data-maq]')) { b.setAttribute('aria-pressed', (b.dataset.maq === 'foto') === this.foto); if (b.dataset.maq === 'foto') b.hidden = !!p.sinFoto; }
    v.detalle.innerHTML = `<div><p class="de">${s.brand} · ${s.category}${p.id === this.caliente ? `<span class="mas-vendido">${ico('fuego', 14)}El más vendido</span>` : ''}</p><h2>${s.name}</h2></div>
<ul class="specs" aria-label="Especificaciones">${p.specs.map((t) => `<li>${ico('check', 13)}<span>${t}</span></li>`).join('')}</ul>
<p class="texto">${p.texto}</p>
${tono ? `<div class="tonos"><p>Color<br><b>${tono[0]}</b></p><div role="group" aria-label="Elegí tu color">${p.colores.map(([n, c], k) => `<button type="button" data-color="${k}" aria-label="${n}" aria-pressed="${k === this.tono(p)}"><span><i style="background:${c}"></i></span></button>`).join('')}</div></div>` : ''}
<div class="semilla"><span class="frutas" aria-hidden="true" style="background-position:${-f.art * 54}px 0"></span><div><p class="uno"><span style="color:${this.claro ? OSCURO[s.fruit] : f.color}">${f.name}</span><span class="premio">${ico('coin', 15)}${money(s.cash)}</span></p><p class="dos"><span>Semilla ${RAREZA[f.rarity]} · ${f.days} días</span><span>al cosechar</span></p></div></div>`;
    this.pintarCapa();
    this.encender();
  }
}
