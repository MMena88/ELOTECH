// El cielo, el callejón y el clima de GUME Land, con la máquina del inventario puesta en la calle.
// Todo el fondo se pinta en dos lienzos del mismo tamaño que el dibujo, un punto por píxel: uno detrás de los productos y otro delante.
const DIBUJOS = new URL('./arte/', import.meta.url).href;
// El lienzo empieza arriba en la fila -190 del dibujo y mide 440 filas.
export const Y0 = -190, ALTO = 440;

// La máquina del inventario, en cuadritos del dibujo. Cada espacio mide 34 por 58; alrededor va el mueble, que se arma con las piezas de su lámina:
// cabeza, un tramo por repisa y pie, primero para cuatro espacios a lo ancho y después para seis.
export const ESPACIO = [34, 58], MARCO = [26, 12, 11, 63];
export const medidas = (m, r) => ({ ancho: MARCO[0] + m * 34 + MARCO[2], alto: MARCO[1] + r * 58 + MARCO[3] });
const PIEZA = { 4: [0, 177], 6: [177, 245] };

// Cada clima: nubes, cuánto oscurece, cuánta agua cae, neblina, rayos, y qué tanto suenan la ciudad y el viento; cuántos segundos dura y qué suele venir después.
export const CLIMAS = {
  despejado: { nombre: 'Despejado', nubes: 0, sombra: [0, 0], lluvia: [0, 0], niebla: 0, rayos: 0, ciudad: 0.11, viento: 0.05, dura: [70, 170], sigue: { nublado: 6, lluvia: 2, neblina: 2 } },
  nublado: { nombre: 'Nublado', nubes: 1, sombra: [0.16, 0.42], lluvia: [0, 0], niebla: 0, rayos: 0, ciudad: 0.11, viento: 0.07, dura: [30, 70], sigue: { lluvia: 5, tormenta: 3, despejado: 4 } },
  lluvia: { nombre: 'Lluvia', nubes: 1, sombra: [0.02, 0.2], lluvia: [0.4, 0.8], niebla: 0, rayos: 0, ciudad: 0.08, viento: 0.04, dura: [40, 90], sigue: { despejado: 6, tormenta: 3, nublado: 1 } },
  tormenta: { nombre: 'Tormenta', nubes: 1, sombra: [0.5, 0.64], lluvia: [1, 1], niebla: 0, rayos: 1, ciudad: 0.055, viento: 0.1, dura: [45, 80], sigue: { lluvia: 5, nublado: 2, despejado: 3 } },
  neblina: { nombre: 'Neblina', nubes: 0.5, sombra: [0, 0.06], lluvia: [0, 0], niebla: 1, rayos: 0, ciudad: 0.075, viento: 0.04, dura: [40, 80], sigue: { despejado: 7, nublado: 3 } },
  // Despejado recién llovido. Al azar sale solo; fijo, solo desde las opciones del diseño.
  'arcoíris': { nombre: 'Arcoíris', nubes: 0, sombra: [0, 0], lluvia: [0, 0], niebla: 0, rayos: 0, ciudad: 0.11, viento: 0.05, dura: [60, 60], sigue: { despejado: 1 }, arco: 1 }
};
// Con qué clima se encuentra cada visita.
export const INICIO = { despejado: 10, nublado: 4, lluvia: 4, tormenta: 2, neblina: 2 };
export const azar = (a, b) => a + (b - a) * Math.random();
export const sorteo = (pesos) => {
  let n = Math.random() * Object.values(pesos).reduce((s, v) => s + v, 0);
  return Object.keys(pesos).find((k) => (n -= pesos[k]) < 0) || Object.keys(pesos)[0];
};

// La luz de cada hora (reloj de quien mira). Entre una y la siguiente se mezclan las dos, así que cada minuto tiene su propia luz.
const LUCES = [[0, 'noche'], [3.6, 'noche'], [4.8, 'madrugada'], [5.9, 'amanecer'], [8, 'manana'], [10.5, 'dia'], [13.5, 'dia'], [15.8, 'tarde'], [17.4, 'atardecer'], [18.7, 'anochecer'], [20, 'noche'], [24, 'noche']];
export function luzDe(min) {
  const h = min / 60;
  let i = 0;
  while (i < LUCES.length - 2 && h >= LUCES[i + 1][0]) i++;
  const [desde, a] = LUCES[i], [hasta, b] = LUCES[i + 1], x = (h - desde) / (hasta - desde);
  return { a, b, t: a === b ? 0 : x * x * (3 - 2 * x) };
}
// Nombre, minuto en que mejor se ve y sus colores: cielo alto, horizonte y pared; luego aire y suelo, por si la imagen tarda, y el color de su neblina.
export const HORAS = {
  madrugada: ['Madrugada', 288, '#0b123a', '#7684b2', '#1d1e69', '#1b2c64', '#39438a', '#7c90c6'],
  amanecer: ['Amanecer', 366, '#788cd5', '#ffdcbc', '#7d7abd', '#bcb0e3', '#a6a8db', '#f6dfea'],
  manana: ['Mañana', 480, '#549bec', '#f4f0e2', '#e3bba8', '#89c0f6', '#babae6', '#f1f5fc'],
  dia: ['Mediodía', 720, '#3f93f0', '#c8ebff', '#e0b6c7', '#6cb9f9', '#ecdbe0', '#f3f8ff'],
  tarde: ['Tarde', 950, '#5c94dc', '#ffd298', '#f4ad85', '#98bbe5', '#b9a8db', '#ffe8d0'],
  atardecer: ['Atardecer', 1044, '#4f358c', '#ffa85f', '#6a519b', '#9c4a93', '#9179b1', '#e2a2b6'],
  anochecer: ['Anochecer', 1122, '#1f1d63', '#da7e76', '#412f81', '#473486', '#62569f', '#8f74b4'],
  noche: ['Noche', 1290, '#0b082b', '#733870', '#100e2e', '#171047', '#453453', '#6256a0']
};
// Horas con sol en la calle: su versión nublada es otro dibujo. De noche no hace falta.
export const CON_SOL = ['amanecer', 'manana', 'dia', 'tarde', 'atardecer'];
export const CLARAS = ['amanecer', 'manana', 'dia', 'tarde'];
export const entre = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
// Sube de a hasta b, se queda, y baja de c hasta d.
const meseta = (h, a, b, c, d) => Math.max(0, Math.min(1, (h - a) / (b - a), (d - h) / (d - c)));
const tope = (v) => Math.max(0, Math.min(1, v));
const vuelta = (v, n) => ((v % n) + n) % n;
export const minutoDe = (d) => d.getHours() * 60 + d.getMinutes();
export const enReloj = (m) => (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2, '0');
export const sinMovimiento = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// El sol y la luna van por el hueco que dejan los edificios: salen bajos detrás de la máquina, suben y se vuelven a esconder. "techo" es hasta dónde se ve cielo en esta pantalla: nunca pasan de ahí.
function astros(h, techo, tope0) {
  const cima = Math.max(Math.min(-58, tope0 - 40), techo + 19), hondo = tope0 - 2;
  const de = (u) => {
    const v = tope(u), baja = 1 - Math.pow(Math.sin(Math.PI * v), 0.26);
    return { ver: tope(Math.min(u * 30, (1 - u) * 30)), x: Math.round(70 + 32 * v) - 48, y: Math.round(cima + Math.max(8, hondo - cima) * 2.8 * baja) - 48 };
  };
  return { sol: de((h - 5.4) / 13.4), luna: de(((h + 6.1) % 24) / 11.8) };
}
const lienzo = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return g;
};

// La escena se arma para un tamaño de pantalla: angosta cubre 300 columnas del dibujo, ancha cubre 960.
// MAS: filas de más hacia arriba, para una máquina con muchas repisas.
export function escenaPara(movil, MAS = 0) {
  const X0 = movil ? -30 : -260, ANCHO = movil ? 300 : 960;
  // Hojas de otoño: cuántas, desde qué columna del dibujo salen y en cuánto ancho se reparten.
  const [CUANTAS, HOJAS_X, HOJAS_ANCHO] = movil ? [54, -14, 350] : [84, -120, 740];
  const HOJAS = Array.from({ length: CUANTAS }, (_, i) => {
    const az = (k) => { const v = Math.sin((i + 1) * k) * 43758.5453; return v - Math.floor(v); };
    return { x: HOJAS_X + HOJAS_ANCHO * ((i + 0.2 + 0.6 * az(12.98)) / CUANTAS), tipo: Math.floor(az(78.23) * 10), atras: i % 4 === 3, cae: 9 + 6 * az(3.71), antes: 40 * az(5.13), mece: 3.4 + 2.4 * az(9.77), gira: 1 + 0.9 * az(7.31), turno: az(31.7) };
  });
  // Tráfico sobre los techos: fila, dibujo, segundos que tarda en cruzar, con cuánta ventaja sale y si va al revés.
  const AUTOS = movil ? [[-13, 0, 23, 9, 0], [-26, 1, 37, 24, 0], [-5, 2, 29, 21, 1]] : [[-13, 0, 34, 19, 0], [-28, 1, 47, 38, 0], [-3, 2, 41, 27, 1]];

  class Escena {
    // q: lo que la escena necesita saber de la página (minuto, techo, maquina: {x, y, m, r}) y a quién avisarle (cambia, truena).
    constructor(q) { this.q = q; this.quieto = sinMovimiento(); }
    fondo = null;
    frente = null;
    laminas = {};
    guardados = {};
    t = 0;
    antes = 0;
    nubeX = 0;
    clima = 'despejado';
    alAzar = true;
    prisa = 1;
    resta = 60;
    tiempo = { nubes: 0, sombra: 0, lluvia: 0, moja: 0, niebla: 0, rayos: 0, arco: 0 };
    meta = { nubes: 0, sombra: 0, lluvia: 0, niebla: 0, rayos: 0 };
    arcoiris = 0;
    faltaRayo = 4;
    vecinas = {};
    aviso = -1e4;
    tocada = -1e6;
    cuesta = 0;

    empezar() {
      // Cuando hay muchas escenas a la vista (el lienzo del diseño), cada una pinta más despacio; la que se toca vuelve a su paso.
      this.yo = Math.random();
      try { this.canal = new BroadcastChannel('gume-escena'); this.canal.onmessage = (e) => { this.vecinas[e.data] = performance.now(); }; } catch (e) {}
      if (this.quieto) { this.lento = setInterval(() => { if (!this.pausa) this.pasar(1); }, 1000); this.pintar(); } else this.pide = requestAnimationFrame(this.cuadro);
    }
    // En pausa mientras se mira otra sección: ni pinta ni cambia el clima.
    pausar(si) {
      if (si === !!this.pausa) return;
      this.pausa = si;
      if (this.quieto) return;
      cancelAnimationFrame(this.pide);
      if (!si) { this.antes = 0; this.pide = requestAnimationFrame(this.cuadro); }
    }
    terminar() { cancelAnimationFrame(this.pide); clearInterval(this.lento); if (this.canal) this.canal.close(); this.fin = true; }
    // Treinta cuadros por segundo como mucho; menos si el aparato no da abasto.
    ritmo(ms) {
      if (ms - this.aviso > 2000) {
        this.aviso = ms;
        if (this.canal) this.canal.postMessage(this.yo);
        this.lleno = Object.values(this.vecinas).filter((t) => ms - t < 5000).length > 3;
      }
      if (this.lleno && ms - this.tocada > 60000) return 120;
      return this.cuesta > 24 ? 100 : this.cuesta > 12 ? 50 : 31;
    }
    cuadro = (ms) => {
      this.pide = requestAnimationFrame(this.cuadro);
      if (ms - this.antes < this.ritmo(ms)) return;
      const dt = Math.min(0.15, (ms - this.antes) / 1000), reloj = performance.now();
      this.antes = ms;
      this.t += dt;
      this.nubeX += dt * (1.14 + 2.4 * this.tiempo.sombra);
      this.pasar(dt);
      this.pintar();
      this.cuesta += (performance.now() - reloj - this.cuesta) * 0.05;
    };

    // ---- Clima ----
    // Pone un clima. "deUna" es sin transición; "prisa" acelera el cambio cuando lo pide una persona.
    poner(nombre, { deUna = false, prisa = 1 } = {}) {
      const c = CLIMAS[nombre], llovia = this.tiempo.lluvia > 0.2 || this.tiempo.moja > 0.6, h = this.q.minuto() / 60;
      this.meta = { nubes: c.nubes, sombra: azar(...c.sombra), lluvia: azar(...c.lluvia), niebla: c.niebla, rayos: c.rayos };
      // Si abre después de llover y hay sol, casi siempre sale el arcoíris.
      if (nombre === 'despejado' && llovia && h > 6.5 && h < 17.2 && (prisa > 1 || Math.random() < 0.7)) this.arcoiris = 36;
      else if (nombre !== 'despejado') this.arcoiris = c.arco ? 1e9 : 0;
      this.resta = azar(...c.dura) * (deUna ? azar(0.35, 0.75) : 1);
      this.prisa = prisa;
      if (deUna || this.quieto) Object.assign(this.tiempo, this.meta, { moja: c.lluvia[1] > 0 ? 1 : 0, arco: c.arco || 0 });
      this.clima = nombre;
      this.precargar();
      this.q.cambia(nombre, this.meta);
      if (this.quieto) this.pintar();
    }
    pasar(dt) {
      if (this.alAzar && (this.resta -= dt) <= 0) this.poner(sorteo(CLIMAS[this.clima].sigue));
      if (!this.quieto && this.llegaron()) this.avanzar(dt * this.prisa, dt);
      // Cuando oscurece de verdad, la página entera se pone oscura con la calle.
      const negro = this.tiempo.sombra > 0.3;
      if (negro !== this.negro) { this.negro = negro; this.q.oscurece(negro); }
      if (this.tiempo.rayos < 0.5 || this.quieto) return;
      this.faltaRayo -= dt;
      if (this.faltaRayo <= 0) this.relampago();
    }
    // Nada salta: primero llegan las nubes, después cae el agua, el suelo se moja y al final se seca.
    avanzar(dt, real) {
      const q = this.tiempo, m = this.meta;
      const va = (k, hasta, sube, baja) => {
        const falta = hasta - q[k], paso = dt / (falta > 0 ? sube : baja);
        q[k] = Math.abs(falta) <= paso ? hasta : q[k] + Math.sign(falta) * paso;
      };
      va('nubes', m.nubes < q.nubes && q.lluvia > 0.15 ? q.nubes : m.nubes, 7, 9);
      va('sombra', m.sombra, 15, 13);
      va('lluvia', q.nubes > 0.6 ? m.lluvia : 0, 9, 8);
      va('moja', q.lluvia > 0.12 ? 1 : 0, 9, 20);
      va('niebla', m.niebla, 9, 9);
      va('rayos', q.sombra > 0.36 ? m.rayos : 0, 1.5, 1.5);
      this.arcoiris = Math.max(0, this.arcoiris - real);
      va('arco', this.arcoiris > 0 && q.lluvia < 0.1 && q.nubes < 0.5 ? 1 : 0, 5, 8);
    }

    // ---- Láminas ----
    // Devuelve la imagen si ya llegó; si no, la pide.
    lamina(n) {
      const l = this.laminas[n];
      if (l) return l.lista ? l.img : null;
      const img = new Image(), nueva = this.laminas[n] = { img, lista: false };
      const llega = () => { nueva.lista = true; if (this.quieto && !this.fin) this.pintar(); };
      img.onload = llega;
      img.onerror = () => { nueva.img = lienzo(1, 1).canvas; nueva.rota = true; llega(); };
      img.src = DIBUJOS + n + '.webp';
      return null;
    }
    // Las que harán falta para el clima que viene, con la luz de ahora.
    necesarias() {
      const { a, b } = luzDe(this.q.minuto()), m = this.meta, n = new Set();
      [a, b].forEach((h) => {
        if (m.nubes < 1) n.add('cielo_' + h).add('callejon_' + h);
        if (m.nubes > 0) n.add('cielo_' + h + '_ll').add('callejon_' + h + (CON_SOL.includes(h) ? '_nb' : ''));
        if (m.lluvia > 0) n.add('callejon_' + h + '_ll');
      });
      if (m.sombra > 0) n.add('cielo_noche_ll').add('callejon_noche').add('callejon_noche_ll');
      if (m.rayos > 0) n.add('cielo_dia_ll').add('callejon_dia_ll');
      [...n].forEach((k) => { if (k.startsWith('callejon_')) n.add(this.mueble(k.slice(9))); });
      if (m.lluvia > 0) ['lluvia1', 'lluvia2', 'salpica', 'borde'].forEach((k) => n.add(k));
      return [...n];
    }
    // La máquina tiene dos caras por hora: seca, y con cielo gris o lluvia.
    mueble(k) { return 'maquina_' + k.replace('_nb', '_ll'); }
    precargar() { this.espera = this.necesarias(); this.espera.forEach((n) => this.lamina(n)); }
    llegaron() {
      if (!this.espera) return true;
      if (!this.espera.every((n) => this.lamina(n))) return false;
      this.espera = null;
      return true;
    }
    // Al abrir los colores de cada hora, que todas estén a mano.
    todas() { Object.keys(HORAS).forEach((h) => { const ll = this.tiempo.nubes > 0.5 ? '_ll' : ''; this.lamina('cielo_' + h + ll); this.lamina('callejon_' + h + (this.tiempo.moja > 0.5 ? '_ll' : ll && CON_SOL.includes(h) ? '_nb' : '')); }); }

    // ---- Pintura ----
    // Qué láminas se ven y cuánto pesa cada una, según la hora y el clima de este momento.
    capas() {
      const { a, b, t } = luzDe(this.q.minuto()), { nubes: c, moja: m, sombra: d } = this.tiempo, pared = {}, cielo = {};
      const suma = (en, k, v) => { if (v > 0.003) en[k] = (en[k] || 0) + v; };
      [[a, 1 - t], [b, t]].forEach(([h, peso]) => {
        const p = peso * (1 - d);
        suma(pared, h, p * (1 - c) * (1 - 0.35 * m));
        suma(pared, CON_SOL.includes(h) ? h + '_nb' : h, p * c * (1 - m));
        suma(pared, h + '_ll', p * m * (0.35 + 0.65 * c));
        suma(cielo, h, p * (1 - c));
        suma(cielo, h + '_ll', p * c);
      });
      suma(pared, 'noche', d * (1 - m));
      suma(pared, 'noche_ll', d * m);
      suma(cielo, 'noche_ll', d);
      const justo = (o) => { const s = Object.values(o).reduce((x, v) => x + v, 0); return Object.entries(o).map(([k, v]) => [k, Math.round(v / s * 128) / 128]).filter(([, v]) => v > 0); };
      return { pared: justo(pared), cielo: justo(cielo) };
    }
    // Suma varias láminas según su peso en un lienzo guardado; solo se rehace cuando cambia algún peso.
    mezcla(nombre, w, h, capas, pinta, despues) {
      const g = this.guardados[nombre] || (this.guardados[nombre] = lienzo(w, h)), sello = capas.join('|');
      if (g.sello === sello) return g.canvas;
      g.sello = sello;
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = 'lighter';
      capas.forEach(([n, peso]) => { g.globalAlpha = peso; pinta(g, n); });
      if (despues) { g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; despues(g); }
      return g.canvas;
    }
    // Repite un dibujo a lo ancho; "corre" es en qué columna empieza.
    repite(g, img, ancho, alto, corre, y, sy = 0) {
      for (let x = vuelta(corre - X0, ancho) - ancho; x < ANCHO; x += ancho) g.drawImage(img, 0, sy, ancho, alto, x, y, ancho, alto);
    }
    // El callejón viene dibujado con la máquina de la tienda: donde la nueva no la tapa, se quita y queda la pared con su remate.
    quitar = (g) => {
      const q = this.q.maquina();
      if (movil || (q.y <= 9 && q.x <= 55 && q.x + q.ancho >= 190)) return;
      g.clearRect(55 - X0, 139, 131, 34);
      g.drawImage(g.canvas, -200 - X0, 173, 131, 185, 55 - X0, 173, 131, 185);
    };
    // Arma la máquina de este tamaño con las piezas de una lámina.
    armar(c, img, { m, r, alto }) {
      const [sx, w] = PIEZA[m];
      c.drawImage(img, sx, 0, w, 12, 0, 0, w, 12);
      for (let k = 0; k < r; k++) c.drawImage(img, sx, 12 + 58 * Math.min(k, 2), w, 58, 0, 12 + 58 * k, w, 58);
      c.drawImage(img, sx, 186, w, 63, 0, alto - 63, w, 63);
    }
    // El vidrio: de día lo lava la claridad y lo cruzan dos rayos de sol; de noche apenas se adivina.
    vidrio(f, q, luz) {
      const de = { madrugada: [0.3, '#9fc4ff'], amanecer: [0.75, '#ffe6da'], manana: [1, '#fff6e6'], dia: [1, '#ffffff'], tarde: [0.95, '#ffe2b4'], atardecer: [0.7, '#ffc6a4'], anochecer: [0.35, '#e6c4ee'], noche: [0.26, '#9fc4ff'] };
      const [fa, ca] = de[luz.a], [fb, cb] = de[luz.b], { nubes, sombra } = this.tiempo, fuerza = (fa * (1 - luz.t) + fb * luz.t) * (1 - 0.6 * nubes) * (1 - 0.7 * sombra);
      const x = q.x + MARCO[0] - X0, y = q.y + MARCO[1] - Y0, w = q.m * 34, h = q.r * 58;
      f.save();
      f.beginPath(); f.rect(x, y, w, h); f.clip();
      f.fillStyle = entre(ca, cb, luz.t);
      f.globalAlpha = 0.07 * fuerza; f.fillRect(x, y, w, h);
      f.globalAlpha = 0.13 * fuerza;
      for (let j = 0; j < h; j++) { const a = Math.round(w * 0.86 - j * 0.82); f.fillRect(x + a, y + j, 17, 1); f.fillRect(x + a + 23, y + j, 4, 1); }
      f.restore();
    }
    pintar() {
      if (!this.fondo || !this.frente || this.fin) return;
      const capas = this.capas(), llego = ({ pared, cielo }) => [...pared.flatMap(([k]) => ['callejon_' + k, this.mueble(k)]), ...cielo.map(([k]) => 'cielo_' + k)].map((n) => this.lamina(n)).every(Boolean);
      // Si falta alguna lámina se queda la escena anterior hasta que llegue.
      if (llego(capas)) this.puestas = capas;
      if (!this.puestas) return;
      const { pared, cielo } = this.puestas, q = this.tiempo, t = this.t, min = this.q.minuto(), h = min / 60, luz = luzDe(min);
      const g = this.fondo.getContext('2d'), f = this.frente.getContext('2d'), techo = this.q.techo(), brillo = this.brillo();
      const bruma = entre(entre(HORAS[luz.a][7], HORAS[luz.b][7], luz.t), HORAS.noche[7], q.sombra), gota = 0.5 + 0.22 * meseta(h, 5, 8, 15, 17.4) * (1 - q.sombra);
      const maq = this.q.maquina();
      [g, f].forEach((c) => { c.setTransform(1, 0, 0, 1, 0, MAS); c.globalAlpha = 1; c.clearRect(0, -MAS, ANCHO, ALTO + MAS); });
      const con = (c, alfa, pinta) => { if (alfa <= 0.01) return; c.globalAlpha = Math.min(1, alfa); pinta(); c.globalAlpha = 1; };

      // Cielo
      const cieloYa = this.mezcla('cielo', 480, 242, cielo, (c, n) => c.drawImage(this.lamina('cielo_' + n), 0, 0, 480, 242, 0, 0, 480, 242));
      this.repite(g, cieloYa, 480, 242, 0, 0);
      // Con una máquina muy alta, el cielo sigue hacia arriba con el color de su primera fila.
      if (MAS) for (let x = vuelta(-X0, 480) - 480; x < ANCHO; x += 480) g.drawImage(cieloYa, 0, 0, 480, 1, x, -MAS, 480, MAS);
      const hoja = this.lamina('astros'), { sol, luna } = astros(h, techo, maq.y), limpio = (1 - q.nubes) * (1 - 0.5 * q.niebla), disco = { amanecer: 0, madrugada: 0, manana: 1, dia: 1, tarde: 1 };
      if (hoja) [[luna, 3, luna.ver], [sol, disco[luz.a] ?? 2, sol.ver * (1 - luz.t ** 3)], [sol, disco[luz.b] ?? 2, sol.ver * luz.t]].forEach(([s, i, ver]) => con(g, ver * limpio, () => g.drawImage(hoja, i * 96, 0, 96, 96, s.x - X0, s.y - Y0, 96, 96)));
      // Nubes: las de siempre se van corriendo mientras entran las de lluvia
      const nubes = (nombre, cuales, corre) => { if (cuales.length) this.repite(g, this.mezcla(nombre, 480, 242, cuales, (c, n) => c.drawImage(this.lamina('cielo_' + n), 0, 242, 480, 242, 0, 0, 480, 242)), 480, 242, Math.round(corre), 0); };
      nubes('nubes', cielo.filter(([n]) => !n.endsWith('_ll')), -this.nubeX - 50 * q.nubes);
      nubes('nubarrones', cielo.filter(([n]) => n.endsWith('_ll')), -1.5 * this.nubeX + 110 * (1 - q.nubes));
      con(g, 0.62 * q.arco * limpio, () => { const a = this.iris(); g.drawImage(a, 118 - a.width / 2 - X0, Math.max(-64, techo + 5) - Y0); });
      const claro = brillo && this.lamina('cielo_dia_ll'), calle = brillo && this.lamina('callejon_dia_ll') && this.mezcla('destello', ANCHO, 380, [['dia_ll', 1]], (c, n) => c.drawImage(this.lamina('callejon_' + n), X0 + 260, 0, ANCHO, 380, 0, 0, ANCHO, 380), this.quitar);
      if (claro) con(g, 0.55 * brillo, () => this.repite(g, claro, 480, 242, 0, 0));
      this.pintarRayo(g);
      if (!this.quieto) con(g, gota * tope(q.lluvia * 1.6), () => this.aguacero(g, 'lluvia2', 0.8, 242));
      // Ciudad y tráfico
      this.repite(g, this.mezcla('torres', 480, 242, cielo, (c, n) => c.drawImage(this.lamina('cielo_' + n), 0, 484, 480, 242, 0, 0, 480, 242)), 480, 242, 0, 0);
      const autos = this.lamina('autos');
      if (autos && !this.quieto) AUTOS.forEach(([y, i, dura, antes, reves]) => { const p = ((t + antes) / dura) % 1; g.drawImage(autos, 0, i * 12, 56, 12, Math.round((movil ? -57 + 360 * (reves ? 1 - p : p) : -253 + 500 * (reves ? 1 - p : p)) - X0), y - Y0, 56, 12); });
      con(g, 0.5 * q.niebla, () => { g.fillStyle = bruma; g.fillRect(0, 0, ANCHO, 250); });
      con(g, q.niebla, () => this.repite(g, this.jirones('lejos', bruma), 480, 80, 0.9 * this.nubeX, -14 - Y0));
      this.volar(g, true, h);
      // Callejón
      g.drawImage(this.mezcla('callejon', ANCHO, 380, pared, (c, n) => c.drawImage(this.lamina('callejon_' + n), X0 + 260, 0, ANCHO, 380, 0, 0, ANCHO, 380), this.quitar), 0, 60);
      const suelo = this.lamina('hojarasca');
      if (suelo) con(g, meseta(h, 14, 16.5, 17.6, 21.6), () => g.drawImage(suelo, X0 + 260, 0, ANCHO, 380, 0, 60, ANCHO, 380));
      // El rótulo parpadea de vez en cuando si está oscuro
      const guino = (t / 9) % 1;
      if (!this.quieto && (!CLARAS.includes(luz.t < 0.5 ? luz.a : luz.b) || q.sombra > 0.3)) con(g, guino > 0.45 && guino < 0.48 ? 0.5 : guino > 0.5 && guino < 0.52 ? 0.35 : 0, () => { g.fillStyle = '#2a1030'; g.fillRect(200 - X0, -10 - Y0, 30, 74); });
      if (calle) con(g, 0.42 * brillo, () => g.drawImage(calle, 0, 60));
      // La máquina, con la luz de esta hora
      const caras = {};
      pared.forEach(([k, v]) => { const n = this.mueble(k); caras[n] = (caras[n] || 0) + v; });
      g.drawImage(this.mezcla('maquina' + maq.m + 'x' + maq.r, maq.ancho + 4, maq.alto, Object.entries(caras), (c, n) => this.armar(c, this.lamina(n), maq)), maq.x - X0, maq.y - Y0);
      if (calle && this.lamina('maquina_dia_ll')) con(g, 0.42 * brillo, () => g.drawImage(this.mezcla('destello' + maq.m + 'x' + maq.r, maq.ancho + 4, maq.alto, [['maquina_dia_ll', 1]], (c, n) => this.armar(c, this.lamina(n), maq)), maq.x - X0, maq.y - Y0));
      con(g, 0.16 * q.niebla, () => { g.fillStyle = bruma; g.fillRect(0, 60, ANCHO, 380); });

      // Delante de los productos
      this.vidrio(f, maq, luz);
      const boca = this.lamina('hidrantes');
      if (boca) f.drawImage(this.mezcla('hidrante', 42, 92, pared, (c, n) => c.drawImage(boca, 42 * (Object.keys(HORAS).indexOf(n.split('_')[0]) * 2 + (n.includes('_') ? 1 : 0)), 0, 42, 92, 0, 0, 42, 92)), maq.boca - X0, 158 - Y0);
      con(f, 0.85 * q.niebla, () => { this.repite(f, this.jirones('cerca', bruma), 480, 80, -1.7 * this.nubeX, 172 - Y0); });
      this.volar(f, false, h);
      if (!this.quieto && q.lluvia > 0.01) {
        con(f, gota * tope((q.lluvia - 0.1) * 1.7), () => this.aguacero(f, 'lluvia1', 0.5, ALTO));
        con(f, gota * tope((q.lluvia - 0.8) * 5), () => this.aguacero(f, 'lluvia1', 0.43, ALTO, 61, 47));
        con(f, gota * tope(q.lluvia * 1.5), () => this.salpicar(f));
      }
      if (brillo) con(f, 0.13 * brillo, () => { f.fillStyle = '#dce6ff'; f.fillRect(0, -MAS, ANCHO, ALTO + MAS); });
    }
    // La lluvia es un tapiz de gotas inclinadas que baja 128 y corre 32, y vuelve a empezar sin que se note.
    aguacero(g, n, dura, alto, dx = 0, dy = 0) {
      const img = this.lamina(n), p = Math.floor((this.t / dura) * 8) % 8 / 8;
      if (!img) return;
      for (let y = -128 - dy - 128 * Math.ceil(MAS / 128) + Math.round(128 * p); y < alto; y += 512) for (let x = -32 * p - dx - 32; x < ANCHO; x += 128) g.drawImage(img, 0, 0, 128, Math.min(512, alto - y), Math.round(x), y, 128, Math.min(512, alto - y));
    }
    salpicar(g) {
      const piso = this.lamina('salpica'), filo = this.lamina('borde');
      if (piso) this.repite(g, piso, 96, 22, 0, 228 - Y0, 22 * (Math.floor(this.t / 0.11) % 6));
      if (!filo) return;
      const paso = 5 * (Math.floor(this.t / 0.13) % 4);
      const q = this.q.maquina(), fin = q.x + q.ancho;
      [[q.x + 18, q.y - 4, q.ancho - 19], [X0, 38, (q.y > 44 ? 186 : q.x + 2) - X0], [Math.max(196, q.y > -18 ? 196 : fin), -18, 245 - Math.max(196, q.y > -18 ? 196 : fin)]].forEach(([x, y, w]) => { for (let i = 0; i < w; i += 64) g.drawImage(filo, 0, paso, Math.min(64, w - i), 5, x + i - X0, y - Y0, Math.min(64, w - i), 5); });
    }
    // Hojas de otoño: empiezan a las dos, se llenan a las tres y media y se apagan con la luz. Con lluvia no vuelan.
    otono(h) { return (1 - tope(this.tiempo.lluvia * 6)) * meseta(h, 14, 15.4, 17.9, 19); }
    volar(g, atras, h) {
      const hay = this.otono(h), lamina = this.lamina('hojas'), t = this.t;
      if (!hay || !lamina || this.quieto) return;
      HOJAS.forEach((o) => {
        const ver = Math.ceil(tope((hay * 1.08 - o.turno) * 14) * 4) / 4;
        if (!ver || o.atras !== atras) return;
        // Cada hoja cae meciéndose, más despacio en las puntas del vaivén, y el viento la lleva hacia la izquierda.
        const p = ((t + o.antes) % o.cae) / o.cae, va = (t / o.mece + o.turno) * 2 * Math.PI;
        const x = o.x - 66 * p + 10 * Math.sin(va) + 5 * Math.sin(t * 0.4 + p * 3), y = 48 + 396 * p - 5 * Math.sin(va) ** 2;
        g.globalAlpha = ver;
        g.drawImage(lamina, Math.floor(t * 8 / o.gira + o.antes) % 8 * 11, o.tipo * 11, 11, 11, Math.round(x) - X0, Math.round(y), 11, 11);
      });
      g.globalAlpha = 1;
    }
    // ---- Rayos ----
    // Uno nuevo cada vez: baja en zigzag entre los edificios y a veces se parte. La luz pega dos veces y se apaga; nunca hay dos seguidos.
    relampago() {
      const g = lienzo(150, 242), tramo = (x, y, hasta, grosor, rama) => {
        const sesgo = azar(-0.5, 0.5), puntos = [];
        while (y < hasta) {
          const alto = Math.round(azar(4, 10)), x2 = x + Math.round(azar(-7, 7) + sesgo * alto);
          for (let i = 0; i < alto; i++) puntos.push([Math.round(x + (x2 - x) * i / alto), y + i]);
          if (rama && Math.random() < 0.22 && y > 60) tramo(x2, y + alto, Math.min(hasta, y + azar(30, 70)), 1, false);
          x = x2; y += alto;
        }
        [['#6f86ff44', 3], ['#a9bcff', 1], ['#ffffff', 0]].forEach(([color, r]) => { g.fillStyle = color; puntos.forEach(([a, b]) => g.fillRect(a - r, b, grosor + 2 * r, 1)); });
      };
      tramo(75, 0, 214, 2, true);
      const lejos = Math.random();
      this.rayo = { img: g.canvas, x: Math.round(movil || Math.random() < 0.5 ? azar(60, 112) : azar(-60, 400)), nace: this.t, fuerza: azar(0.6, 1) };
      this.faltaRayo = azar(7, 17);
      this.q.truena(0.5 + 2 * lejos, 1 - 0.55 * lejos);
    }
    brillo() {
      if (!this.rayo) return 0;
      const e = this.t - this.rayo.nace;
      if (e > 0.6) { this.rayo = null; return 0; }
      return this.rayo.fuerza * (e < 0.07 ? 1 : e < 0.14 ? 0.25 : e < 0.24 ? 0.8 : e < 0.36 ? 0.4 : 0.14);
    }
    pintarRayo(g) {
      if (!this.rayo || this.t - this.rayo.nace > 0.3) return;
      g.drawImage(this.rayo.img, this.rayo.x - 75 - X0, 0);
    }
    // ---- Arcoíris y neblina, hechos aquí mismo ----
    iris() {
      if (this.arcoPintado) return this.arcoPintado;
      const r = 150, g = lienzo(2 * r, r), d = g.createImageData(2 * r, r), tonos = [[255, 122, 122], [255, 179, 92], [255, 232, 115], [126, 230, 160], [108, 196, 255], [180, 154, 255]];
      for (let y = 0; y < r; y++) for (let x = 0; x < 2 * r; x++) {
        const k = Math.floor((r - Math.hypot(x + 0.5 - r, r - y - 0.5)) / 3);
        if (k >= 0 && k < 6) d.data.set([...tonos[k], k === 0 || k === 5 ? 120 : 190], 4 * (y * 2 * r + x));
      }
      g.putImageData(d, 0, 0);
      return (this.arcoPintado = g.canvas);
    }
    // Jirones de tres tonos que se repiten a lo ancho sin costura; toman el color del aire.
    jirones(cual, color) {
      const W = 480, A = 80, forma = this.formas || (this.formas = {});
      if (!forma[cual]) {
        const red = (nx, ny) => { const v = Array.from({ length: nx * (ny + 2) }, Math.random); return (x, y) => { const a = x / W * nx, b = y / A * ny, i = Math.floor(a), j = Math.floor(b), s = (z) => z * z * (3 - 2 * z), u = s(a - i), w = s(b - j), p = (m, n) => v[(m % nx) + nx * n]; return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - w) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * w; }; };
        const grande = red(7, 3), medio = red(17, 7), fino = red(44, 16), g = lienzo(W, A), d = g.createImageData(W, A);
        for (let y = 0; y < A; y++) for (let x = 0; x < W; x++) {
          const v = grande(x, y) * 0.5 + medio(x, y) * 0.33 + fino(x, y) * 0.17, cuerpo = cual === 'lejos' ? 1 - Math.abs(y - 44) / 40 : tope((y - 2) / 46) * 1.06;
          const k = v + cuerpo * 0.72 - 0.78;
          d.data.set([255, 255, 255, k > 0.28 ? 165 : k > 0.14 ? 110 : k > 0.02 ? 58 : 0], 4 * (y * W + x));
        }
        g.putImageData(d, 0, 0);
        forma[cual] = g.canvas;
      }
      const g = this.guardados['niebla' + cual] || (this.guardados['niebla' + cual] = lienzo(W, A));
      if (g.sello !== color) {
        g.sello = color;
        g.globalCompositeOperation = 'copy';
        g.drawImage(forma[cual], 0, 0);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = color;
        g.fillRect(0, 0, W, A);
      }
      return g.canvas;
    }
  }
  return Object.assign(Escena, { X0, ANCHO });
}
