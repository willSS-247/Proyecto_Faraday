import { ComponenteLaboratorio } from './ComponenteLaboratorio.js';
import { DEFECTO, GEOMETRIA, LIMITES } from '../config/constantes.js';
import { ErrorFisico, validarRango } from '../excepciones/errores.js';

/** Imán de barra cilíndrico magnetizado a lo largo de su eje. "Campo B" es su remanencia Br. */
export class Iman extends ComponenteLaboratorio {
  #posicionCm = 0;
  #velocidadCmS = 0;
  #campoT = DEFECTO.campoT;
  #norteDerecha = true;
  #inicial;

  constructor(posicionInicialCm = DEFECTO.posicionInicialCm, campoT = DEFECTO.campoT) {
    super('Imán de barra');
    this.#inicial = {
      posicionCm: validarRango('Posición del imán', posicionInicialCm, LIMITES.posicionCm),
      campoT: validarRango('Campo B del imán', campoT, LIMITES.campoT),
    };
    this.reiniciar();
  }

  get posicionXCm() {
    return this.#posicionCm;
  }
  get velocidadCmS() {
    return this.#velocidadCmS;
  }
  get velocidadMS() {
    return this.#velocidadCmS / 100;
  }

  get campoT() {
    return this.#campoT;
  }
  set campoT(valor) {
    this.#campoT = validarRango('Campo B del imán', valor, LIMITES.campoT);
  }

  get polaridadNorteDerecha() {
    return this.#norteDerecha;
  }
  /** +1 si el polo norte está a la derecha (flujo positivo hacia +x), −1 si está a la izquierda. */
  get signo() {
    return this.#norteDerecha ? 1 : -1;
  }
  invertirPolaridad() {
    this.#norteDerecha = !this.#norteDerecha;
  }

  get longitudCm() {
    return GEOMETRIA.longitudImanCm;
  }
  get radioCm() {
    return GEOMETRIA.radioImanCm;
  }
  /** Masa del cilindro: densidad × volumen (≈ 0,11 kg). */
  get masaKg() {
    const r = GEOMETRIA.radioImanCm / 100;
    return GEOMETRIA.densidadImanKgM3 * Math.PI * r * r * (GEOMETRIA.longitudImanCm / 100);
  }
  get areaSeccionM2() {
    const r = GEOMETRIA.radioImanCm / 100;
    return Math.PI * r * r;
  }

  /**
   * Mueve el imán a xCm. Si la fuente conoce la velocidad exacta en ese instante se usa;
   * si no, se estima como (Δx)/Δt.
   */
  moverA(xCm, dtS, velocidadCmS = dtS > 0 ? (xCm - this.#posicionCm) / dtS : 0) {
    validarRango('Posición del imán', xCm, LIMITES.posicionCm);
    if (!Number.isFinite(velocidadCmS)) throw new ErrorFisico('La velocidad del imán no es un número finito.');
    this.#velocidadCmS = velocidadCmS;
    this.#posicionCm = xCm;
  }

  /** Coloca el imán en xCm sin velocidad (no induce nada). */
  colocarEn(xCm) {
    this.#posicionCm = validarRango('Posición del imán', xCm, LIMITES.posicionCm);
    this.#velocidadCmS = 0;
  }

  reiniciar() {
    this.#posicionCm = this.#inicial.posicionCm;
    this.#velocidadCmS = 0;
    this.#campoT = this.#inicial.campoT;
    this.#norteDerecha = true;
  }

  obtenerLectura() {
    return {
      'x_imán (cm)': this.#posicionCm,
      'v_imán (cm/s)': this.#velocidadCmS,
      'B_imán (T)': this.#campoT,
      polaridad: this.#norteDerecha ? 'N a la derecha' : 'N a la izquierda',
    };
  }
}
