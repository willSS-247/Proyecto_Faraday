import { ESCALA } from '../config/constantes.js';
import { Dibujable } from './Dibujable.js';
import { cmAPx, MESA_Y_PX, POSTES, REGLA } from './geometria.js';
import { PALETA } from './paleta.js';

/** Pared, mesa de madera, regla graduada en cm y bornes. Es estática: se dibuja una vez en una capa. */
export class MesaView extends Dibujable {
  dibujar(ctx) {
    this.#pared(ctx);
    this.#mesa(ctx);
    this.#regla(ctx);
    this.#bornes(ctx);
  }

  #pared(ctx) {
    const degradado = ctx.createLinearGradient(0, 0, 0, MESA_Y_PX);
    degradado.addColorStop(0, PALETA.paredClara);
    degradado.addColorStop(1, PALETA.paredOscura);
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, ESCALA.ANCHO_PX, MESA_Y_PX);
    // Guías verticales cada 5 cm: permiten leer la posición del imán sobre la pared.
    ctx.save();
    ctx.setLineDash([3, 7]);
    for (let cm = -25; cm <= 25; cm += 5) {
      ctx.strokeStyle = cm === 0 ? 'rgba(42,39,36,0.38)' : 'rgba(42,39,36,0.16)';
      ctx.lineWidth = cm === 0 ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(cmAPx(cm), 40);
      ctx.lineTo(cmAPx(cm), MESA_Y_PX);
      ctx.stroke();
    }
    ctx.restore();
  }

  #mesa(ctx) {
    const alto = ESCALA.ALTO_PX - MESA_Y_PX;
    const degradado = ctx.createLinearGradient(0, MESA_Y_PX, 0, ESCALA.ALTO_PX);
    degradado.addColorStop(0, PALETA.maderaClara);
    degradado.addColorStop(1, PALETA.maderaOscura);
    ctx.fillStyle = degradado;
    ctx.fillRect(0, MESA_Y_PX, ESCALA.ANCHO_PX, alto);
    // Veta de la madera (determinista).
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(58,32,12,0.12)';
    for (let i = 0; i < 26; i++) {
      const y = MESA_Y_PX + 14 + i * 10.6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(320, y + Math.sin(i * 1.9) * 5, 900, y - Math.cos(i * 1.3) * 6, ESCALA.ANCHO_PX, y + Math.sin(i) * 3);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,210,0.35)';
    ctx.fillRect(0, MESA_Y_PX, ESCALA.ANCHO_PX, 3);
    ctx.fillStyle = PALETA.maderaBorde;
    ctx.fillRect(0, ESCALA.ALTO_PX - 16, ESCALA.ANCHO_PX, 16);
  }

  #regla(ctx) {
    const { x0, x1, y0, alto } = REGLA;
    ctx.fillStyle = 'rgba(30,18,6,0.35)';
    ctx.fillRect(x0 + 3, y0 + 4, x1 - x0, alto);
    ctx.fillStyle = PALETA.papel;
    ctx.fillRect(x0, y0, x1 - x0, alto);
    ctx.strokeStyle = '#6e6246';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, x1 - x0 - 1, alto - 1);
    ctx.strokeStyle = PALETA.tinta;
    ctx.fillStyle = PALETA.tinta;
    ctx.textAlign = 'center';
    for (let cm = -26; cm <= 26; cm++) {
      const x = cmAPx(cm);
      if (x < x0 + 4 || x > x1 - 4) continue;
      const largo = cm % 10 === 0 ? 28 : cm % 5 === 0 ? 19 : 11;
      ctx.lineWidth = cm % 10 === 0 ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(x, y0);
      ctx.lineTo(x, y0 + largo);
      ctx.stroke();
      const mitad = cmAPx(cm + 0.5);
      if (mitad < x1 - 4) {
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(mitad, y0);
        ctx.lineTo(mitad, y0 + 6);
        ctx.stroke();
      }
      if (cm % 5 === 0) {
        ctx.font = `${cm === 0 ? 'bold ' : ''}15px Georgia, "Times New Roman", serif`;
        ctx.fillText(String(cm).replace('-', '−'), x, y0 + 48);
      }
    }
    ctx.font = 'italic 14px Georgia, "Times New Roman", serif';
    ctx.fillText('cm', cmAPx(-22.5), y0 + 48);
    ctx.textAlign = 'left';
  }

  #bornes(ctx) {
    const datos = [
      { ...POSTES.izquierdo, tapa: '#a3302a' },
      { ...POSTES.derecho, tapa: '#1f1c1a' },
    ];
    for (const { x, y, tapa } of datos) {
      const metal = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 15);
      metal.addColorStop(0, PALETA.latonClaro);
      metal.addColorStop(1, PALETA.latonOscuro);
      ctx.fillStyle = 'rgba(30,18,6,0.4)';
      ctx.beginPath();
      ctx.arc(x + 3, y + 4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = metal;
      ctx.beginPath();
      ctx.arc(x, y, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tapa;
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x - 3, y - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(30,18,6,0.75)';
    ctx.font = 'italic 14px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('al galvanómetro', (POSTES.izquierdo.x + POSTES.derecho.x) / 2, POSTES.izquierdo.y + 5);
    ctx.textAlign = 'left';
  }
}
