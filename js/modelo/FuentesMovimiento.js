import { DEFECTO, LIMITES, SIMULACION } from '../config/constantes.js';
import { ErrorNoImplementado, validarRango } from '../excepciones/errores.js';
import { PerfilFlujo } from './PerfilFlujo.js';

/**
 * Contrato de toda fuente que mueve el imán: dice dónde está al final de cada paso
 * (siguientePosicionCm) y con qué velocidad exacta se mueve en ese instante (velocidadCmS).
 */
export class FuenteMovimiento {
  constructor() {
    if (new.target === FuenteMovimiento) {
      throw new ErrorNoImplementado('FuenteMovimiento', 'constructor (clase abstracta)');
    }
  }

  /** Se llama al tomar el control, con la posición y velocidad actuales del imán. */
  activar(/* posicionCm, velocidadCmS */) {}

  siguientePosicionCm(/* posicionActualCm, dtS */) {
    throw new ErrorNoImplementado(this.constructor.name, 'siguientePosicionCm');
  }

  get velocidadCmS() {
    throw new ErrorNoImplementado(this.constructor.name, 'velocidadCmS');
  }
}

/** El imán sigue (con un pequeño suavizado) la posición que fija el puntero o el teclado. */
export class ArrastreManual extends FuenteMovimiento {
  #objetivoCm = null;
  #velocidadCmS = 0;

  activar(posicionCm) {
    this.#objetivoCm = posicionCm;
    this.#velocidadCmS = 0;
  }

  get velocidadCmS() {
    return this.#velocidadCmS;
  }

  get objetivoCm() {
    return this.#objetivoCm;
  }

  fijarObjetivoCm(cm) {
    this.#objetivoCm = Math.min(LIMITES.posicionCm.max, Math.max(LIMITES.posicionCm.min, cm));
  }

  siguientePosicionCm(posicionActualCm, dtS) {
    if (this.#objetivoCm === null) return posicionActualCm;
    // Solución exacta de x' = (objetivo − x)/τ para un objetivo constante durante el paso.
    const tau = SIMULACION.tauSeguimientoS;
    const nueva = this.#objetivoCm + (posicionActualCm - this.#objetivoCm) * Math.exp(-dtS / tau);
    this.#velocidadCmS = (this.#objetivoCm - nueva) / tau;
    return nueva;
  }
}

/** Movimiento armónico simple x(t) = A·sen(ωt + φ), que continúa desde la posición y el sentido actuales. */
export class OsciladorArmonico extends FuenteMovimiento {
  #amplitudBaseCm;
  #amplitudCm;
  #frecuenciaHz;
  #fase = 0;
  #velocidadCmS = 0;

  constructor(amplitudCm = DEFECTO.amplitudOsciladorCm, frecuenciaHz = DEFECTO.frecuenciaHz) {
    super();
    this.#amplitudBaseCm = amplitudCm;
    this.#amplitudCm = amplitudCm;
    this.frecuenciaHz = frecuenciaHz;
  }

  get frecuenciaHz() {
    return this.#frecuenciaHz;
  }
  set frecuenciaHz(valor) {
    this.#frecuenciaHz = validarRango('Frecuencia del oscilador', valor, LIMITES.frecuenciaHz);
  }
  get amplitudCm() {
    return this.#amplitudCm;
  }
  get velocidadCmS() {
    return this.#velocidadCmS;
  }

  activar(posicionCm, velocidadCmS) {
    this.#amplitudCm = Math.max(this.#amplitudBaseCm, Math.abs(posicionCm));
    const seno = Math.max(-1, Math.min(1, posicionCm / this.#amplitudCm));
    this.#fase = velocidadCmS >= 0 ? Math.asin(seno) : Math.PI - Math.asin(seno);
    this.#velocidadCmS = this.#amplitudCm * 2 * Math.PI * this.#frecuenciaHz * Math.cos(this.#fase);
  }

  siguientePosicionCm(_posicionActualCm, dtS) {
    const omega = 2 * Math.PI * this.#frecuenciaHz;
    this.#fase = (this.#fase + omega * dtS) % (2 * Math.PI);
    this.#velocidadCmS = this.#amplitudCm * omega * Math.cos(this.#fase);
    return this.#amplitudCm * Math.sin(this.#fase);
  }
}

/**
 * El imán cuelga de un resorte (frecuencia natural f) y la ley de Lenz lo frena de verdad:
 *   m·x'' = −m·ω²·x + F_Lenz,   F_Lenz = (dψ/dx)·I = −(dψ/dx)²·v / R
 * La energía mecánica que pierde es exactamente la que disipa la resistencia (P = I²R).
 */
export class OsciladorFrenadoLenz extends FuenteMovimiento {
  #iman;
  #bobina;
  #frecuenciaHz;
  #x = 0; // m
  #v = 0; // m/s

  constructor(iman, bobina, frecuenciaHz = DEFECTO.frecuenciaHz) {
    super();
    this.#iman = iman;
    this.#bobina = bobina;
    this.frecuenciaHz = frecuenciaHz;
  }

  get frecuenciaHz() {
    return this.#frecuenciaHz;
  }
  set frecuenciaHz(valor) {
    this.#frecuenciaHz = validarRango('Frecuencia del oscilador', valor, LIMITES.frecuenciaHz);
  }
  get velocidadCmS() {
    return this.#v * 100;
  }

  activar(posicionCm, velocidadCmS) {
    this.#x = posicionCm / 100;
    this.#v = velocidadCmS / 100;
  }

  siguientePosicionCm(_posicionActualCm, dtS) {
    const omega = 2 * Math.PI * this.#frecuenciaHz;
    const dEnlace = PerfilFlujo.dEnlaceDx(this.#iman, this.#bobina, this.#x * 100);
    const frenado = (dEnlace * dEnlace) / (this.#bobina.resistenciaOhm * this.#iman.masaKg); // 1/s
    this.#v = (this.#v - omega * omega * this.#x * dtS) / (1 + frenado * dtS); // frenado implícito: estable
    this.#x += this.#v * dtS;
    const tope = LIMITES.posicionCm.max / 100;
    if (Math.abs(this.#x) > tope) {
      this.#x = Math.sign(this.#x) * tope;
      this.#v = 0;
    }
    return this.#x * 100;
  }
}
