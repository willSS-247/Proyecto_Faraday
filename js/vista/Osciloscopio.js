import { SIMULACION } from '../config/constantes.js';
import { ErrorValidacion } from '../excepciones/errores.js';
import { InstrumentoCanvas } from './InstrumentoCanvas.js';
import { PALETA } from './paleta.js';
import { rectRedondeado } from './trazos.js';

export const ESCALAS_OSC = Object.freeze({
  tiempo: Object.freeze([0.1, 0.2, 0.5, 1]), // s/div
  flujo: Object.freeze([0.02, 0.05, 0.1, 0.2]), // mWb/div
  fem: Object.freeze([0.05, 0.1, 0.2, 0.5, 1]), // V/div
});
const UNIDADES = Object.freeze({ tiempo: 's/div', flujo: 'mWb/div', fem: 'V/div' });

const MUESTRAS_POR_PASO = 2;
const HZ_MUESTREO = 1 / (SIMULACION.pasoS * MUESTRAS_POR_PASO); // 120 muestras por segundo de tiempo simulado
const CAPACIDAD = Math.ceil(10 * Math.max(...ESCALAS_OSC.tiempo) * HZ_MUESTREO) + 8;
const DIV_X = 10;
const DIV_Y = 6;
const PANTALLA = Object.freeze({ x0: 46, x1: 382, paneles: [Object.freeze({ y0: 30, y1: 134 }), Object.freeze({ y0: 158, y1: 262 })] });

const textoEscala = (v) => String(v);

/** Osciloscopio de doble trazo: CH1 = Φ_B por espira (mWb), CH2 = ε (V), con base de tiempo y escalas. */
export class Osciloscopio extends InstrumentoCanvas {
  #flujo = new Float32Array(CAPACIDAD);
  #fem = new Float32Array(CAPACIDAD);
  #cabeza = 0;
  #cantidad = 0;
  #contador = 0;
  #congelado = false;
  #escala = { tiempo: 0.5, flujo: 0.1, fem: 0.2 };

  get congelado() {
    return this.#congelado;
  }
  set congelado(valor) {
    this.#congelado = Boolean(valor);
  }

  escala(canal) {
    return this.#escala[canal];
  }
  establecerEscala(canal, valor) {
    const opciones = ESCALAS_OSC[canal];
    if (!opciones?.includes(valor)) {
      throw new ErrorValidacion(`Escala del osciloscopio (${canal})`, valor, {
        min: opciones?.[0],
        max: opciones?.at(-1),
        unidad: UNIDADES[canal] ?? '',
      });
    }
    this.#escala[canal] = valor;
  }

  /** Se llama tras cada paso fijo de la simulación; guarda una muestra cada MUESTRAS_POR_PASO pasos. */
  registrar(motor) {
    if (this.#congelado || this.#contador++ % MUESTRAS_POR_PASO !== 0) return;
    this.#flujo[this.#cabeza] = motor.flujoPorEspiraMwb;
    this.#fem[this.#cabeza] = motor.femV;
    this.#cabeza = (this.#cabeza + 1) % CAPACIDAD;
    this.#cantidad = Math.min(this.#cantidad + 1, CAPACIDAD);
  }

  limpiar() {
    this.#cabeza = 0;
    this.#cantidad = 0;
    this.#contador = 0;
  }

  renderizar(ctx, ancho, alto) {
    this.escalarAlEspacioDeDiseno(ctx, ancho, alto);
    ctx.fillStyle = PALETA.baquelita;
    rectRedondeado(ctx, 2, 2, 396, 296, 14);
    ctx.fill();
    ctx.strokeStyle = PALETA.latonMedio;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETA.pantalla;
    rectRedondeado(ctx, 10, 10, 380, 280, 8);
    ctx.fill();

    const canales = [
      { datos: this.#flujo, porDiv: this.#escala.flujo, color: PALETA.trazoFlujo, titulo: 'CH1  Φ por espira', unidad: 'mWb/div' },
      { datos: this.#fem, porDiv: this.#escala.fem, color: PALETA.trazoFem, titulo: 'CH2  ε', unidad: 'V/div' },
    ];
    canales.forEach((canal, i) => {
      const { y0, y1 } = PANTALLA.paneles[i];
      this.#reticula(ctx, y0, y1);
      this.#rotulo(ctx, canal, y0);
      this.#trazo(ctx, canal, y0, y1);
    });
    ctx.fillStyle = '#9fc4ae';
    ctx.font = '14px "Gill Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${textoEscala(this.#escala.tiempo)} s/div`, PANTALLA.x1, 281);
    ctx.textAlign = 'left';
    ctx.fillText(this.#congelado ? 'Congelado' : 'En vivo', PANTALLA.x0, 281);
  }

  #reticula(ctx, y0, y1) {
    const { x0, x1 } = PANTALLA;
    const dx = (x1 - x0) / DIV_X;
    const dy = (y1 - y0) / DIV_Y;
    ctx.lineWidth = 1;
    for (let i = 0; i <= DIV_X; i++) {
      ctx.strokeStyle = i === DIV_X / 2 ? '#3b6b51' : PALETA.reticula;
      ctx.beginPath();
      ctx.moveTo(x0 + i * dx, y0);
      ctx.lineTo(x0 + i * dx, y1);
      ctx.stroke();
    }
    for (let j = 0; j <= DIV_Y; j++) {
      ctx.strokeStyle = j === DIV_Y / 2 ? '#3b6b51' : PALETA.reticula;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + j * dy);
      ctx.lineTo(x1, y0 + j * dy);
      ctx.stroke();
    }
    ctx.strokeStyle = '#3b6b51';
    const yc = (y0 + y1) / 2;
    for (let i = 0; i < DIV_X * 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (i * dx) / 5, yc - 2.5);
      ctx.lineTo(x0 + (i * dx) / 5, yc + 2.5);
      ctx.stroke();
    }
  }

  #rotulo(ctx, { titulo, porDiv, unidad, color }, y0) {
    ctx.font = '14px "Gill Sans", "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = color;
    ctx.fillText(`${titulo}   ${textoEscala(porDiv)} ${unidad}`, PANTALLA.x0, y0 - 6);
    // Marca del cero del canal, en el borde izquierdo de la retícula.
    const yc = y0 + ((PANTALLA.paneles[0].y1 - PANTALLA.paneles[0].y0) / 2);
    ctx.beginPath();
    ctx.moveTo(PANTALLA.x0 - 3, yc);
    ctx.lineTo(PANTALLA.x0 - 12, yc - 5);
    ctx.lineTo(PANTALLA.x0 - 12, yc + 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#9fc4ae';
    ctx.textAlign = 'right';
    ctx.fillText('0', PANTALLA.x0 - 15, yc + 4);
    ctx.textAlign = 'left';
  }

  #trazo(ctx, { datos, porDiv, color }, y0, y1) {
    const { x0, x1 } = PANTALLA;
    const muestrasVentana = DIV_X * this.#escala.tiempo * HZ_MUESTREO;
    const m = Math.min(this.#cantidad, Math.ceil(muestrasVentana));
    if (m < 2) return;
    const yc = (y0 + y1) / 2;
    const pxPorMuestra = (x1 - x0) / muestrasVentana;
    const pxPorUnidad = (y1 - y0) / DIV_Y / porDiv;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.clip();
    ctx.lineJoin = 'round';
    for (const [grosor, alfa] of [[3.6, 0.22], [1.4, 1]]) {
      ctx.globalAlpha = alfa;
      ctx.strokeStyle = color;
      ctx.lineWidth = grosor;
      ctx.beginPath();
      for (let j = 0; j < m; j++) {
        const indice = (this.#cabeza - m + j + 2 * CAPACIDAD) % CAPACIDAD;
        const x = x1 - (m - 1 - j) * pxPorMuestra;
        const y = yc - datos[indice] * pxPorUnidad;
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
