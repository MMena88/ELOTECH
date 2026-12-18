// Los dibujos de cada producto: el chico (22 por 26) va en la máquina y en las listas, y el grande (96 por 72) en su ficha.
// Los productos de GUME ya tienen el suyo. Para cualquier otro se hace uno con su foto, o una cajita con su letra.
const AQUI = new URL('./arte/', import.meta.url).href;
const CHICO = [22, 26], GRANDE = [96, 72];
// Cada modelo: cómo se reconoce por el nombre, el dibujo que lleva si no dice color, y los colores que tiene.
const MODELOS = [
  [/airpods/, 0], [/apple watch|watch se/, 1], [/timebox|divoom/, 2], [/dji|mic mini/, 3],
  [/echo ?spot/, 4, [[/azul|ocean|oceano|blue/, 5], [/blanco|white/, 6], [/negro|black/, 4]]],
  [/fire ?tv.*4k|4k.*fire/, 8], [/fire ?tv/, 7], [/echo ?time/, 9],
  [/sway|freesip/, 10, [[/denim/, 10], [/daybreak/, 11], [/beach/, 12], [/dreamy/, 14], [/blanco|white/, 13]]],
  [/slider.*\b20\b|\b20 ?oz/, 20, [[/rosado|pink/, 20], [/verde|green/, 21], [/blanco|white/, 22], [/negro|black/, 23]]],
  [/anker.*magsafe|maggo|power ?bank|bateria (portatil|externa|magnetica)/, 24], [/smart ?glasses|sunglasses|lentes|gafas|anteojos/, 25], [/yeti (gx|orb|nano|x\b)|blue yeti|microfono|microphone/, 26],
  [/slider/, 17, [[/denim/, 15], [/magenta/, 17], [/cozy|cocoa|grey|gris|brown|cafe/, 18], [/peach|durazno/, 19], [/pink|rosado/, 16]]]
];
const llano = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// El número de dibujo de un producto, o -1. El color sale del nombre y, si no lo dice, del archivo de su foto.
export function numero(p) {
  const nombre = llano(p.nombre), foto = llano((p.imagen || '').split('/').pop()).replace(/[-_]/g, ' ');
  const m = MODELOS.find(([r]) => r.test(nombre + ' ' + llano(p.marca))) || MODELOS.find(([r]) => foto && r.test(foto));
  if (!m) return -1;
  const tono = (t) => ((m[2] || []).find(([r]) => r.test(t)) || [])[1];
  return tono(nombre) ?? tono(foto) ?? m[1];
}

export const lienzo = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').imageSmoothingEnabled = false;
  return c;
};
const traer = (src) => new Promise((si, no) => { const i = new Image(); i.onload = () => si(i); i.onerror = no; i.src = src; });
const hojas = {};
export const hoja = (n) => hojas[n] || (hojas[n] = traer(AQUI + n + '.webp'));

// Contorno de tinta alrededor de lo que ya está dibujado.
function contorno(c, tinta = '#14184e') {
  const s = lienzo(c.width, c.height), g = s.getContext('2d'), d = c.getContext('2d');
  g.drawImage(c, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = tinta;
  g.fillRect(0, 0, c.width, c.height);
  d.globalCompositeOperation = 'destination-over';
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, y]) => d.drawImage(s, x, y));
  d.globalCompositeOperation = 'source-over';
  return c;
}
// Una foto hecha cuadritos: se achica por mitades para que no pierda forma y se apoya abajo.
function pixelada(img, [w, h]) {
  const an = img.naturalWidth || 1, al = img.naturalHeight || 1, k = Math.min((w - 4) / an, (h - 5) / al), fw = Math.max(1, Math.round(an * k)), fh = Math.max(1, Math.round(al * k));
  let de = img, a = an, b = al;
  while (a / 2 > fw && b / 2 > fh) {
    const t = lienzo(Math.round(a / 2), Math.round(b / 2)), g = t.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.drawImage(de, 0, 0, t.width, t.height);
    de = t; a = t.width; b = t.height;
  }
  const c = lienzo(w, h), g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  // Pintarla varias veces deja los bordes firmes en vez de borrosos.
  for (let i = 0; i < 4; i++) g.drawImage(de, Math.round((w - fw) / 2), h - 1 - fh, fw, fh);
  return contorno(c);
}
// Sin foto: una cajita de su propio color con la primera letra del nombre.
const CAJAS = [['#f7b25a', '#c9743e', '#ffe1a0'], ['#4fe0a0', '#239069', '#b8ffe0'], ['#ff8a96', '#b84a6c', '#ffd0d4'], ['#8f7bff', '#5640b8', '#d2c8ff'], ['#57b0f2', '#2f68bd', '#c0e6ff'], ['#f3e2c6', '#b79a7c', '#fffaf0']];
function caja(p, [w, h]) {
  const c = lienzo(w, h), g = c.getContext('2d'), z = w > 40 ? 3 : 1, an = 16 * z, al = 17 * z, x = Math.round((w - an) / 2), y = h - 1 - al, semilla = [...String(p.id || p.nombre)].reduce((a, q) => (a * 31 + q.charCodeAt(0)) >>> 0, 7), [medio, oscuro, claro] = CAJAS[semilla % CAJAS.length];
  const r = (col, a, b, e, f) => { g.fillStyle = col; g.fillRect(x + a * z, y + b * z, e * z, f * z); };
  r(medio, 0, 0, 16, 17); r(claro, 0, 0, 16, 3); r(oscuro, 0, 3, 16, 1); r(oscuro, 13, 4, 3, 13); r(oscuro, 0, 16, 16, 1); r(claro, 1, 4, 1, 12);
  g.fillStyle = '#14184e';
  g.font = `${16 * z}px VT323, monospace`;
  g.textAlign = 'center';
  g.fillText((p.nombre || '?').trim().charAt(0).toUpperCase(), x + 7 * z, y + 14 * z);
  return contorno(c);
}

const hechos = new Map();
async function hacer(p, tam, hojaDe, porFila) {
  const i = numero(p);
  if (i >= 0) {
    const c = lienzo(...tam), img = await hoja(hojaDe);
    c.getContext('2d').drawImage(img, (i % porFila) * tam[0], Math.floor(i / porFila) * tam[1], tam[0], tam[1], 0, 0, tam[0], tam[1]);
    return c;
  }
  if (p.imagen) { try { return pixelada(await traer(p.imagen), tam); } catch (e) {} }
  try { await document.fonts.load('16px VT323'); } catch (e) {}
  return caja(p, tam);
}
const guardado = (clase, p, tarea) => {
  const llave = [clase, p.id, p.nombre, p.imagen].join('|');
  if (!hechos.has(llave)) hechos.set(llave, tarea());
  return hechos.get(llave);
};
export const chico = (p) => guardado('chico', p, () => hacer(p, CHICO, 'chicos', 8));
export const grande = (p) => guardado('grande', p, () => hacer(p, GRANDE, 'grandes', 6));

// El mismo dibujo cada vez más adentro de la máquina: "pasos" copias en fila, cada una un poco más azul.
export function hondo(c, pasos, cuanto, color = '#2c55b8') {
  const t = lienzo(c.width * pasos, c.height), g = t.getContext('2d');
  for (let k = 0; k < pasos; k++) g.drawImage(c, k * c.width, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = color;
  for (let k = 1; k < pasos; k++) { g.globalAlpha = Math.min(0.62, cuanto * k); g.fillRect(k * c.width, 0, c.width, c.height); }
  return t;
}
// Pinta los dibujos chicos de una lista recién puesta en la página.
export function pintarMinis(raiz, producto) {
  raiz.querySelectorAll('canvas[data-mini]').forEach(async (c) => {
    const p = producto(c.dataset.mini);
    if (!p) return;
    const d = await chico(p), g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    g.drawImage(d, 0, 0);
  });
}
export const mini = (id) => `<canvas class="mini" width="22" height="26" data-mini="${id}" aria-hidden="true"></canvas>`;
