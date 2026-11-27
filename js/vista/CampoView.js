import { GEOMETRIA, LIMITES, ESCALA } from '../config/constantes.js';
import { Dibujable } from './Dibujable.js';
import { cmAPx, EJE_Y_PX, REGLA } from './geometria.js';
import { punta } from './trazos.js';

const ANGULOS_SEMILLA = [38, 48, 58, 70, 84, 100, 120]; // grados, alrededor del polo norte (solo se dibujan líneas cerradas)
const PASO_CM = 0.2;

/**
 * Líneas de campo del imán, trazadas integrando (RK2) el campo de dos polos puntuales en los
 * extremos. Se calculan una sola vez en el sistema del imán y se trasladan con él.
 */
function calcularLineas() {
  const h = GEOMETRIA.longitudImanCm / 2;
  const direccion = (x, y) => {
    const rn = Math.hypot(x - h, y) ** 3;
    const rs = Math.hypot(x + h, y) ** 3;
    const bx = (x - h) / rn - (x + h) / rs;
    const by = y / rn - y / rs;
    const modulo = Math.hypot(bx, by);
    return [bx / modulo, by / modulo];
  };
  return ANGULOS_SEMILLA.map((grados) => {
    const a = (grados * Math.PI) / 180;
    let x = h + 0.25 * Math.cos(a);
    let y = 0.25 * Math.sin(a);
    const puntos = [x, y];
    for (let paso = 0; paso < 900; paso++) {
      const [ux, uy] = direccion(x, y);
      const [mx, my] = direccion(x + (ux * PASO_CM) / 2, y + (uy * PASO_CM) / 2);
      x += mx * PASO_CM;
      y += my * PASO_CM;
      if (Math.hypot(x + h, y) < 0.3) {
        puntos.push(-h, 0);
        break;
      }
      if (y < 0 || Math.abs(x) > 40 || y > 40) return null; // no se cierra: no se dibuja
      puntos.push(x, y);
    }
    return Float32Array.from(puntos);
  }).filter(Boolean);
}

function indiceDeFlecha(linea) {
  let recorrido = 0;
  const meta = Math.min(6, linea.length / 4); // aprox. a mitad de la línea o a 6 cm
  for (let i = 2; i < linea.length; i += 2) {
    recorrido += Math.hypot(linea[i] - linea[i - 2], linea[i + 1] - linea[i - 1]);
    if (recorrido >= meta) return i;
  }
  return linea.length - 2;
}

export class CampoView extends Dibujable {
  #lineas = calcularLineas();
  #flechas = this.#lineas.map(indiceDeFlecha);

  dibujar(ctx, { iman }) {
    const px = ESCALA.PX_POR_CM;
    const xc = cmAPx(iman.posicionXCm);
    const sx = iman.polaridadNorteDerecha ? 1 : -1;
    const alfa = 0.28 + 0.5 * (iman.campoT / LIMITES.campoT.max);
    const color = `rgba(36,44,38,${alfa.toFixed(3)})`;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, ESCALA.ANCHO_PX, REGLA.y0 - 6); // las líneas no cruzan la regla
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.3;
    ctx.lineJoin = 'round';
    for (let l = 0; l < this.#lineas.length; l++) {
      const linea = this.#lineas[l];
      for (const sy of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(xc + sx * linea[0] * px, EJE_Y_PX - sy * linea[1] * px);
        for (let i = 2; i < linea.length; i += 2) ctx.lineTo(xc + sx * linea[i] * px, EJE_Y_PX - sy * linea[i + 1] * px);
        ctx.stroke();
        const k = this.#flechas[l];
        const dx = sx * (linea[k] - linea[k - 2]) * px;
        const dy = -sy * (linea[k + 1] - linea[k - 1]) * px;
        punta(ctx, xc + sx * linea[k] * px, EJE_Y_PX - sy * linea[k + 1] * px, Math.atan2(dy, dx), 10, 7);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
