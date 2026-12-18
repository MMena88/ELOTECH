// El fuego del más vendido. Sale de la silueta del producto: lenguas de ruido que suben y se cortan en cinco colores planos, un punto por píxel.
const TONOS = [[0.1, 150, 30, 58], [0.24, 226, 62, 40], [0.46, 255, 126, 34], [0.7, 255, 190, 62], [0.93, 255, 243, 178]].map(([desde, r, g, b]) => [desde, (255 << 24 | b << 16 | g << 8 | r) >>> 0]);
const LUMBRE = (90 << 24 | 40 << 16 | 120 << 8 | 255) >>> 0, BRASA = (48 << 24 | 40 << 16 | 110 << 8 | 255) >>> 0;
// Siempre la misma red: es la llama elegida.
const RED = (() => { let s = 20261218; return Float32Array.from({ length: 4096 }, () => (s = s * 16807 % 2147483647) / 2147483647); })();
function ruido(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = (m, n) => RED[(n & 63) << 6 | (m & 63)];
  return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - v) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * v;
}

// La silueta de un dibujo: qué puntos ocupa. "acostado" la gira como cae en la bandeja.
export function silueta(img, x, y, w, h, acostado = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, x, y, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, hay = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let a = 0; a < w; a++) if (d[(y * w + a) * 4 + 3] > 100) hay[acostado ? a * h + h - 1 - y : y * w + a] = 1;
  return acostado ? { w: h, h: w, hay } : { w, h, hay };
}

export class Fuego {
  // atras y frente: los lienzos de cada lado del producto. e: cuánto más grande es este dibujo que el de la vitrina.
  constructor(atras, frente, { arriba = 18, lado = 5, e = 1 } = {}) { Object.assign(this, { atras, frente, arriba, lado, e, vivas: [] }); }
  poner(s) {
    const { arriba, lado, e } = this, W = s.w + 2 * lado, H = s.h + arriba;
    [this.atras, this.frente].forEach((c) => { c.width = W; c.height = H; });
    this.W = W; this.H = H;
    this.cuadros = [this.atras, this.frente].map((c) => { const g = c.getContext('2d'), d = g.createImageData(W, H); return { g, d, p: new Uint32Array(d.data.buffer) }; });
    const llena = (x) => { for (let y = 0; y < s.h; y++) if (s.hay[y * s.w + x]) return y; return -1; };
    let izq = s.w, der = -1, piso = 0;
    for (let x = 0; x < s.w; x++) if (llena(x) >= 0) { izq = Math.min(izq, x); der = Math.max(der, x); }
    for (let i = 0; i < s.hay.length; i++) if (s.hay[i]) piso = Math.max(piso, Math.floor(i / s.w));
    this.piso = piso + arriba;
    // De cada columna, desde qué fila arde por detrás; a los lados, un par de columnas que arden desde el suelo.
    this.nace = new Float32Array(W).fill(-1);
    this.delante = new Float32Array(W).fill(-1);
    // Cerca de los bordes del producto las lenguas son más bajas, para que el fuego termine en punta y no en pared.
    this.talla = new Float32Array(W).fill(1);
    for (let x = 0; x < W; x++) {
      const c = x - lado, t = c >= 0 && c < s.w ? llena(c) : -1, falta = c < izq ? izq - c : c > der ? c - der : 0;
      const q = Math.min(1, (Math.min(c - izq, der - c) + 0.5) / (6 * e));
      if (t >= 0) { this.nace[x] = Math.min(t + arriba + 3 * e, this.piso); this.talla[x] = 0.3 + 0.7 * q * (2 - q); }
      else if (falta && falta <= 3 * e) { this.nace[x] = this.piso - Math.round(falta / 2); this.talla[x] = 1.15 - 0.75 * falta / (3 * e); }
      if (falta <= 2 * e) this.delante[x] = this.piso;
    }
    this.centro = lado + (izq + der) / 2; this.medio = (der - izq) / 2;
  }
  lengua(p, nace, alto, t, sem, calor) {
    const { W, e } = this;
    for (let x = 0; x < W; x++) {
      const y0 = nace[x];
      if (y0 < 0) continue;
      const h = alto * (sem ? 1 : this.talla[x]) * (0.5 + 0.75 * ruido(x / (3.6 * e) + sem, t * 1.35 + sem));
      for (let y = y0, fin = Math.max(0, Math.floor(y0 - h * 1.7)); y >= fin; y--) {
        const u = (y0 - y) / h, v = (1.02 - u) * calor + (0.62 * ruido(x / (3.4 * e) + sem, y / (5.2 * e) + t * 3.1) + 0.38 * ruido(x / (1.9 * e) + 7 + sem, y / (2.9 * e) + t * 4.6) - 0.52) * 1.15;
        for (let k = TONOS.length - 1; k >= 0; k--) if (v > TONOS[k][0]) { p[y * W + x] = TONOS[k][1]; break; }
      }
    }
  }
  // Un cuadro en el segundo t.
  pintar(t) {
    if (!this.cuadros) return;
    const { W, H, e } = this, [a, f] = this.cuadros;
    a.p.fill(0); f.p.fill(0);
    // Resplandor en la pared de atrás, en dos escalones
    const late = 1 + 0.06 * Math.sin(t * 9) + 0.05 * Math.sin(t * 5.3), cy = this.piso - 9 * e;
    for (let y = 0; y <= Math.min(H - 1, this.piso); y++) for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - this.centro) / (this.medio + 5 * e), (y - cy) / (17 * e)) / late;
      if (d < 1) a.p[y * W + x] = d < 0.74 ? LUMBRE : BRASA;
    }
    this.lengua(a.p, this.nace, 15 * e, t, 0, 1);
    this.lengua(f.p, this.delante, 5.5 * e, t, 20, 0.94);
    // Chispas que se sueltan y se apagan subiendo
    if (this.vivas.length < 4 + e && Math.random() < 0.3) this.vivas.push({ x: this.centro + (Math.random() - 0.5) * 2 * this.medio, nace: t, sube: (16 + 12 * Math.random()) * e, dura: 0.5 + 0.7 * Math.random(), mece: Math.random() * 6 });
    this.vivas = this.vivas.filter((s) => t >= s.nace && t - s.nace < s.dura);
    this.vivas.forEach((s) => {
      const q = t - s.nace, x = Math.round(s.x + 2 * e * Math.sin(q * 7 + s.mece)), y = Math.round(this.piso - 14 * e - s.sube * q), k = q / s.dura;
      for (let i = 0; i < Math.max(1, e - 1); i++) for (let j = 0; j < Math.max(1, e - 1); j++) if (x + i >= 0 && x + i < W && y + j >= 0 && y + j < H) a.p[(y + j) * W + x + i] = TONOS[k < 0.4 ? 4 : k < 0.7 ? 3 : 2][1];
    });
    [a, f].forEach((c) => c.g.putImageData(c.d, 0, 0));
  }
  limpiar() { if (this.cuadros) this.cuadros.forEach((c) => { c.p.fill(0); c.g.putImageData(c.d, 0, 0); }); }
}
