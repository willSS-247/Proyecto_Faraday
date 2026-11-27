import { ESCALA } from '../config/constantes.js';
import { BobinaView } from './BobinaView.js';
import { CampoView } from './CampoView.js';
import { cmAPx, EJE_Y_PX } from './geometria.js';
import { ImanView } from './ImanView.js';
import { MesaView } from './MesaView.js';

const crearCanvasDom = (ancho, alto) => {
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;
  return canvas;
};

/** Compone la mesa de trabajo: capa estática + vistas dinámicas, todas con el contrato Dibujable. */
export class EscenaView {
  #canvas;
  #ctx;
  #fabricaCanvas;
  #capaEstatica = null;
  #k = 1;
  #fase = 0;
  #vistas = [new CampoView(), new BobinaView('trasera'), new ImanView(), new BobinaView('frontal')];

  constructor(canvas, fabricaCanvas = crearCanvasDom) {
    this.#canvas = canvas;
    this.#ctx = canvas.getContext('2d');
    this.#fabricaCanvas = fabricaCanvas;
    this.redimensionar(ESCALA.ANCHO_PX, 1);
  }

  /** Ajusta la resolución interna al tamaño en pantalla (hasta 1.5× de densidad). */
  redimensionar(anchoCss, densidad = 1) {
    const ancho = Math.round(Math.min(1920, Math.max(320, anchoCss * Math.min(densidad, 1.5))));
    this.#k = ancho / ESCALA.ANCHO_PX;
    this.#canvas.width = ancho;
    this.#canvas.height = Math.round(ESCALA.ALTO_PX * this.#k);
    const capa = this.#fabricaCanvas(this.#canvas.width, this.#canvas.height);
    const ctx = capa.getContext('2d');
    ctx.setTransform(this.#k, 0, 0, this.#k, 0, 0);
    new MesaView().dibujar(ctx);
    this.#capaEstatica = capa;
  }

  /** Las flechas giran con el signo de I y con una velocidad que crece con |I|. */
  avanzarFlechas(dtS, corrienteMa) {
    const sentido = Math.sign(corrienteMa);
    this.#fase = (this.#fase + sentido * (0.2 + 1.8 * Math.tanh(Math.abs(corrienteMa) / 20)) * dtS) % 1;
  }

  dibujar(simulacion) {
    const ctx = this.#ctx;
    const motor = simulacion.motor;
    const estado = {
      iman: simulacion.iman,
      bobina: simulacion.bobina,
      lenz: motor.estadoLenz(),
      corrienteMa: motor.corrienteMa,
      fase: this.#fase,
    };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(this.#capaEstatica, 0, 0);
    ctx.setTransform(this.#k, 0, 0, this.#k, 0, 0);
    for (const vista of this.#vistas) vista.dibujar(ctx, estado);
  }

  /** Convierte un punto de la pantalla a coordenadas lógicas de la escena (1280 × 720). */
  puntoLogico(clientX, clientY) {
    const r = this.#canvas.getBoundingClientRect();
    return {
      x: ((clientX - r.left) / r.width) * ESCALA.ANCHO_PX,
      y: ((clientY - r.top) / r.height) * ESCALA.ALTO_PX,
    };
  }

  imanContiene(x, y, iman) {
    const xc = cmAPx(iman.posicionXCm);
    const mitadAncho = (iman.longitudCm * ESCALA.PX_POR_CM) / 2 + 8;
    const mitadAlto = iman.radioCm * ESCALA.PX_POR_CM + 14;
    return Math.abs(x - xc) <= mitadAncho && Math.abs(y - EJE_Y_PX) <= mitadAlto;
  }
}
