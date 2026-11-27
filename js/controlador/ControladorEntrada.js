import { pxACm } from '../vista/geometria.js';

/** Puntero (mouse o pantalla táctil) y teclado: mueven el imán a través de la fuente manual. */
export class ControladorEntrada {
  #canvas;
  #escena;
  #sim;
  #arrastrando = false;
  #desfaseCm = 0;

  constructor(canvas, escena, simulacion) {
    this.#canvas = canvas;
    this.#escena = escena;
    this.#sim = simulacion;
    canvas.addEventListener('pointerdown', (e) => this.#presionar(e));
    canvas.addEventListener('pointermove', (e) => this.#mover(e));
    for (const tipo of ['pointerup', 'pointercancel']) canvas.addEventListener(tipo, (e) => this.#soltar(e));
    canvas.addEventListener('keydown', (e) => this.#teclado(e));
  }

  #presionar(e) {
    const p = this.#escena.puntoLogico(e.clientX, e.clientY);
    if (!this.#escena.imanContiene(p.x, p.y, this.#sim.iman)) return;
    e.preventDefault();
    this.#canvas.setPointerCapture(e.pointerId);
    this.#sim.usarOscilador(false);
    this.#desfaseCm = this.#sim.iman.posicionXCm - pxACm(p.x);
    this.#sim.manual.fijarObjetivoCm(this.#sim.iman.posicionXCm);
    this.#arrastrando = true;
    this.#canvas.style.cursor = 'grabbing';
  }

  #mover(e) {
    const p = this.#escena.puntoLogico(e.clientX, e.clientY);
    if (this.#arrastrando) this.#sim.manual.fijarObjetivoCm(pxACm(p.x) + this.#desfaseCm);
    else this.#canvas.style.cursor = this.#escena.imanContiene(p.x, p.y, this.#sim.iman) ? 'grab' : 'default';
  }

  #soltar(e) {
    if (!this.#arrastrando) return;
    this.#arrastrando = false;
    this.#canvas.releasePointerCapture?.(e.pointerId);
    this.#canvas.style.cursor = 'grab';
  }

  #teclado(e) {
    const direccion = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!direccion) return;
    e.preventDefault();
    this.#sim.usarOscilador(false);
    const base = this.#sim.manual.objetivoCm ?? this.#sim.iman.posicionXCm; // las pulsaciones rápidas se acumulan
    this.#sim.manual.fijarObjetivoCm(base + direccion * (e.shiftKey ? 3 : 0.75));
  }
}
