import { ESCALA } from '../config/constantes.js';
import { Dibujable } from './Dibujable.js';
import { cmAPx, EJE_Y_PX, MESA_Y_PX, REGLA } from './geometria.js';
import { PALETA } from './paleta.js';
import { punta, rectRedondeado } from './trazos.js';

/** Imán de barra con polos N (rojo) y S (azul), su sombra en la mesa y su posición sobre la regla. */
export class ImanView extends Dibujable {
  dibujar(ctx, { iman }) {
    const px = ESCALA.PX_POR_CM;
    const ancho = iman.longitudCm * px;
    const alto = iman.radioCm * 2 * px;
    const xc = cmAPx(iman.posicionXCm);
    const x0 = xc - ancho / 2;
    const y0 = EJE_Y_PX - alto / 2;

    // Marca de posición: línea hasta la regla y flecha sobre ella.
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = 'rgba(179,55,47,0.6)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(xc, y0 + alto);
    ctx.lineTo(xc, REGLA.y0 - 6);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = PALETA.polosNorte;
    punta(ctx, xc, REGLA.y0 - 8, Math.PI / 2, 12, 12);
    ctx.fill();

    // Sombra sobre la mesa.
    ctx.fillStyle = 'rgba(30,18,6,0.28)';
    ctx.beginPath();
    ctx.ellipse(xc, MESA_Y_PX + 22, ancho / 2, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo: mitad izquierda y derecha con el color de su polo.
    const izquierdaEsNorte = !iman.polaridadNorteDerecha;
    ctx.save();
    rectRedondeado(ctx, x0, y0, ancho, alto, 4);
    ctx.clip();
    for (const [inicio, esNorte] of [[x0, izquierdaEsNorte], [xc, !izquierdaEsNorte]]) {
      const g = ctx.createLinearGradient(0, y0, 0, y0 + alto);
      g.addColorStop(0, esNorte ? '#d8574d' : '#5a8fcf');
      g.addColorStop(1, esNorte ? '#8f2620' : '#1f4673');
      ctx.fillStyle = g;
      ctx.fillRect(inicio, y0, ancho / 2, alto);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(x0, y0 + 3, ancho, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(xc - 0.5, y0, 1, alto);
    ctx.restore();
    ctx.strokeStyle = '#1b1713';
    ctx.lineWidth = 1.6;
    rectRedondeado(ctx, x0, y0, ancho, alto, 4);
    ctx.stroke();

    ctx.fillStyle = '#f3ead2';
    ctx.font = 'bold 22px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(izquierdaEsNorte ? 'N' : 'S', x0 + ancho / 4, EJE_Y_PX + 1);
    ctx.fillText(izquierdaEsNorte ? 'S' : 'N', x0 + (3 * ancho) / 4, EJE_Y_PX + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}
