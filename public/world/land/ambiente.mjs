// La hora y el clima de GUME Land: anima la calle, pone los colores de la página y maneja el panel y el sonido.
import { CLARAS, CLIMAS, CON_SOL, HORAS, INICIO, azar, enReloj, entre, escenaPara, luzDe, minutoDe, sinMovimiento, sorteo } from './cielo.mjs';
import { Sonido } from './sonido.mjs';
import { ico } from './iconos.mjs';

const CLIMAS_A_MANO = [['despejado', 'sol'], ['nublado', 'nube'], ['lluvia', 'gota'], ['tormenta', 'rayo'], ['neblina', 'niebla']];
const tonos = (q) => `<i style="background:${q[2]}"></i><i style="background:${q[3]}"></i><i style="background:${q[4]}"></i>`;
const cajon = () => `<div class="cajon">
<div class="cajon-arriba"><span class="reloj"></span><span class="momento"><b></b><span aria-live="polite"></span></span><button type="button" class="tecla" data-cielo="cerrar" aria-label="Cerrar hora y clima">${ico('x')}</button></div>
<input type="range" class="dial" min="0" max="1435" step="5" aria-label="Hora del día">
<div class="rejilla" role="group" aria-label="Elegí una hora">${Object.entries(HORAS).map(([id, q]) => `<button type="button" data-cielo="hora" data-valor="${id}"><span aria-hidden="true">${tonos(q)}</span><b class="apretado">${q[0]}</b></button>`).join('')}</div>
<div class="cajon-abajo">
<div class="climas" role="group" aria-label="Elegí el clima"><button type="button" class="opcion apretado dado" data-cielo="clima" data-valor="azar" aria-label="Clima al azar">${ico('dado', 18)}<span>Al azar</span></button>${CLIMAS_A_MANO.map(([k, i]) => `<button type="button" class="opcion" data-cielo="clima" data-valor="${k}" aria-label="${CLIMAS[k].nombre}">${ico(i, 20)}<i aria-hidden="true"></i></button>`).join('')}</div>
<div class="dia"><button type="button" class="opcion apretado" data-cielo="pasar"><span class="anda">${ico('play', 14)}Ver pasar el día</span><span class="para">${ico('alto', 12)}Parar</span></button><button type="button" class="opcion apretado" data-cielo="ahora">${ico('reloj', 15)}Ahora</button></div>
</div>
</div>`;

export class Ambiente {
  // calle: la caja donde se ve el dibujo; fondo y frente: sus dos lienzos; boton y parlante: los del encabezado; panel: donde se abre el cajón.
  // vida: lo que se mueve en la calle además del clima; cuadro: se llama en cada cuadro, con los segundos que pasaron y los que van.
  constructor({ calle, fondo, frente, boton, parlante, panel, alPintar = () => {}, vida, cuadro }) {
    Object.assign(this, { calle, fondo, frente, boton, parlante, panel, alPintar, vida, cuadro });
    this.ahora = minutoDe(new Date());
    this.mano = null;
    this.climaMano = null;
    this.abierto = false;
    this.negro = false;
    this.techo = -41;
    this.sonido = new Sonido({ minuto: () => this.minuto(), escena: () => this.escena, avisar: () => this.pintar() });
    panel.innerHTML = cajon();
    panel.hidden = true;
    const q = (s) => panel.querySelector(s);
    this.ve = { reloj: q('.reloj'), hora: q('.momento b'), clima: q('.momento span'), dial: q('.dial'), horas: [...panel.querySelectorAll('[data-cielo=hora]')], climas: [...panel.querySelectorAll('[data-cielo=clima]')], pasar: q('[data-cielo=pasar]'), ahora: q('[data-cielo=ahora]') };
    boton.addEventListener('click', () => this.abrir(!this.abierto));
    parlante.addEventListener('click', () => this.sonido.alternar());
    panel.addEventListener('click', (e) => { const b = e.target.closest('[data-cielo]'); if (b) this.tocar(b.dataset.cielo, b.dataset.valor); });
    const dial = this.ve.dial;
    ['input', 'change'].forEach((e) => dial.addEventListener(e, () => this.ponerHora(+dial.value)));
    // En iPhone, tocar la barra sin arrastrar no mueve la perilla: se calcula aquí dónde cayó el dedo.
    dial.addEventListener('click', (e) => { const r = dial.getBoundingClientRect(), x = (e.clientX - r.left - 11) / (r.width - 22); if (e.clientX) this.ponerHora(Math.round(Math.max(0, Math.min(1, x)) * 287) * 5); });
    // Ningún navegador deja sonar nada antes del primer toque: ahí entra la ciudad, poco a poco.
    this.despertar = (e) => { if (this.escena) this.escena.tocada = performance.now(); if (this.vivo && !this.sonido.mudo && !parlante.contains(e.target)) this.sonido.sonar(); };
    ['touchend', 'click'].forEach((e) => document.addEventListener(e, this.despertar));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.abierto) this.tocar('cerrar'); });
    setInterval(() => this.mirar(), 10000);
  }
  // Hora que se muestra: la elegida a mano o la de verdad.
  minuto() { return this.mano ?? this.ahora; }

  // Arma la escena para este tamaño de pantalla. Si ya había una, la nueva sigue con el mismo clima.
  armar(movil) {
    if (this.escena && this.movil === movil) return;
    const vieja = this.escena, Escena = escenaPara(movil);
    this.movil = movil;
    [this.fondo, this.frente].forEach((c) => { c.width = Escena.ANCHO; c.height = 440; Object.assign(c.style, { left: Escena.X0 * 3 + 'px', width: Escena.ANCHO * 3 + 'px' }); });
    const escena = this.escena = new Escena({
      minuto: () => this.minuto(),
      techo: () => this.techo,
      cambia: () => { this.sonido.mezclar(); this.pintar(); },
      oscurece: (negro) => { this.negro = negro; this.pintar(); },
      vida: this.vida,
      cuadro: this.cuadro,
      truena: (espera, fuerza) => { clearTimeout(this.tTrueno); this.tTrueno = setTimeout(() => this.sonido.tronar(fuerza), espera * 1000); }
    });
    escena.fondo = this.fondo;
    escena.frente = this.frente;
    if (vieja) {
      vieja.terminar();
      if (!escena.quieto) escena.laminas = vieja.laminas;
      for (const k of ['t', 'nubeX', 'clima', 'alAzar', 'prisa', 'resta', 'tiempo', 'meta', 'arcoiris', 'negro']) escena[k] = vieja[k];
      escena.precargar();
    } else escena.poner(sorteo(INICIO), { deUna: true });
    escena.empezar();
    if (!this.vivo) escena.pausar(true);
    this.pintar();
  }
  // Mientras se mira otra sección, la calle se queda quieta y callada.
  mostrar(si) {
    if (si === !!this.vivo) return;
    this.vivo = si;
    this.ahora = minutoDe(new Date());
    if (this.escena) this.escena.pausar(!si);
    if (!si) { this.abrir(false); this.sonaba = this.sonido.suena; this.sonido.callar(); } else if (this.sonaba && !this.sonido.mudo) this.sonido.sonar();
    this.pintar();
  }
  // Hasta qué fila del dibujo se ve cielo en esta pantalla.
  ponerTecho(techo) { if (techo === this.techo) return; this.techo = techo; if (this.escena && this.escena.quieto) this.escena.pintar(); }
  mirar() {
    const ahora = minutoDe(new Date());
    if (!this.vivo || ahora === this.ahora) return;
    this.ahora = ahora;
    this.repintar();
  }
  // Con menos movimiento la escena no corre sola: se repinta solo cuando algo cambia.
  repintar() { this.pintar(); if (this.escena && this.escena.quieto) this.escena.pintar(); }

  // ---- Panel ----
  // El botón de hora y clima es solo para la cuenta de admin: llega escondido y sale al entrar con ella. Al salir, la calle vuelve a la hora de verdad y al clima al azar.
  permitir(si) {
    if (si === !this.boton.hidden) return;
    this.boton.hidden = !si;
    if (si) return;
    this.abrir(false);
    if (this.mano !== null) this.frenar(null);
    if (this.climaMano) this.ponerClima('azar');
  }
  abrir(si) {
    if (si === this.abierto || (si && this.boton.hidden)) return;
    this.abierto = si;
    this.panel.hidden = !si;
    if (si) this.escena.todas();
    this.pintar();
  }
  tocar(que, valor) {
    if (que === 'cerrar') { this.abrir(false); this.boton.focus({ preventScroll: true }); }
    if (que === 'hora') this.ponerHora(HORAS[valor][1]);
    if (que === 'clima') this.ponerClima(valor);
    if (que === 'ahora') this.frenar(null);
    if (que === 'pasar') this.pasarDia();
  }
  frenar(mano) { clearInterval(this.tDia); this.tDia = null; this.mano = mano; this.repintar(); }
  ponerHora(m) { this.frenar(Math.max(0, Math.min(1439, Math.round(m)))); }
  ponerClima(nombre) {
    const fijo = nombre === 'azar' ? null : nombre;
    if (fijo === this.climaMano) return;
    this.climaMano = fijo;
    this.escena.alAzar = !fijo;
    if (fijo) this.escena.poner(fijo, { prisa: 2.6 });
    else this.escena.resta = azar(6, 14);
    this.pintar();
  }
  // Un día entero en veinte segundos; al dar la vuelta regresa a la hora de verdad.
  pasarDia() {
    if (this.tDia) return this.frenar(this.mano);
    const quieto = sinMovimiento(), paso = quieto ? 60 : 5;
    let van = 0;
    this.mano = this.minuto();
    this.tDia = setInterval(() => {
      van += paso;
      if (van >= 1440) return this.frenar(null);
      this.mano = (this.mano + paso) % 1440;
      this.repintar();
    }, quieto ? 900 : 70);
    this.pintar();
  }

  // ---- Colores, botones y panel según la hora y el clima ----
  pintar() {
    if (!this.escena) return;
    const min = this.minuto(), h = min / 60, luz = luzDe(min), hora = luz.t < 0.5 ? luz.a : luz.b, claro = CLARAS.includes(hora);
    // La luz llega a pleno día antes que el mediodía: hasta las once se sigue llamando mañana.
    const turno = hora === 'dia' && h < 11 ? 'manana' : hora, de = HORAS[luz.a], a = HORAS[luz.b], clima = CLIMAS[this.escena.clima];
    const parte = h < 12 ? 'mañana' : h < 19 ? 'tarde' : 'noche', nombre = HORAS[turno][0].toLowerCase(), momento = enReloj(min) + ' de la ' + parte + (nombre === parte ? '' : ', ' + nombre);
    // Con el cielo negro de una tormenta, de día la página también se oscurece.
    const tema = this.negro && CON_SOL.includes(hora) ? 'tormenta' : hora, raiz = document.documentElement;
    if (raiz.dataset.hora !== tema) raiz.dataset.hora = tema;
    this.calle.style.setProperty('--aire', entre(de[5], a[5], luz.t));
    this.calle.style.setProperty('--suelo', entre(de[6], a[6], luz.t));

    const icono = clima.nubes ? (CLIMAS_A_MANO.find(([k]) => k === this.escena.clima) || [0, 'sol'])[1] : claro ? 'sol' : 'luna';
    const pon = (el, k, v) => { if (el.dataset[k] !== v) { el.dataset[k] = v; return true; } };
    if (pon(this.boton, 'icono', icono)) this.boton.innerHTML = ico(icono, 22);
    this.boton.setAttribute('aria-label', 'Cambiar la hora y el clima. Ahora: ' + momento + ', ' + clima.nombre.toLowerCase());
    this.boton.setAttribute('aria-expanded', this.abierto);
    this.boton.classList.toggle('prendido', this.abierto || this.mano !== null || this.climaMano !== null);
    if (pon(this.parlante, 'icono', this.sonido.suena ? 'sonido' : 'mudo')) this.parlante.innerHTML = ico(this.sonido.suena ? 'sonido' : 'mudo', 22);
    this.parlante.setAttribute('aria-pressed', this.sonido.suena);
    this.parlante.classList.toggle('prendido', this.sonido.suena);

    if (this.abierto) {
      const v = this.ve, marca = (b, on) => b.setAttribute('aria-pressed', on);
      v.reloj.textContent = enReloj(min);
      v.hora.textContent = HORAS[turno][0];
      v.clima.textContent = clima.nombre + (this.climaMano ? '' : ', al azar');
      if (+v.dial.value !== min) v.dial.value = min;
      v.dial.setAttribute('aria-valuetext', momento);
      v.horas.forEach((b) => marca(b, b.dataset.valor === turno));
      // Si va al azar, el clima que está pasando ahora lleva una marca.
      v.climas.forEach((b) => { const k = b.dataset.valor; marca(b, k === 'azar' ? !this.climaMano : k === this.climaMano); b.classList.toggle('pasando', k === this.escena.clima && k !== this.climaMano); });
      marca(v.pasar, !!this.tDia);
      marca(v.ahora, this.mano === null);
    }
    this.alPintar({ reloj: enReloj(min), claro: claro && !this.negro });
  }
}
