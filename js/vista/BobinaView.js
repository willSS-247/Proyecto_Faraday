import { ESCALA } from '../config/constantes.js';
import { Dibujable } from './Dibujable.js';
import { cmAPx, EJE_Y_PX, espirasVisibles, MESA_Y_PX, POSTES } from './geometria.js';
import { PALETA } from './paleta.js';
import { punta, rectRedondeado } from './trazos.js';

const MEDIA_VUELTA = Math.PI;

/**
 * Bobina en dos capas: la 'trasera' (soportes, tubo, semiarcos izquierdos y cables) se dibuja
 * antes del imán y la 'frontal' (semiarcos derechos, flechas de corriente y polos inducidos)
 * después, de modo que el imán pasa por el interior.
 */
export class BobinaView extends Dibujable {
  #capa;

  constructor(capa) {
    super();
    if (capa !== 'trasera' && capa !== 'frontal') throw new RangeError(`Capa desconocida: ${capa}`);
    this.#capa = capa;
  }

  dibujar(ctx, estado) {
    const geo = this.#geometria(estado.bobina);
    if (this.#capa === 'trasera') this.#trasera(ctx, geo);
    else this.#frontal(ctx, geo, estado);
  }

  #geometria(bobina) {
    const n = espirasVisibles(bobina.espiras);
    const ancho = bobina.longitudCm * ESCALA.PX_POR_CM;
    const ry = bobina.radioCm * ESCALA.PX_POR_CM;
    const rx = Math.min(14, Math.max(8, ry * 0.2));
    const xs = Array.from({ length: n }, (_, i) => cmAPx(0) - ancho / 2 + (i * ancho) / (n - 1));
    return { n, ancho, ry, rx, xs, yc: EJE_Y_PX };
  }

  #trasera(ctx, { ancho, ry, rx, xs, yc }) {
    // Soportes de madera.
    for (const x of [xs[0] + ancho * 0.18, xs[0] + ancho * 0.82]) {
      const g = ctx.createLinearGradient(x - 8, 0, x + 8, 0);
      g.addColorStop(0, PALETA.maderaOscura);
      g.addColorStop(1, PALETA.maderaClara);
      ctx.fillStyle = g;
      ctx.fillRect(x - 8, yc + ry - 2, 16, MESA_Y_PX + 10 - (yc + ry - 2));
    }
    // Tubo de la bobina (acrílico translúcido).
    ctx.fillStyle = 'rgba(245,240,220,0.18)';
    ctx.strokeStyle = 'rgba(60,55,45,0.35)';
    ctx.lineWidth = 1;
    rectRedondeado(ctx, xs[0] - rx, yc - ry, ancho + 2 * rx, 2 * ry, rx);
    ctx.fill();
    ctx.stroke();
    // Semiarcos traseros (izquierdos).
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = PALETA.cobreOscuro;
    for (const x of xs) {
      ctx.beginPath();
      ctx.ellipse(x, yc, rx, ry, 0, MEDIA_VUELTA / 2, (3 * MEDIA_VUELTA) / 2);
      ctx.stroke();
    }
    // Cables hacia los bornes.
    const salidas = [
      { desde: xs[0], hasta: POSTES.izquierdo, color: '#a3302a' },
      { desde: xs[xs.length - 1], hasta: POSTES.derecho, color: '#26221f' },
    ];
    ctx.lineCap = 'round';
    for (const { desde, hasta, color } of salidas) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(desde, yc + ry);
      ctx.bezierCurveTo(desde, MESA_Y_PX + 60, hasta.x, hasta.y - 80, hasta.x, hasta.y);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  #frontal(ctx, { ry, rx, xs, yc }, { lenz, corrienteMa, fase }) {
    // Semiarcos frontales (derechos) con brillo de cobre.
    for (const [ancho, color] of [[3.4, PALETA.cobre], [1.1, PALETA.cobreClaro]]) {
      ctx.lineWidth = ancho;
      ctx.strokeStyle = color;
      for (const x of xs) {
        ctx.beginPath();
        ctx.ellipse(x, yc, rx, ry, 0, -MEDIA_VUELTA / 2, MEDIA_VUELTA / 2);
        ctx.stroke();
      }
    }
    if (!lenz.hayInduccion) return;
    this.#flechas(ctx, { ry, rx, xs, yc }, lenz.sentido, corrienteMa, fase);
    this.#polos(ctx, { xs, ry, yc }, lenz);
  }

  /** Flechas sobre los semiarcos frontales: sentido = signo de I, velocidad y opacidad = |I|. */
  #flechas(ctx, { ry, rx, xs, yc }, sentido, corrienteMa, fase) {
    const intensidad = Math.tanh(Math.abs(corrienteMa) / 8);
    ctx.fillStyle = `rgba(255,231,168,${(0.55 + 0.45 * intensidad).toFixed(3)})`;
    ctx.strokeStyle = 'rgba(42,39,36,0.85)';
    ctx.lineWidth = 1;
    xs.forEach((x, i) => {
      for (const desfase of [0, 0.5]) {
        const u = (((fase + desfase + i * 0.11) % 1) + 1) % 1;
        // I > 0 baja por el lado frontal; I < 0 sube.
        const theta = sentido > 0 ? -MEDIA_VUELTA / 2 + u * MEDIA_VUELTA : MEDIA_VUELTA / 2 - u * MEDIA_VUELTA;
        const tx = -rx * Math.sin(theta) * sentido;
        const ty = ry * Math.cos(theta) * sentido;
        punta(ctx, x + rx * Math.cos(theta), yc + ry * Math.sin(theta), Math.atan2(ty, tx), 10, 8);
        ctx.fill();
        ctx.stroke();
      }
    });
  }

  /** Etiquetas de los polos que aparecen en las caras de la bobina para oponerse al imán. */
  #polos(ctx, { xs, ry, yc }, lenz) {
    const y = yc - ry - 30;
    const caras = [
      { x: xs[0] - 34, polo: lenz.poloIzquierdo },
      { x: xs[xs.length - 1] + 34, polo: lenz.poloDerecho },
    ];
    ctx.font = 'italic 13px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETA.tinta;
    ctx.fillText('polos inducidos', cmAPx(0), y - 12);
    for (const { x, polo } of caras) {
      ctx.fillStyle = polo === 'N' ? PALETA.polosNorte : PALETA.polosSur;
      rectRedondeado(ctx, x - 14, y - 12, 28, 24, 3);
      ctx.fill();
      ctx.strokeStyle = 'rgba(27,23,19,0.9)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#f3ead2';
      ctx.font = 'bold 16px Georgia, "Times New Roman", serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(polo, x, y + 1);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.textAlign = 'left';
  }
}
