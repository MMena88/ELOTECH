// La tienda de GUME Land: una vending machine en la calle. Se toca un producto, cae, y se abre su ficha.
import { FRUIT, SKU, money } from '../garden.mjs';
import { Ambiente } from './ambiente.mjs';
import { Y0, sinMovimiento } from './cielo.mjs';
import { ico } from './iconos.mjs';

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
  { id: 'sway', color: 0, texto: 'Botella Owala de 887 ml con asa y boquilla para tomar con pajilla o directamente del pico.', specs: ['30 oz · 887 ml', 'Boquilla dos en uno', 'Tapa a prueba de fugas', 'Libre de BPA'], colores: [['Denim', '#207585', 10], ['Daybreak', '#f8decc', 11], ['Beach House', '#b4bdd1', 12], ['White', '#f2f1e9', 13], ['Dreamy Field', '#d9a3c7', 14]] },
  { id: 'slider20', color: 2, texto: 'Vaso térmico Owala de 591 ml con tapa deslizante y aislamiento de doble pared.', specs: ['20 oz · 591 ml', 'Acero inoxidable', 'Doble pared', 'Tapa deslizante'], colores: [['Rosado', '#dc899e', 20], ['Verde', '#6e8b7f', 21], ['Blanco', '#eeebe7', 22], ['Negro', '#282831', 23]] },
  { id: 'slider12', color: 2, texto: 'Vaso térmico Owala de 355 ml con tapa deslizante para llevar tu café frío o caliente.', specs: ['12 oz · 355 ml', 'Acero inoxidable', 'Doble pared', 'Tapa deslizante'], colores: [['Denim', '#176276', 15], ['Pink', '#e8a3b8', 16], ['Magenta', '#d40976', 17], ['Grey/Brown', '#935a3e', 18], ['Peach', '#ffba85', 19]] }
];
// Los espacios de la vitrina: producto, color, x, y, ancho, alto, dibujo (x, y) y luz (x, y).
const HUECOS = [
  ['airpods', null, 15, 0, 57, 78, -3, -15, 21, 66], ['dji', null, 72, 0, 57, 78, -6, -15, 18, 66], ['timebox', null, 129, 0, 57, 78, -3, -15, 21, 66], ['watch', null, 186, 0, 57, 78, -6, -15, 18, 66],
  ['echotime', null, 15, 78, 57, 90, -3, -3, 21, 78], ['fire4k', null, 72, 78, 57, 90, -6, -3, 18, 78], ['spot', 2, 129, 78, 57, 90, -3, -3, 21, 78], ['firehd', null, 186, 78, 57, 90, -6, -3, 18, 78],
  ['sway', 0, 15, 168, 45, 93, -9, 0, 15, 81], ['sway', 1, 60, 168, 45, 93, -9, 0, 15, 81], ['sway', 4, 105, 168, 48, 93, -9, 0, 15, 81], ['slider20', 0, 153, 168, 45, 93, -12, 0, 12, 81], ['slider20', 3, 198, 168, 45, 93, -12, 0, 12, 81],
  ['slider12', 0, 15, 261, 45, 66, -9, -27, 15, 54], ['slider12', 1, 60, 261, 45, 66, -9, -27, 15, 54], ['slider12', 2, 105, 261, 48, 66, -9, -27, 15, 54], ['slider12', 3, 153, 261, 45, 66, -12, -27, 12, 54], ['slider12', 4, 198, 261, 45, 66, -12, -27, 12, 54]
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

const calle = () => `<h1 class="oculto">Tienda GUME: elegí un producto de la máquina</h1>
<div class="calle"><div class="calle-alto"><div class="mundo">
<canvas class="escena" aria-hidden="true"></canvas>
<div class="vitrina">${HUECOS.map(([id, tono, x, y, an, al, dx, dy, bx, by], k) => {
    const p = PRODUCTOS.find((q) => q.id === id), i = tono === null ? p.i : p.colores[tono][2];
    return `<button type="button" class="hueco" data-hueco="${k}" style="left:${x}px;top:${y}px;width:${an}px;height:${al}px"><span class="luz" style="left:${bx}px;top:${by}px"></span><span class="chicos" style="left:${dx}px;top:${dy}px;background-position:${chico(i)}"></span></button>`;
  }).join('')}</div>
<div class="lcd" aria-hidden="true"><span class="hola">HOLA</span><span class="lcd-hora"></span><span class="lcd-precio"></span></div>
<p class="toca">TOCÁ UN PRODUCTO</p>
<div class="letrero" aria-live="polite"><span></span><b></b></div>
<div class="puerta"><img src="${AQUI}puerta.webp" alt=""><span class="chicos"></span></div>
<canvas class="escena" aria-hidden="true"></canvas>
<div class="suelo"></div>
</div></div></div>`;
const ficha = () => `<div class="ficha-capa">
<button type="button" class="velo" tabindex="-1" data-maq="cerrar" aria-label="Cerrar la ficha"></button>
<section class="ficha"><div class="marco"><div><div><div class="ficha-dentro">
<div class="estante"><div class="estante-cerca"><div class="etapas"></div><div class="producto" role="img"><div class="grandes"></div><div class="fotos"></div></div></div>
<button type="button" class="tecla antes" data-maq="antes" aria-label="Producto anterior">${ico('izq', 18)}</button><button type="button" class="tecla despues" data-maq="despues" aria-label="Producto siguiente">${ico('der', 18)}</button></div>
<div class="repisa"><div role="group" aria-label="Cómo ver el producto"><button type="button" class="opcion" data-maq="pixel">Pixel</button><button type="button" class="opcion" data-maq="foto">Foto</button></div><span class="precio"></span></div>
<div class="detalle"></div>
<div class="pie"><button type="button" class="agregar" data-maq="agregar"><span class="falta">${ico('bag', 18)}Agregar a mi bolsa</span><span class="listo">${ico('check', 18)}Agregado a tu bolsa</span></button></div>
<button type="button" class="tecla cerrar-ficha" data-maq="cerrar" aria-label="Cerrar la ficha">${ico('x')}</button>
</div></div></div></div></section>
</div>`;

export class Tienda {
  // caja: donde va la máquina; nav: la barra de abajo en celular; agregar(id, color): lo mete a la bolsa y devuelve si se pudo.
  constructor({ caja, nav, boton, parlante, panel, agregar }) {
    Object.assign(this, { caja, nav, meter: agregar, sel: 'airpods', fase: 'quieta', abierta: false, foto: false, colores: {}, reloj: [] });
    caja.innerHTML = calle() + ficha();
    const q = (s) => caja.querySelector(s);
    this.ve = { calle: q('.calle'), alto: q('.calle-alto'), mundo: q('.mundo'), huecos: [...caja.querySelectorAll('.hueco')], hora: q('.lcd-hora'), precio: q('.lcd-precio'), letrero: q('.letrero'), puerta: q('.puerta'), caido: q('.puerta .chicos'), capa: q('.ficha-capa'), ficha: q('.ficha'), etapas: q('.etapas'), producto: q('.producto'), grandes: q('.grandes'), fotos: q('.fotos'), detalle: q('.detalle'), cartel: q('.repisa .precio') };
    const [fondo, frente] = caja.querySelectorAll('.escena');
    this.ambiente = new Ambiente({ calle: this.ve.calle, fondo, frente, boton, parlante, panel, alPintar: ({ reloj, claro }) => { this.ve.hora.textContent = reloj; if (claro !== this.claro) { this.claro = claro; this.pintarFicha(); } } });
    caja.addEventListener('click', (e) => {
      const hueco = e.target.closest('[data-hueco]'), b = e.target.closest('[data-maq]'), c = e.target.closest('[data-color]');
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
    else if (this.fase !== 'quieta') { this.parar(); Object.assign(this, { fase: 'quieta', abierta: false }); }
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
    this.pintarFicha();
  }

  // ---- Lo que pasa al tocar ----
  luego(ms, hacer) { this.reloj.push(setTimeout(hacer, ms)); }
  parar() { this.reloj.forEach(clearTimeout); this.reloj = []; }
  poner(fase) { this.fase = fase; this.pintarMaquina(); }
  elegir(id, tono) {
    this.parar();
    this.ambiente.abrir(false);
    this.sel = id;
    if (tono !== null) this.colores[id] = tono;
    if (!this.costado.matches) this.foto = false;
    this.caja.classList.remove('agregado');
    this.pintarFicha();
    if (sinMovimiento()) { this.poner('lista'); return this.mostrarFicha(true); }
    this.poner('marca');
    this.luego(320, () => this.poner('cae'));
    this.luego(780, () => this.poner('llega'));
    this.luego(1180, () => { this.poner('lista'); this.mostrarFicha(true); });
  }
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
    this.ve.huecos.forEach((b, k) => { const [id, tono] = HUECOS[k], p = PRODUCTOS.find((q) => q.id === id); b.setAttribute('aria-label', SKU[id].name + (tono === null ? '' : ', ' + p.colores[tono][0]) + ', ' + precio(SKU[id])); });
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
    v.puerta.classList.toggle('abierta', this.fase === 'llega' || this.fase === 'lista');
    Object.assign(v.caido.style, { backgroundPosition: chico(this.dibujo(p)), top: (acostado ? ACOSTADOS[p.id] : -27) + 'px', transform: acostado ? 'rotate(90deg)' : '' });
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
    v.cartel.textContent = precio(s);
    v.grandes.style.backgroundPosition = v.fotos.style.backgroundPosition = donde;
    v.producto.setAttribute('aria-label', s.name + (tono ? ', ' + tono[0] : ''));
    v.producto.classList.toggle('en-foto', this.foto);
    if (this.foto) v.producto.classList.add('con-foto');
    // Cada fruta tiene su vitrina. Sin fila de colores sobra alto: ahí va la versión más alta.
    v.etapas.style.backgroundPositionY = -(f.art + (!p.colores && (this.costado.matches || !this.corto) ? 7 : 0)) * 600 + 'px';
    for (const b of this.caja.querySelectorAll('.repisa [data-maq]')) b.setAttribute('aria-pressed', (b.dataset.maq === 'foto') === this.foto);
    v.detalle.innerHTML = `<div><p class="de">${s.brand} · ${s.category}</p><h2>${s.name}</h2></div>
<ul class="specs" aria-label="Especificaciones">${p.specs.map((t) => `<li>${ico('check', 13)}<span>${t}</span></li>`).join('')}</ul>
<p class="texto">${p.texto}</p>
${tono ? `<div class="tonos"><p>Color<br><b>${tono[0]}</b></p><div role="group" aria-label="Elegí tu color">${p.colores.map(([n, c], k) => `<button type="button" data-color="${k}" aria-label="${n}" aria-pressed="${k === this.tono(p)}"><span><i style="background:${c}"></i></span></button>`).join('')}</div></div>` : ''}
<div class="semilla"><span class="frutas" aria-hidden="true" style="background-position:${-f.art * 54}px 0"></span><div><p class="uno"><span style="color:${this.claro ? OSCURO[s.fruit] : f.color}">${f.name}</span><span class="premio">${ico('coin', 15)}${money(s.cash)}</span></p><p class="dos"><span>Semilla ${RAREZA[f.rarity]} · ${f.days} días</span><span>al cosechar</span></p></div></div>`;
    this.pintarCapa();
  }
}
