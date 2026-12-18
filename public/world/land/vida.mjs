// Lo que vive en la calle: el gato, el radio, la calcomanía del golpe y la puertita del teclado.
// Se pintan en los mismos lienzos que la calle, con la luz de la hora, y cada uno avisa dónde está para poder tocarlo.
import { azar, entre, sorteo } from './cielo.mjs';

const AQUI = new URL('.', import.meta.url).href;
// De qué color pega la luz a cada hora sobre lo que está en la calle.
const LUZ = { madrugada: '#9fb0e6', amanecer: '#e2e4fc', manana: '#ffffff', dia: '#ffffff', tarde: '#fff0e2', atardecer: '#f0d0dc', anochecer: '#c9b8e8', noche: '#b9aee0' }, TORMENTA = '#8f9ad8';
export const luzDeCalle = ({ a, b, t }, sombra) => entre(entre(LUZ[a], LUZ[b], t), TORMENTA, sombra);

// Una lámina que se vuelve a teñir solo cuando cambia la luz.
class Lamina {
  constructor(nombre, alLlegar) { this.img = new Image(); this.img.onload = () => { this.lista = true; alLlegar(); }; this.img.src = AQUI + nombre + '.webp'; }
  con(luz) {
    if (!this.lista) return null;
    // En pasos gruesos, para no teñir en cada cuadro mientras cambia el clima.
    const c = '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(luz.slice(i, i + 2), 16) / 6) * 6).toString(16).padStart(2, '0')).join('');
    if (c === this.color) return this.lienzo;
    this.lienzo ??= Object.assign(document.createElement('canvas'), { width: this.img.width, height: this.img.height });
    const g = this.lienzo.getContext('2d');
    g.globalCompositeOperation = 'copy'; g.drawImage(this.img, 0, 0);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = c; g.fillRect(0, 0, this.img.width, this.img.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(this.img, 0, 0);
    this.color = c;
    return this.lienzo;
  }
}

// ---------- El gato ----------
// Cada cuadro mide 36 por 26, con las patas en la fila 25; hay ocho por fila.
const POSE = Object.fromEntries('anda0 anda1 anda2 anda3 anda4 anda5 corre0 corre1 corre2 corre3 sentado cierra cola der izq lame0 lame1 duerme0 duerme1 asoma asomac asomad asomai susto0 susto1'.split(' ').map((n, i) => [n, i]));
// Dónde quedan los ojos en cada pose, para que brillen de noche.
const OJOS = { sentado: [[12, 9], [19, 9]], cola: [[12, 9], [19, 9]], der: [[12, 9], [19, 9]], izq: [[12, 9], [19, 9]], asoma: [[12, 16], [19, 16]], asomad: [[12, 16], [19, 16]], asomai: [[12, 16], [19, 16]] };
const CORAZON = [['#14184e', [1, 0, 2, 1], [4, 0, 2, 1], [0, 1, 7, 3], [1, 4, 5, 1], [2, 5, 3, 1], [3, 6, 1, 1]], ['#ff7fb0', [1, 1, 2, 2], [4, 1, 2, 2], [1, 2, 5, 2], [2, 4, 3, 1], [3, 5, 1, 1]], ['#ffd6e6', [1, 1, 1, 1]]];
const PISO = 247, TECHO = 11, BANDEJA = [87, 184, 67, 17];
export class Gato {
  // ver(): qué parte del dibujo se ve, [x0, y0, x1, y1]; llueve(): cuánta agua cae; radio(): dónde está el radio; ocupada(): si la bandeja está en uso.
  constructor(q) { this.q = q; this.resta = azar(6, 13); this.acto = null; this.x = 0; this.corazones = []; }
  get esta() { return !!this.acto; }
  caja() {
    if (!this.acto) return null;
    const alto = this.pose.startsWith('duerme') ? 13 : this.donde === 'bandeja' ? 18 : 25;
    return [this.x + 4, this.pie - alto, 28, alto];
  }
  // ---- Qué hace ----
  // Escoge algo que se pueda ver en esta pantalla y con este clima. Con lluvia busca techo: la bandeja.
  escoger() {
    const [x0, y0, x1, y1] = this.q.ver(), moja = this.q.llueve() > 0.15, puede = {};
    if (!this.q.ocupada()) puede.bandeja = moja ? 6 : 2;
    if (y1 >= 244 && !moja) puede.acera = 5;
    if (y0 <= -8 && !moja) puede.techo = 4;
    const r = this.q.radio();
    if (r && r.arriba && y0 <= r.y - 10) puede.radio = moja ? 1 : 3;
    return Object.keys(puede).length ? sorteo(puede) : null;
  }
  empezar(cual = this.escoger()) {
    if (!cual) { this.resta = 10; return; }
    const [x0, , x1] = this.q.ver();
    this.veces = 0; this.baja = 0; this.reves = false; this.huye = false; this.donde = cual;
    this.pose = { acera: 'anda0', bandeja: 'asoma' }[cual] || 'sentado';
    if (cual === 'acera') {
      const va = Math.random() < 0.5 ? 1 : -1, para = azar(Math.max(x0 + 6, 88), Math.min(x1 - 42, 138));
      this.pie = PISO; this.x = va > 0 ? x0 - 38 : x1 + 4;
      this.pasos = [['anda', para], ['sienta', azar(6, 12)], ['anda', Math.random() < 0.7 ? (va > 0 ? x1 + 6 : x0 - 40) : (va > 0 ? x0 - 40 : x1 + 6)]];
    } else if (cual === 'techo') {
      const x = azar(Math.max(x0, 76), Math.min(x1 - 36, 122));
      this.pie = TECHO; this.x = x; this.baja = 27;
      this.pasos = [['sube'], ['anda', x + azar(8, 22)], ...(Math.random() < 0.7 ? [['sienta', azar(2, 4)], ['duerme', azar(14, 26)], ['sienta', 2.5]] : [['sienta', azar(8, 14)]]), ['baja']];
    } else if (cual === 'radio') {
      const r = this.q.radio();
      this.pie = r.y + 10; this.x = r.x + 2; this.baja = 27;
      this.pasos = [['sube'], ['sienta', azar(9, 18)], ['baja']];
    } else {
      this.pie = 202; this.x = azar(88, 116); this.baja = 19;
      this.pasos = [['ojos', azar(1.2, 2.2)], ['sube'], ['asoma', azar(6, 12) + (this.q.llueve() > 0.15 ? 8 : 0)], ['baja']];
    }
    this.acto = cual; this.sigue();
  }
  sigue() { const p = this.pasos.shift(); if (!p) return this.irse(); [this.hace, this.hasta] = p; this.va = 0; this.gesto = 0; this.cara = 0; }
  irse() { this.acto = null; this.hace = ''; this.resta = azar(18, 48); }
  // Algo lo asustó: sale corriendo, o se esconde si está arriba o en la bandeja.
  asustar() {
    if (!this.acto || this.huye) return;
    this.huye = true;
    const [x0, , x1] = this.q.ver();
    this.pasos = this.donde === 'acera' ? [['susto', 0.45], ['corre', this.x > (x0 + x1) / 2 ? x1 + 8 : x0 - 42]] : [['susto', 0.4], ['baja']];
    this.sigue();
  }
  // Una caricia. A la tercera se aburre y se va.
  tocar() {
    if (!this.acto || this.huye) return '';
    this.veces++;
    if (this.veces > 3) { this.asustar(); return 'bufa'; }
    for (let i = 0; i < 2; i++) this.corazones.push({ x: this.x + 12 + 8 * i, y: this.pie - (this.pose.startsWith('duerme') ? 14 : 26), v: -i * 0.25 });
    if (this.hace === 'duerme') { this.hace = 'sienta'; this.hasta = azar(4, 7); this.va = 0; return 'ronronea'; }
    if (this.hace === 'anda' && this.donde === 'acera') { this.pasos.unshift(['anda', this.hasta]); this.hace = 'sienta'; this.hasta = azar(3, 5); this.va = 0; }
    this.cara = 0; this.gesto = 0;
    return this.veces === 1 ? 'maulla' : 'ronronea';
  }
  pasar(dt) {
    this.corazones = this.corazones.filter((c) => (c.v += dt) < 1.3);
    if (!this.acto) { if ((this.resta -= dt) <= 0) this.empezar(); return; }
    this.va += dt;
    // Si empieza a llover en la acera o arriba, no se queda a mojarse.
    if (this.q.llueve() > 0.3 && this.donde !== 'bandeja' && !this.huye) { this.huye = true; const [x0, , x1] = this.q.ver(); this.pasos = this.donde === 'acera' ? [['corre', this.x > (x0 + x1) / 2 ? x1 + 8 : x0 - 42]] : [['baja']]; this.sigue(); }
    if (this.donde === 'bandeja' && this.q.ocupada() && this.hace !== 'baja') { this.pasos = [['baja']]; this.sigue(); }
    const h = this.hace, rapido = h === 'corre' ? 74 : 17;
    if (h === 'anda' || h === 'corre') {
      const falta = this.hasta - this.x;
      this.reves = falta < 0;
      this.x += Math.sign(falta) * Math.min(Math.abs(falta), rapido * dt);
      this.pose = h + (h === 'corre' ? Math.floor(this.va * 14) % 4 : Math.floor(this.va * 8) % 6);
      if (Math.abs(falta) < 0.5) this.sigue();
    } else if (h === 'sube' || h === 'baja') {
      const alto = this.donde === 'bandeja' ? 19 : 27, u = Math.min(1, this.va / (this.huye ? 0.16 : 0.5)), paso = Math.round(alto * (h === 'sube' ? 1 - u : u));
      this.baja = Math.max(0, paso);
      this.pose = this.donde === 'bandeja' ? 'asoma' : this.huye ? 'susto0' : 'sentado';
      if (u >= 1) this.sigue();
    } else if (h === 'ojos') { this.pose = 'asoma'; if (this.va >= this.hasta) this.sigue(); } else if (h === 'susto') {
      this.pose = this.donde === 'bandeja' ? 'asomad' : 'susto' + (this.va < 0.2 ? 1 : 0);
      if (this.va >= this.hasta) this.sigue();
    } else if (h === 'duerme') { this.pose = 'duerme' + (Math.floor(this.va / 1.1) % 2); if (this.va >= this.hasta) this.sigue(); } else this.mirar(dt);
  }
  // Sentado o asomado: parpadea, mueve la cola, mira a los lados y de vez en cuando se lava la cara.
  mirar(dt) {
    if ((this.gesto -= dt) <= 0) {
      const dentro = this.hace === 'asoma';
      this.cara = this.cara ? 0 : sorteo(dentro ? { cierra: 4, der: 3, izq: 3 } : { cierra: 4, cola: 4, der: 2, izq: 2, lame: 2 });
      this.gesto = !this.cara ? azar(0.7, 2) : this.cara === 'cierra' ? 0.16 : this.cara === 'lame' ? 2.2 : this.cara === 'cola' ? 0.35 : azar(0.7, 1.3);
    }
    if (this.hace === 'asoma') this.pose = { cierra: 'asomac', der: 'asomad', izq: 'asomai' }[this.cara] || 'asoma';
    else this.pose = this.cara === 'lame' ? 'lame' + (Math.floor(this.va * 5) % 2) : this.cara || 'sentado';
    if (this.va >= this.hasta) this.sigue();
  }
  // ---- Pintura ----
  pintar(g, capa, laminas, luz, oscuro, X0, Y0) {
    const mia = { acera: 'acera', techo: 'atras', radio: 'atras', bandeja: 'frente' }[this.donde];
    if (this.acto && mia === capa) this.dibujar(g, laminas, luz, oscuro, X0, Y0);
    if (capa === 'frente') this.corazones.forEach((c) => { if (c.v > 0) this.corazon(g, Math.round(c.x + 2 * Math.sin(c.v * 6)) - X0, Math.round(c.y - 13 * c.v) - Y0, c.v); });
  }
  dibujar(g, { gato, puerta }, luz, oscuro, X0, Y0) {
    const hoja = gato.con(luz), i = POSE[this.pose], x = Math.round(this.x) - X0, y = this.pie - 25 - Y0, cajon = this.donde === 'bandeja', tapa = this.hace === 'sube' || this.hace === 'baja' || cajon || this.donde === 'radio';
    if (!hoja) return;
    g.save();
    if (cajon) {
      const [a, b, w, h] = BANDEJA;
      g.beginPath(); g.rect(a - X0, b - Y0, w, h); g.clip();
      // La tapa abierta: adentro está oscuro.
      g.fillStyle = '#0b0926'; g.fillRect(a - X0, b - Y0, w, h); g.fillStyle = '#1a1650'; g.fillRect(a - X0, b - Y0 + h - 3, w, 3); g.fillStyle = '#2b2570'; g.fillRect(a - X0, b - Y0 + h - 1, w, 1);
    } else if (tapa) { g.beginPath(); g.rect(x - 4, -10, 48, this.pie - Y0 + 10); g.clip(); }
    if (this.hace === 'ojos') this.brillan(g, 'asoma', x, y + 3, this.va % 1.1 < 0.12 ? 0 : 1); else {
      if (this.reves) { g.translate(x + 36, y + this.baja); g.scale(-1, 1); } else g.translate(x, y + this.baja);
      g.drawImage(hoja, i % 8 * 36, Math.floor(i / 8) * 26, 36, 26, 0, 0, 36, 26);
      if (oscuro) this.brillan(g, this.pose, 0, 0, 1);
      if (this.hace === 'duerme') this.zeta(g);
    }
    g.restore();
  }
  brillan(g, pose, x, y, si) { if (!si) return; (OJOS[pose] || []).forEach(([a, b]) => { g.fillStyle = '#8df5a8'; g.fillRect(x + a, y + b, 2, 2); g.fillStyle = '#14184e'; g.fillRect(x + a + (pose.endsWith('d') || pose === 'der' ? 1 : 0), y + b, 1, 2); }); }
  zeta(g) {
    for (const k of [0, 1]) { const u = (this.va / 2.6 + k * 0.5) % 1, x = Math.round(5 - 5 * u + 1.5 * Math.sin(u * 7)), y = Math.round(11 - 13 * u), n = u < 0.5 ? 3 : 4; g.globalAlpha = u < 0.8 ? 1 : 0.5; g.fillStyle = '#d6f4ff'; g.fillRect(x, y, n, 1); g.fillRect(x, y + n - 1, n, 1); for (let i = 1; i < n - 1; i++) g.fillRect(x + n - 1 - i, y + i, 1, 1); }
    g.globalAlpha = 1;
  }
  corazon(g, x, y, v) {
    g.globalAlpha = v < 0.9 ? 1 : 0.5;
    CORAZON.forEach(([c, ...r]) => { g.fillStyle = c; r.forEach(([a, b, w, h]) => g.fillRect(x + a, y + b, w, h)); });
    g.globalAlpha = 1;
  }
}

// ---------- El radio ----------
// En celular está en la acera, delante de la máquina; si hay lugar, sobre la caja de al lado.
export const lugarDelRadio = ([x0, y0, x1, y1]) => (x1 >= 236 && y0 <= 140 ? { x: 195, y: 147, arriba: true } : { x: x1 < 190 ? x1 - 40 : 149, y: 219, arriba: false });
export class Radio {
  constructor() { this.notas = []; this.falta = 0; }
  // emisora: -1 apagado; pulso: cuánto suena en este instante, de 0 a 1.
  pasar(dt, emisora, pulso) {
    this.emisora = emisora; this.golpe = pulso > 0.5; this.t = (this.t || 0) + dt;
    this.notas = this.notas.filter((n) => (n.v += dt) < 2.2);
    if (emisora >= 0 && (this.falta -= dt) <= 0) { this.falta = azar(0.7, 1.5); this.notas.push({ v: 0, cual: Math.floor(azar(0, 3)), x: azar(4, 26), m: azar(0, 6) }); }
  }
  pintar(g, { radio }, luz, lugar, X0, Y0) {
    const on = this.emisora >= 0, hoja = radio.con(luz), x = lugar.x - X0, y = lugar.y - Y0;
    if (!hoja) return;
    const i = on ? 1 + (this.golpe ? 1 : 0) + (Math.floor((this.t || 0) * 3) % 2 ? 2 : 0) : 0;
    g.drawImage(hoja, i * 38, 0, 38, 30, x, y, 38, 30);
    // El dial prendido no depende de la luz de la calle, y la aguja marca la emisora.
    if (on) { g.drawImage(radio.img, 38 + 6, 12, 26, 2, x + 6, y + 12, 26, 2); g.fillStyle = '#1aa9b8'; g.fillRect(x + 9, y + 12, 1, 2); g.fillStyle = '#fff6e6'; g.fillRect(x + [10, 18, 26][this.emisora], y + 12, 1, 2); }
    this.notas.forEach((n) => { g.globalAlpha = n.v > 1.7 ? 0.5 : 1; g.drawImage(radio.img, 190 + n.cual * 9, 0, 9, 11, x + Math.round(n.x + 3 * Math.sin(n.v * 3 + n.m)), y - 4 - Math.round(15 * n.v), 9, 11); });
    g.globalAlpha = 1;
  }
}

// ---------- La calcomanía del golpe y la puertita ----------
export const CALCO = [117, 204, 19, 17], PUERTITA = [160, 158, 21, 15];
export class Vida {
  constructor(q) {
    this.q = q; this.radio = new Radio(); this.t = 0; this.abierta = false; this.impacto = 9;
    this.gato = new Gato({ ...q, radio: () => this.lugar() });
    const llega = () => q.repintar();
    this.laminas = { gato: new Lamina('gato', llega), radio: new Lamina('radio', llega), cosas: new Lamina('cosas', llega) };
  }
  lugar() { return lugarDelRadio(this.q.ver()); }
  pasar(dt) { this.t += dt; this.impacto += dt; if (!this.q.quieto()) this.gato.pasar(dt); this.radio.pasar(dt, this.q.emisora(), this.q.pulso()); }
  // capa: atras (detrás de los productos), acera (detrás del hidrante) o frente.
  pintar(g, capa, { luz, sombra, X0, Y0 }) {
    const color = luzDeCalle(luz, sombra), oscuro = sombra > 0.3 || ['noche', 'madrugada', 'anochecer'].includes(luz.t < 0.5 ? luz.a : luz.b), { cosas } = this.laminas;
    this.gato.pintar(g, capa, this.laminas, color, oscuro, X0, Y0);
    if (capa === 'atras') {
      const hoja = cosas.con(color), listo = this.q.hayGolpe();
      if (!hoja) return;
      const [x, y, w, h] = CALCO, salta = listo && !this.q.quieto() && this.t % 1.4 < 0.18 ? 1 : 0;
      // Mientras queda un golpe, la calcomanía se ve con su propio color; después lleva una curita.
      g.drawImage(listo ? cosas.img : hoja, listo ? 88 : 107, 0, w, h, x - X0, y - Y0 - salta, w, h);
      if (this.abierta) g.drawImage(cosas.img, 126, 0, 21, 15, PUERTITA[0] - X0, PUERTITA[1] - Y0, 21, 15);
      // Un destello que cruza la placa cada tanto: algo hay detrás.
      else if (!this.q.quieto()) { const k = this.t % 17; if (k < 0.5) { g.fillStyle = '#8ffcf0'; g.globalAlpha = 0.75; const d = Math.floor(k * 38); for (let i = 0; i < 11; i++) { const a = d - Math.floor(i / 2); if (a >= 1 && a < 18) g.fillRect(PUERTITA[0] + 1 + a - X0, PUERTITA[1] + 2 + i - Y0, 2, 1); } g.globalAlpha = 1; } }
    }
    if (capa === 'frente') {
      // Con poco movimiento nadie llama a pasar(): el radio se entera aquí de qué emisora hay.
      if (this.q.quieto()) this.radio.emisora = this.q.emisora();
      this.radio.pintar(g, this.laminas, color, this.lugar(), X0, Y0);
      if (this.impacto < 0.28 && !this.q.quieto()) this.estrella(g, CALCO[0] + 9 - X0, CALCO[1] + 8 - Y0);
    }
  }
  // El golpe: rayitas que salen de donde pegó.
  estrella(g, x, y) { const u = this.impacto / 0.28; for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI + 0.3, r0 = 9 + 15 * u, r1 = r0 + 8 * (1 - u); for (let r = r0; r < r1; r++) { g.fillStyle = k % 2 ? '#ffd479' : '#fff6e6'; g.fillRect(Math.round(x + r * Math.cos(a)), Math.round(y + r * Math.sin(a)), 2, 2); } } }
}
