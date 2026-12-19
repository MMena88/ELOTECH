import { CLIMAS, azar } from './cielo.mjs';

// Todo lo que suena se hace aquí mismo, sin archivos: la ciudad, un poco de viento, la lluvia y los truenos.
const VOLUMEN_RADIO = 0.2;
// Piezas para armarlo: volumen, lado, filtro, varias cosas en fila, un ruido que da vueltas y una curva que mueve una perilla.
function piezas(ctx) {
  const nivel = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const lado = (v) => { const p = ctx.createStereoPanner(); p.pan.value = v; return p; };
  const filtro = (tipo, hz, q = 0.5) => { const f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.automationRate = 'k-rate'; f.frequency.value = hz; f.Q.value = q; return f; };
  const tren = (...nodos) => nodos.reduce((a, b) => (a.connect(b), b));
  const suena = (buf, paso = 1, desde = 0) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = paso; s.start(0, desde); return s; };
  const curvas = (...datos) => tren(suena(soplos(ctx, ...datos), 0.005), ctx.createChannelSplitter(datos[1]));
  const mueve = (curva, canal, cuanto, perilla) => { const g = nivel(cuanto); curva.connect(g, canal); g.connect(perilla); };
  return { nivel, lado, filtro, tren, suena, curvas, mueve };
}
function aire(ctx, segundos, canales) {
  const sr = 22050, n = segundos * sr, cola = sr / 2, buf = ctx.createBuffer(canales, n, sr);
  for (let c = 0; c < canales; c++) {
    const d = buf.getChannelData(c), x = new Float32Array(n + cola);
    let a = 0, b = 0, e = 0;
    for (let i = 0; i < x.length; i++) {
      const w = Math.random() * 2 - 1;
      a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; e = 0.57 * e + w * 1.0526913;
      x[i] = (a + b + e + w * 0.1848) * 0.2;
    }
    d.set(x.subarray(0, n));
    // El final se funde con el principio, para que la vuelta no se oiga.
    for (let i = 0; i < cola; i++) d[i] = x[i] * Math.sqrt(i / cola) + x[n + i] * Math.sqrt(1 - i / cola);
  }
  return buf;
}
// Curvas de 0 a 1 que dicen cuánto sopla: una marea lenta con un temblor encima. Cada onda da vueltas completas, así que cierran sin salto.
function soplos(ctx, segundos, canales, fuerza, temblor) {
  const n = segundos * 40, buf = ctx.createBuffer(canales, n, 8000);
  // Siempre las mismas ráfagas: es la toma elegida.
  let toma = 226715;
  const azar = () => (toma = toma * 16807 % 2147483647) / 2147483647;
  const suma = (vueltas, caida) => {
    const ondas = vueltas.map((k) => [k * 2 * Math.PI / n, azar() * 2 * Math.PI, Math.pow(k, -caida)]);
    const v = Array.from({ length: n }, (_, i) => ondas.reduce((s, [k, f, p]) => s + p * Math.sin(k * i + f), 0));
    const lo = Math.min(...v), hi = Math.max(...v);
    return v.map((s) => (s - lo) / (hi - lo));
  };
  for (let c = 0; c < canales; c++) {
    const lento = suma([2, 3, 5, 8, 13], 0.35), vivo = suma([21, 34, 55, 89, 144, 233, 377], 0.06), d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) d[i] = Math.pow(lento[i], fuerza) * (1 - temblor + temblor * vivo[i]);
  }
  return buf;
}
// El viento: aire que sopla en ráfagas lentas y, muy bajito, cinco notas que canta ese mismo aire.
const NOTAS = [220, 329.63, 440, 493.88, 659.26];
function crearViento(ctx, salida) {
  const { nivel, lado, filtro, tren, suena, curvas, mueve } = piezas(ctx);
  // Un solo ruido alcanza: las ráfagas lo toman desde otro punto, una de cada lado.
  const soplido = aire(ctx, 11, 2), ancho = suena(soplido), par = tren(suena(soplido, 0.94, 5), ctx.createChannelSplitter(2)), [izq, der] = [0, 1].map((k) => { const g = nivel(1); par.connect(g, k); return g; });
  const soplo = curvas(53, 4, 1.3, 0.55), turno = curvas(61, NOTAS.length, 2, 0.3), mezcla = nivel(1);
  tren(mezcla, filtro('highpass', 110, 0.6), filtro('lowpass', 5200, 0.5), salida);

  // Cuerpo: el rumor bajo y constante.
  const cuerpo = filtro('lowpass', 400, 0.4), cuerpoN = nivel(0.45);
  tren(ancho, cuerpo, cuerpoN, mezcla); mueve(soplo, 0, 0.5, cuerpoN.gain); mueve(soplo, 0, 400, cuerpo.frequency);
  // Ráfagas, una a cada lado: cuanto más sopla, más fuerte y más agudo.
  [[izq, 1, -0.5, 400], [der, 2, 0.5, 480]].forEach(([ruido, canal, donde, hz]) => {
    const f = filtro('bandpass', hz, 1.7), a = nivel(0), b = nivel(0);
    tren(ruido, f, a, b, lado(donde), mezcla); mueve(soplo, canal, 1.15, a.gain); mueve(soplo, canal, 1, b.gain); mueve(soplo, canal, 460, f.frequency);
  });
  // Hojas: apenas un poco de aire fino encima.
  const hojas = nivel(0);
  tren(der, filtro('bandpass', 3000, 0.6), hojas, lado(0.25), mezcla); mueve(soplo, 3, 0.055, hojas.gain);
  // Canto: las notas entran y salen de a una, siempre por debajo del viento.
  NOTAS.forEach((hz, k) => {
    const g = nivel(0);
    tren(k % 2 ? izq : der, filtro('bandpass', hz, 30), g, lado((k - 2) * 0.28), mezcla); mueve(turno, k, 1.2 - k * 0.12, g.gain);
  });
}
// Lluvia hecha igual que el viento: un siseo parejo, cientos de gotitas secas y, de vez en cuando, una más gorda que cae en lata.
function gotas(ctx, segundos) {
  const sr = 22050, n = segundos * sr, buf = ctx.createBuffer(2, n, sr), izq = buf.getChannelData(0), der = buf.getChannelData(1);
  const caen = (cuantas, hz, razon, cola, masCola, piso, fuerza, pocas) => {
    for (let k = 0; k < segundos * cuantas; k++) {
      const desde = Math.floor(Math.random() * n), w = 2 * Math.PI * hz * Math.pow(razon, Math.random()) / sr, tau = (cola + masCola * Math.random() ** 2) * sr;
      const a = piso + fuerza * Math.random() ** pocas, lado = Math.random() * Math.PI / 2, i0 = a * Math.cos(lado), d0 = a * Math.sin(lado), fase = Math.random() * 6;
      for (let i = 0; i < tau * 6; i++) { const v = Math.sin(fase + w * i) * Math.exp(-i / tau), j = (desde + i) % n; izq[j] += v * i0; der[j] += v * d0; }
    }
  };
  caen(132, 1573, 4.4, 0.00076, 0.0019, 0.05, 0.6, 3.8);
  caen(6, 1150, 2.2, 0.01, 0.012, 0.015, 0.08, 3);
  return buf;
}
function crearLluvia(ctx, salida) {
  const { nivel, filtro, tren, suena } = piezas(ctx);
  const mezcla = filtro('lowpass', 7200), siseo = suena(aire(ctx, 7, 2));
  mezcla.connect(salida);
  tren(siseo, filtro('highpass', 1030), filtro('lowpass', 6800), nivel(0.5), mezcla);
  tren(siseo, filtro('lowpass', 620), nivel(0.13), mezcla);
  tren(suena(gotas(ctx, 9)), filtro('highpass', 500), nivel(0.72), mezcla);
}
// La ciudad: un rumor que no para, motores que se oyen a unas cuadras y carros que pasan por la calle de al lado.
// Cuánto suena cada tono en una calle, en decibeles: de 31 a 8000 Hz, por tercios de octava.
const CALLE = [-5, -2, 0, 1, -1, -5, -8, -9, -9, -10, -11, -12, -13, -10.4, -6.9, -5.6, -8.9, -12.4, -16, -18, -20, -21, -22, -25, -28];
// Ruido con esa curva y las fases al azar. Se calcula por partes, para no trabar la pantalla, y cierra solo: la vuelta no se oye.
async function ruidoDeCalle(ctx) {
  const n = 1 << 18, sr = 22050, re = new Float32Array(n), im = new Float32Array(n), respira = () => new Promise((r) => setTimeout(r));
  let suma = 0;
  for (let k = 285; k < n / 2; k++) {
    if (k % 30000 === 0) await respira();
    const x = Math.max(0, Math.min(23.999, Math.log2(k * sr / n / 31.5) * 3)), j = Math.floor(x), m = Math.pow(10, (CALLE[j] + (CALLE[j + 1] - CALLE[j]) * (x - j)) / 20) / Math.sqrt(k);
    for (const q of [k, n - k]) { const a = 2 * Math.PI * Math.random(); re[q] = m * Math.cos(a); im[q] = m * Math.sin(a); }
    suma += m * m;
  }
  await respira();
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) { const a = re[i], c = im[i]; re[i] = re[j]; im[i] = im[j]; re[j] = a; im[j] = c; }
  }
  for (let l = 2; l <= n; l *= 2) {
    const h = l / 2, c = Float64Array.from({ length: h }, (_, k) => Math.cos(2 * Math.PI * k / l)), s = Float64Array.from({ length: h }, (_, k) => Math.sin(2 * Math.PI * k / l));
    if (l > 64) await respira();
    for (let i = 0; i < n; i += l) for (let k = 0, p = i, q = i + h; k < h; k++, p++, q++) {
      const x = re[q] * c[k] - im[q] * s[k], y = re[q] * s[k] + im[q] * c[k];
      re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y;
    }
  }
  await respira();
  const buf = ctx.createBuffer(2, n, sr), g = 0.2 / Math.sqrt(suma);
  [re, im].forEach((v, c) => { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = v[i] * g; });
  return buf;
}
// Cuánto se mueve la calle a cada hora, de 0 a 23: hora pico en la mañana y en la tarde, casi nadie de madrugada.
const TRAFICO = [0.36, 0.26, 0.2, 0.2, 0.3, 0.55, 0.85, 1, 1, 0.9, 0.8, 0.85, 0.95, 0.9, 0.85, 0.85, 0.95, 1, 1, 0.9, 0.78, 0.66, 0.55, 0.45];
async function crearCiudad(ctx, salida) {
  const { nivel, lado, filtro, tren, suena, curvas, mueve } = piezas(ctx);
  const ruido = await ruidoDeCalle(ctx);

  // Rumor: va y viene despacio, y cuando sube también se aclara.
  const marea = curvas(71, 2, 1, 0.35), lejos = filtro('lowpass', 2200, 0.5), rumor = nivel(0.76), fondo = nivel(0.7);
  tren(suena(ruido), lejos, filtro('lowpass', 2870, 0.5), rumor, fondo, salida);
  mueve(marea, 0, 0.74, rumor.gain); mueve(marea, 1, 740, lejos.frequency);

  // Algo con motor que se acerca, pasa y se va.
  const pasa = (t, { tarda, fuerza, peso, va, llanta, motor, brillo, desde = 0 }) => {
    const n = 80, dura = 9.2 * tarda * (1 - desde), hacia = Math.random() < 0.5 ? -va : va, curva = (f) => Float32Array.from({ length: n }, (_, i) => f(desde + (1 - desde) * i / (n - 1)));
    const donde = (u) => (u - 0.5) * 9.2, cerca = (u) => 1 / Math.sqrt(1 + donde(u) ** 2), g = nivel(0), p = lado(0), abre = [filtro('lowpass', 640, 0.6)];
    if (llanta) abre.push(filtro('lowpass', 640, 0.5));
    tren(...abre, g, p, salida);
    g.gain.setValueCurveAtTime(curva((u) => fuerza * Math.pow(cerca(u), 1.6) * Math.pow(Math.sin(Math.PI * Math.min(1, u)), 0.8)), t, dura);
    p.pan.setValueCurveAtTime(curva((u) => hacia * donde(u) * cerca(u)), t, dura);
    abre.forEach((f) => f.frequency.setValueCurveAtTime(curva((u) => 640 + 7800 * brillo * Math.pow(cerca(u), 1.6)), t, dura));
    if (llanta) {
      const s = ctx.createBufferSource();
      s.buffer = ruido; s.loop = true;
      tren(s, filtro('highpass', 240 * (1 - 0.4 * peso), 0.5), nivel(2.07 * llanta), abre[0]); s.start(t, azar(0, 11)); s.stop(t + dura);
    }
    // El motor acelera, a veces cambia de marcha, y el tono cae cuando pasa enfrente.
    const tono = 78 * (1 - 0.3 * peso) * azar(0.8, 1.2), sube = azar(0.07, 0.28) * (Math.random() < 0.85 ? 1 : -0.6), cambio = Math.random() < 0.59 ? azar(0.25, 0.75) : 9, o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueCurveAtTime(curva((u) => tono * (u < cambio ? 1 + sube * u / Math.min(1, cambio) : 1 + sube * (u - cambio) * 1.2 - 0.12 * Math.min(1, (u - cambio) * 14)) * (1 - 0.06 * donde(u) * cerca(u)) * azar(0.996, 1.004)), t, dura);
    tren(o, filtro('lowpass', 364 * (1 - 0.3 * peso), 0.3), nivel(0.33 * motor * (1 + 0.6 * peso)), abre[0]); o.start(t); o.stop(t + dura);
  };
  // Con la calle mojada, las llantas suenan más y más claras.
  const carro = (t, agua, desde) => { const bus = Math.random() < 0.16; pasa(t, { desde, tarda: 1.39 * azar(0.7, 1.4) * (bus ? 1.5 : 1), fuerza: azar(0.4, 1), peso: bus ? 1 : azar(0, 0.3), va: 0.75, llanta: 1 + 0.5 * agua, motor: 1, brillo: azar(0.5, 1) * (1 + 0.5 * agua) }); };
  const motor = (t) => pasa(t, { tarda: azar(0.7, 1.3), fuerza: azar(0.22, 0.43), peso: azar(0, 0.6), va: 0.37, motor: 0.88, brillo: 0.12 });

  // Un pito lejano: dos notas que chocan un poco y rebotan apenas entre los edificios.
  const voz = ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.75, 0.5, 0.4, 0.42, 0.2, 0.1, 0.08]), { disableNormalization: true }), rebota = nivel(0.3);
  [[0.17, -0.5, 0.42], [0.31, 0.55, 0.36]].forEach(([s, donde, v]) => { const d = ctx.createDelay(1); d.delayTime.value = s; tren(rebota, d, nivel(v), lado(donde), salida); tren(d, nivel(0.38), d); });
  const pita = (t) => {
    const hz = azar(395, 440), g = nivel(0), cuerpo = filtro('lowpass', 2400, 0.5), p = lado(azar(-0.7, 0.7)), fuerza = azar(0.045, 0.08);
    let s = t;
    (Math.random() < 0.6 ? [azar(0.1, 0.18), azar(0.18, 0.4)] : [azar(0.25, 0.5)]).forEach((d) => { g.gain.setTargetAtTime(fuerza, s, 0.02); g.gain.setTargetAtTime(0, s + d, 0.02); s += d + azar(0.1, 0.15); });
    tren(cuerpo, g, p, salida); p.connect(rebota);
    [0.6, 1].forEach((v, k) => { const o = ctx.createOscillator(); o.setPeriodicWave(voz); o.frequency.value = hz * (k ? 1.225 : 1); tren(o, nivel(v), cuerpo); o.start(t); o.stop(s + 0.3); });
  };

  // Cada cosa tiene su turno, en segundos a la hora pico. Al empezar ya viene un carro a medio camino.
  const turnos = [[carro, 6.4, 0], [motor, 2.4, 0], [pita, 42, 10]];
  let primero = 0.32;
  return (ahora, minuto, agua) => {
    const h = minuto / 60, i = Math.floor(h) % 24, trafico = TRAFICO[i] + (TRAFICO[(i + 1) % 24] - TRAFICO[i]) * (h % 1);
    fondo.gain.setTargetAtTime(0.55 + 0.45 * trafico, ahora, 3);
    turnos.forEach((x) => {
      if (ahora < x[2]) return;
      x[0](ahora + 0.05, agua, primero); primero = 0;
      x[2] = ahora + x[1] / trafico * azar(0.35, 1.65);
    });
  };
}
// Un trueno lejano: el mismo aire, muy grave, que llega en varias olas y se va apagando.
function crearTrueno(ctx, salida, fuerza) {
  const dura = 6.4 + 1.8 * Math.random(), n = Math.round(dura * 50), t = ctx.currentTime + 0.05, olas = [];
  for (let s = 0; s < dura - 1; s += 0.46 * (0.4 + 1.2 * Math.random())) olas.push([s, (0.4 + 0.6 * Math.random()) * Math.exp(-s / 5) * (1 - 0.25 * Math.exp(-s / 1.3))]);
  // Cada ola entra despacio, y encima va un temblor irregular: por eso rueda y no revienta.
  const temblor = Array.from({ length: Math.ceil(dura * 11.2) + 2 }, () => Math.random());
  let curva = Array.from({ length: n }, (_, i) => {
    const s = i / 50, k = s * 11.2, j = Math.floor(k), v = olas.reduce((m, [desde, alto]) => m + (s > desde ? alto * (1 - Math.exp((desde - s) / 0.47)) * Math.exp((desde - s) / 0.16) : 0), 0);
    return v * (0.55 + 0.45 * (temblor[j] + (temblor[j + 1] - temblor[j]) * (k - j))) * Math.min(1, (dura - s) / 1.5);
  });
  const alto = Math.max(...curva);
  curva = Float32Array.from(curva, (v, i) => (i && i < n - 1 ? v / alto * 0.38 * fuerza : 0));
  const ruido = ctx.createBufferSource(), g = ctx.createGain(), donde = ctx.createStereoPanner(), piso = ctx.createBiquadFilter();
  const graves = [0, 1].map(() => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0; f.frequency.setValueAtTime(1000, t); f.frequency.setTargetAtTime(200, t, 5); return f; });
  ruido.buffer = ctx.trueno || (ctx.trueno = aire(ctx, 5, 2));
  ruido.loop = true;
  piso.type = 'highpass'; piso.frequency.value = 45;
  donde.pan.value = 0.8 * Math.random() - 0.4;
  g.gain.setValueAtTime(0, t);
  g.gain.setValueCurveAtTime(curva, t, dura);
  [...graves, piso, g, donde, salida].reduce((a, b) => (a.connect(b), b), ruido);
  ruido.start(t, 4 * Math.random());
  ruido.stop(t + dura + 0.1);
}

// ---------- El radio ----------
// Tres emisoras hechas para esta calle. Cada archivo trae un cuarto de segundo de más a cada lado: así la vuelta cae en el mismo punto y no se oye.
const AQUI = new URL('.', import.meta.url).href, BORDE = 0.12;
export const EMISORAS = [{ nombre: 'LO-FI', dial: '88.1', archivo: 'lofi.mp3', largo: 53.333333 }, { nombre: 'NOCHE', dial: '94.5', archivo: 'noche.mp3', largo: 48 }, { nombre: 'CUMBIA', dial: '101.3', archivo: 'cumbia.mp3', largo: 46.829274 }];

// ---------- Ruiditos ----------
// Cada uno se arma y se bota al momento: un tono con su curva, o un soplo corto.
function efecto(ctx, salida) {
  const t0 = ctx.currentTime + 0.02;
  const tono = ({ tipo = 'triangle', hz, en = 0, dura, v, filtro }) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + en;
    o.type = tipo;
    [].concat(hz).forEach((f, i, a) => { if (!i) o.frequency.setValueAtTime(f, t); else o.frequency.exponentialRampToValueAtTime(f, t + dura * i / (a.length - 1)); });
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.012, dura / 5)); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    let fin = o;
    if (filtro) { const f = ctx.createBiquadFilter(); f.type = filtro[0]; f.Q.value = filtro[2] || 1; [].concat(filtro[1]).forEach((x, i, a) => { if (!i) f.frequency.setValueAtTime(x, t); else f.frequency.linearRampToValueAtTime(x, t + dura * i / (a.length - 1)); }); o.connect(f); fin = f; }
    fin.connect(g).connect(salida); o.start(t); o.stop(t + dura + 0.05);
  };
  const soplo = ({ en = 0, dura, v, hz, q = 1, tipo = 'bandpass' }) => {
    ctx.grano ??= (() => { const b = ctx.createBuffer(1, 22050, 22050), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = t0 + en;
    s.buffer = ctx.grano; f.type = tipo; f.frequency.value = hz; f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
    s.connect(f).connect(g).connect(salida); s.start(t, Math.random() * 0.5, dura + 0.02);
  };
  return { tono, soplo };
}
const RUIDOS = {
  maulla: ({ tono }) => { const k = azar(0.92, 1.12); tono({ tipo: 'sawtooth', hz: [560 * k, 900 * k, 820 * k, 700 * k, 430 * k], dura: 0.46, v: 0.13, filtro: ['bandpass', [900, 2100, 1900, 1300, 700], 2.2] }); tono({ hz: [560 * k, 900 * k, 820 * k, 700 * k, 430 * k], dura: 0.44, v: 0.06 }); },
  ronronea: ({ soplo, tono }) => { for (let i = 0; i < 30; i++) { const e = Math.sin(Math.PI * (i + 0.5) / 30); soplo({ en: i * 0.042, dura: 0.034, v: 0.34 * e, hz: 250, q: 0.8 }); if (i % 2) tono({ hz: 58, en: i * 0.042, dura: 0.034, v: 0.09 * e }); } },
  bufa: ({ soplo }) => soplo({ dura: 0.34, v: 0.09, hz: 3600, q: 0.7 }),
  golpe: ({ tono, soplo }) => {
    tono({ tipo: 'sine', hz: [132, 58, 46], dura: 0.26, v: 0.34 }); soplo({ dura: 0.05, v: 0.2, hz: 900, q: 0.6 });
    [[313, 0.3, 0.05], [487, 0.24, 0.04], [731, 0.2, 0.03], [1094, 0.14, 0.022], [1630, 0.1, 0.014]].forEach(([hz, dura, v]) => tono({ tipo: 'sine', hz, dura, v }));
    // Lo de adentro se queda temblando.
    for (let i = 0, s = 0.09; i < 9; i++, s += azar(0.025, 0.06)) soplo({ en: s, dura: 0.022, v: 0.11 * (1 - i / 10), hz: azar(2400, 4600), q: 5 });
  },
  cae: ({ tono, soplo }) => { tono({ hz: [740, 260], dura: 0.2, v: 0.06 }); tono({ tipo: 'sine', hz: [170, 80], en: 0.22, dura: 0.14, v: 0.22 }); soplo({ en: 0.22, dura: 0.04, v: 0.08, hz: 1400 }); },
  tecla: ({ tono }, k = 0) => tono({ tipo: 'square', hz: 520 * Math.pow(2, (k % 12) / 24), dura: 0.06, v: 0.045, filtro: ['lowpass', 2600] }),
  bip: ({ tono }) => [[880, 0], [1318.5, 0.09]].forEach(([hz, en]) => tono({ tipo: 'square', hz: [hz, hz * 1.04], en, dura: 0.08, v: 0.045, filtro: ['lowpass', 3200] })),
  premio: ({ tono }) => [523.25, 659.26, 783.99, 1046.5, 1318.5].forEach((hz, i) => tono({ tipo: 'square', hz, en: i * 0.075, dura: i === 4 ? 0.4 : 0.11, v: 0.05, filtro: ['lowpass', 3800] })),
  error: ({ tono }) => [196, 155.6].forEach((hz, i) => tono({ tipo: 'square', hz, en: i * 0.14, dura: 0.16, v: 0.06, filtro: ['lowpass', 1200] })),
  puerta: ({ tono, soplo }) => { soplo({ dura: 0.03, v: 0.24, hz: 2100, q: 3 }); tono({ hz: [300, 520], en: 0.03, dura: 0.09, v: 0.04 }); },
  dial: ({ tono, soplo }) => { soplo({ dura: 0.42, v: 0.07, hz: 1900, q: 0.8 }); tono({ tipo: 'sine', hz: [2400, 700, 1500, 900], dura: 0.4, v: 0.012 }); }
};

// El sonido de la calle: entra con el primer toque, sigue al clima y se queda callado si la persona lo apaga.
// "minuto" dice la hora que muestra la página, "escena" qué clima hay, y "avisar" se llama cuando empieza o para.
export class Sonido {
  constructor({ minuto, escena, avisar }) {
    Object.assign(this, { minuto, escena, avisar, suena: false, emisora: -1 });
    try { this.mudo = localStorage.getItem('gume-sonido') === 'no'; } catch (e) {}
    this.vista = () => { if (this.aire && this.suena) document.hidden ? this.aire.ctx.suspend() : this.aire.ctx.resume(); };
    document.addEventListener('visibilitychange', this.vista);
    // Si la página está abierta dos veces, suena solo la última que se tocó.
    try { this.canal = new BroadcastChannel('gume-sonido'); this.canal.onmessage = () => this.callar(); } catch (e) {}
  }
  poner(si) { if (si !== this.suena) { this.suena = si; this.avisar(si); } }
  sonar() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || (this.suena && this.aire.ctx.state === 'running')) return;
    this.quiere = true;
    clearTimeout(this.tAire);
    if (!this.aire) {
      const ctx = new AC(), [perilla, ciudad, viento, lluvia, radio, ruiditos] = [0, 1, 2, 3, 4, 5].map(() => ctx.createGain());
      [perilla, ciudad, viento, lluvia, radio, ruiditos].forEach((g) => { g.gain.value = 0; g.connect(g === perilla ? ctx.destination : perilla); });
      ruiditos.gain.value = 1;
      this.aire = { ctx, perilla, ciudad, viento, lluvia, radio, ruiditos };
      // Se arma un instante después, para no frenar lo que se tocó. Los carros salen según la hora que muestra la página.
      setTimeout(async () => {
        const calle = await crearCiudad(ctx, ciudad);
        setInterval(() => { if (ctx.state === 'running') calle(ctx.currentTime, this.minuto(), this.escena().meta.lluvia); }, 400);
        this.mezclar(0.5);
        setTimeout(() => crearViento(ctx, viento), 300);
      }, 90);
    }
    const { ctx, perilla } = this.aire;
    perilla.gain.setTargetAtTime(1, ctx.currentTime + 0.1, 1.3);
    ctx.resume().then(() => { if (!this.quiere) return ctx.suspend(); this.poner(true); if (this.canal) this.canal.postMessage(1); }, () => {});
  }
  // Cada clima tiene su balance: la ciudad adelante y el viento apenas; cuando llueve, los dos bajan y se queda adelante la lluvia.
  mezclar(lento) {
    const a = this.aire, { meta, clima, tiempo, prisa } = this.escena();
    if (!a) return;
    const t = a.ctx.currentTime, agua = meta.lluvia, yaLlueve = lento !== undefined || tiempo.lluvia > 0.1;
    if (agua && !a.gotas) { a.gotas = true; setTimeout(() => crearLluvia(a.ctx, a.lluvia), 120); }
    // El agua tarda en llegar lo que tardan las nubes.
    const cuando = t + (agua && !yaLlueve ? 4.5 / prisa : 0), paso = lento ?? 2.4 / prisa;
    // Con el radio prendido la ciudad se hace a un lado.
    const cede = this.emisora >= 0 ? 0.62 : 1;
    ['ciudad', 'viento'].forEach((k) => a[k].gain.setTargetAtTime(CLIMAS[clima][k] * cede, cuando, paso));
    a.lluvia.gain.setTargetAtTime(agua ? 0.06 + 0.16 * agua : 0, cuando, paso);
  }
  tronar(fuerza) {
    const a = this.aire;
    if (a && this.suena && a.ctx.state === 'running') crearTrueno(a.ctx, a.perilla, fuerza);
  }
  // Un ruidito, solo si el sonido está encendido.
  ruido(cual, dato) { const a = this.aire; if (a && this.suena && a.ctx.state === 'running') RUIDOS[cual](efecto(a.ctx, a.ruiditos), dato); }
  // ---- Radio ----
  // La emisora que se está oyendo: ninguna si el sonido está apagado.
  get alAire() { return this.suena || this.quiere ? this.emisora : -1; }
  // k: qué emisora, o -1 para apagarlo. Prenderlo enciende también el sonido: la persona lo pidió.
  async sintonizar(k) {
    const turno = this.turno = (this.turno || 0) + 1;
    this.emisora = k;
    if (k >= 0 && (this.mudo || !this.suena)) { if (this.mudo) this.alternar(); else this.sonar(); }
    const a = this.aire;
    if (!a) return;
    this.mezclar(0.8);
    a.radio.gain.setTargetAtTime(0, a.ctx.currentTime, 0.06);
    const viejo = this.disco; this.disco = null;
    if (viejo) setTimeout(() => { viejo.stop(); viejo.disconnect(); }, 400);
    if (k < 0) return;
    setTimeout(() => this.ruido('dial'), this.suena ? 0 : 250);
    const e = EMISORAS[k];
    let datos;
    try { datos = await (await fetch(AQUI + e.archivo)).arrayBuffer(); if (turno === this.turno) datos = await new Promise((si, no) => a.ctx.decodeAudioData(datos, si, no)); } catch (x) { if (turno === this.turno) { this.emisora = -1; this.mezclar(0.8); this.avisar(); } return; }
    // Mientras cargaba, pudo cambiar de emisora o apagarlo.
    if (turno !== this.turno) return;
    if (!a.bocina) {
      // Suena como un radio en la acera: sin graves hondos, un poco de cuerpo al medio y hacia un lado.
      const { filtro, lado, tren } = piezas(a.ctx), cuerpo = filtro('peaking', 1300, 0.8);
      cuerpo.gain.value = 2.5;
      a.oido = a.ctx.createAnalyser(); a.oido.fftSize = 512; a.oido.smoothingTimeConstant = 0.4;
      a.bocina = filtro('highpass', 105, 0.6); tren(a.bocina, cuerpo, lado(0.18), a.radio); a.bocina.connect(a.oido);
    }
    const s = this.disco = a.ctx.createBufferSource();
    s.buffer = datos; s.loop = true; s.loopStart = BORDE; s.loopEnd = BORDE + e.largo;
    s.connect(a.bocina); s.start(0, BORDE);
    a.radio.gain.setTargetAtTime(VOLUMEN_RADIO, a.ctx.currentTime + 0.15, 0.25);
  }
  // Qué tanto suenan los graves del radio en este instante, de 0 a 1: con eso laten las bocinas.
  pulso() {
    const a = this.aire;
    if (!this.disco || !a.oido || !this.suena) return 0;
    this.barras ??= new Uint8Array(a.oido.frequencyBinCount);
    a.oido.getByteFrequencyData(this.barras);
    const v = (this.barras[1] + this.barras[2]) / 510;
    this.techo = Math.max(v, (this.techo || 0.5) * 0.995); this.piso = Math.min(v, (this.piso ?? 0.5) + 0.004);
    return this.techo - this.piso < 0.04 ? 0 : (v - this.piso) / (this.techo - this.piso);
  }
  // Con un golpe, el casete se traba un instante.
  trabar() { const s = this.disco, a = this.aire; if (!s) return; const t = a.ctx.currentTime; s.playbackRate.setValueAtTime(1, t); s.playbackRate.linearRampToValueAtTime(0.55, t + 0.07); s.playbackRate.linearRampToValueAtTime(1, t + 0.42); }
  callar() {
    this.quiere = false;
    if (!this.aire || !this.suena) return;
    const { ctx, perilla } = this.aire;
    perilla.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    clearTimeout(this.tAire);
    this.tAire = setTimeout(() => ctx.suspend(), 1800);
    this.poner(false);
  }
  alternar() {
    this.mudo = this.suena;
    // Con el primer toque el iPhone respeta su modo silencio; si la persona enciende el sonido a propósito, que se oiga.
    try { if (navigator.audioSession) navigator.audioSession.type = this.mudo ? 'auto' : 'playback'; } catch (e) {}
    this.mudo ? this.callar() : this.sonar();
    try { localStorage.setItem('gume-sonido', this.mudo ? 'no' : 'si'); } catch (e) {}
  }
}
