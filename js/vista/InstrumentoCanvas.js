import { ErrorNoImplementado } from '../excepciones/errores.js';

/** Base de los instrumentos que se dibujan en su propio canvas. Contrato: renderizar(ctx, ancho, alto). */
export class InstrumentoCanvas {
  #canvas;
  #ctx;
  #ancho = 400;
  #alto = 300;
  #densidad = 1;

  constructor(canvas) {
    if (new.target === InstrumentoCanvas) throw new ErrorNoImplementado('InstrumentoCanvas', 'constructor (clase abstracta)');
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.ajustarTamano(this.#ancho, this.#alto, 1);
  }

  /** Ajusta la resolución interna al tamaño en pantalla (hasta 1.5× de densidad). */
  ajustarTamano(anchoCss, altoCss, densidad = 1) {
    this.#ancho = Math.max(1, anchoCss);
    this.#alto = Math.max(1, altoCss);
    this.#densidad = Math.min(densidad, 1.5);
    this.#canvas.width = Math.max(1, Math.round(this.#ancho * this.#densidad));
    this.#canvas.height = Math.max(1, Math.round(this.#alto * this.#densidad));
  }

  dibujar() {
    const ctx = this.#ctx;
    ctx.setTransform(this.#densidad, 0, 0, this.#densidad, 0, 0);
    ctx.clearRect(0, 0, this.#ancho, this.#alto);
    this.renderizar(ctx, this.#ancho, this.#alto);
  }

  renderizar(/* ctx, ancho, alto */) {
    throw new ErrorNoImplementado(this.constructor.name, 'renderizar');
  }

  /** Dibuja en un espacio de diseño de 400 × 300 centrado y escalado al canvas. */
  escalarAlEspacioDeDiseno(ctx, ancho, alto) {
    const s = Math.min(ancho / 400, alto / 300);
    ctx.translate((ancho - 400 * s) / 2, (alto - 300 * s) / 2);
    ctx.scale(s, s);
  }
}
