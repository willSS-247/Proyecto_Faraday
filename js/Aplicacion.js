import { SIMULACION } from './config/constantes.js';
import { ControladorEntrada } from './controlador/ControladorEntrada.js';
import { ControladorUI } from './controlador/ControladorUI.js';
import { Bitacora } from './modelo/Bitacora.js';
import { Simulacion } from './modelo/Simulacion.js';
import { EscenaView } from './vista/EscenaView.js';
import { Galvanometro } from './vista/Galvanometro.js';
import { Osciloscopio } from './vista/Osciloscopio.js';

const PERIODO_LECTURAS_MS = 100;

/** Arranca el laboratorio y ejecuta el bucle de animación. */
export class Aplicacion {
  #doc;
  #sim = new Simulacion();
  #bitacora = new Bitacora();
  #escena;
  #galv;
  #osc;
  #ui;
  #ultimoMs = null;
  #ultimaLecturaMs = -Infinity;
  #alPaso = (motor) => {
    this.#galv.integrar(motor.corrienteMa, SIMULACION.pasoS);
    this.#osc.registrar(motor);
  };

  constructor(documento = document) {
    this.#doc = documento;
  }

  iniciar() {
    const canvas = (id) => this.#doc.getElementById(id);
    this.#escena = new EscenaView(canvas('lienzo'));
    this.#galv = new Galvanometro(canvas('canvas-galv'));
    this.#osc = new Osciloscopio(canvas('canvas-osc'));
    this.#ui = new ControladorUI(this.#doc, {
      simulacion: this.#sim,
      bitacora: this.#bitacora,
      galvanometro: this.#galv,
      osciloscopio: this.#osc,
    });
    new ControladorEntrada(canvas('lienzo'), this.#escena, this.#sim);
    this.#ui.iniciar();
    this.#observarTamanos(canvas);
    requestAnimationFrame(this.#bucle);
  }

  #observarTamanos(canvas) {
    const ajustes = [
      ['lienzo', (r, d) => this.#escena.redimensionar(r.width, d)],
      ['canvas-galv', (r, d) => this.#galv.ajustarTamano(r.width, r.height, d)],
      ['canvas-osc', (r, d) => this.#osc.ajustarTamano(r.width, r.height, d)],
    ];
    const observador = new ResizeObserver((entradas) => {
      for (const { target, contentRect } of entradas) {
        const ajuste = ajustes.find(([id]) => id === target.id);
        if (ajuste && contentRect.width > 0) ajuste[1](contentRect, window.devicePixelRatio || 1);
      }
    });
    for (const [id] of ajustes) observador.observe(canvas(id));
  }

  /** El siguiente fotograma se pide siempre, aunque este falle: un error no congela la simulación. */
  #bucle = (ahoraMs) => {
    try {
      const dt = this.#ultimoMs === null ? 0 : (ahoraMs - this.#ultimoMs) / 1000;
      this.#ultimoMs = ahoraMs;
      this.#sim.avanzar(dt, this.#alPaso);
      this.#escena.avanzarFlechas(dt, this.#sim.motor.corrienteMa);
      this.#escena.dibujar(this.#sim);
      this.#galv.dibujar();
      this.#osc.dibujar();
      if (ahoraMs - this.#ultimaLecturaMs >= PERIODO_LECTURAS_MS) {
        this.#ultimaLecturaMs = ahoraMs;
        this.#ui.actualizarLecturas();
      }
    } catch (error) {
      this.#ui.mostrarError(error);
    } finally {
      requestAnimationFrame(this.#bucle);
    }
  };
}
