import { ErrorValidacion } from '../excepciones/errores.js';
import { InstrumentoCanvas } from './InstrumentoCanvas.js';
import { PALETA } from './paleta.js';
import { rectRedondeado } from './trazos.js';

export const RANGOS_MA = Object.freeze([5, 50, 500]);
const FRECUENCIA_NATURAL = 16; // rad/s
const AMORTIGUAMIENTO = 0.7;
const ANGULO_MAXIMO = (48 * Math.PI) / 180;
const PIVOTE = Object.freeze({ x: 200, y: 250 });

const formatoMarca = (valor) => (Number.isInteger(valor) ? String(valor) : valor.toFixed(1)).replace('-', '−');

/** Galvanómetro analógico de cero central: la aguja es un oscilador amortiguado que sigue a I. */
export class Galvanometro extends InstrumentoCanvas {
  #rangoMa = 50;
  #desviacion = 0; // fracción del fondo de escala (−1 a 1)
  #velocidad = 0;
  #corrienteMa = 0;

  get rangoMa() {
    return this.#rangoMa;
  }
  set rangoMa(valor) {
    if (!RANGOS_MA.includes(valor)) {
      throw new ErrorValidacion('Rango del galvanómetro', valor, { min: RANGOS_MA[0], max: RANGOS_MA.at(-1), unidad: 'mA' });
    }
    this.#rangoMa = valor;
  }
  get sobrecarga() {
    return Math.abs(this.#corrienteMa) > this.#rangoMa;
  }
  get desviacion() {
    return this.#desviacion;
  }

  /** Avanza la dinámica de la aguja dtS segundos con la corriente dada (se llama en cada paso fijo). */
  integrar(corrienteMa, dtS) {
    this.#corrienteMa = corrienteMa;
    const objetivo = Math.max(-1.05, Math.min(1.05, corrienteMa / this.#rangoMa));
    const aceleracion =
      FRECUENCIA_NATURAL ** 2 * (objetivo - this.#desviacion) - 2 * AMORTIGUAMIENTO * FRECUENCIA_NATURAL * this.#velocidad;
    this.#velocidad += aceleracion * dtS;
    this.#desviacion += this.#velocidad * dtS;
  }

  reiniciar() {
    this.#desviacion = 0;
    this.#velocidad = 0;
    this.#corrienteMa = 0;
  }

  renderizar(ctx, ancho, alto) {
    this.escalarAlEspacioDeDiseno(ctx, ancho, alto);
    this.#caja(ctx);
    this.#escala(ctx);
    this.#indicadores(ctx);
    this.#aguja(ctx);
  }

  #caja(ctx) {
    const latón = ctx.createLinearGradient(0, 0, 400, 300);
    latón.addColorStop(0, PALETA.latonClaro);
    latón.addColorStop(0.5, PALETA.latonMedio);
    latón.addColorStop(1, PALETA.latonOscuro);
    ctx.fillStyle = latón;
    rectRedondeado(ctx, 4, 4, 392, 292, 20);
    ctx.fill();
    ctx.fillStyle = PALETA.papel;
    rectRedondeado(ctx, 24, 24, 352, 252, 10);
    ctx.fill();
    ctx.strokeStyle = '#5a4a24';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  #escala(ctx) {
    const radio = 188;
    ctx.save();
    rectRedondeado(ctx, 24, 24, 352, 252, 10);
    ctx.clip();
    ctx.strokeStyle = PALETA.tinta;
    ctx.fillStyle = PALETA.tinta;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(PIVOTE.x, PIVOTE.y, radio, -Math.PI / 2 - ANGULO_MAXIMO, -Math.PI / 2 + ANGULO_MAXIMO);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '15px Georgia, "Times New Roman", serif';
    for (let i = -20; i <= 20; i++) {
      const a = (i / 20) * ANGULO_MAXIMO;
      const largo = i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 9;
      ctx.lineWidth = i % 10 === 0 ? 2 : 1;
      const seno = Math.sin(a);
      const coseno = Math.cos(a);
      ctx.beginPath();
      ctx.moveTo(PIVOTE.x + radio * seno, PIVOTE.y - radio * coseno);
      ctx.lineTo(PIVOTE.x + (radio - largo) * seno, PIVOTE.y - (radio - largo) * coseno);
      ctx.stroke();
      if (i % 10 === 0) {
        ctx.fillText(formatoMarca((i / 20) * this.#rangoMa), PIVOTE.x + (radio - 38) * seno, PIVOTE.y - (radio - 38) * coseno);
      }
    }
    ctx.restore();
  }

  #indicadores(ctx) {
    ctx.fillStyle = PALETA.tinta;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'italic 24px Georgia, "Times New Roman", serif';
    ctx.fillText('mA', 200, 150);
    ctx.font = '14px "Gill Sans", "Trebuchet MS", sans-serif';
    ctx.fillText('galvanómetro de cero central', 200, 174);
    ctx.textAlign = 'left';
    ctx.fillText(`rango ±${this.#rangoMa} mA`, 40, 50);
    // Lámpara de sobrecarga.
    const encendida = this.sobrecarga;
    ctx.fillStyle = encendida ? '#e0382c' : '#6b3a34';
    ctx.beginPath();
    ctx.arc(352, 46, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2a2724';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PALETA.tinta;
    ctx.textAlign = 'right';
    ctx.fillText('sobrecarga', 366, 70);
    ctx.textAlign = 'left';
    // Bornes.
    for (const [x, color, signo] of [[70, '#26221f', '−'], [330, '#a3302a', '+']]) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, 258, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETA.papel;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(signo, x, 258);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  #aguja(ctx) {
    const angulo = this.#desviacion * ANGULO_MAXIMO;
    ctx.save();
    ctx.translate(PIVOTE.x, PIVOTE.y);
    ctx.rotate(angulo);
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(30,18,6,0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(3, 6);
    ctx.lineTo(3, -172);
    ctx.stroke();
    ctx.strokeStyle = '#a8322d';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 24);
    ctx.lineTo(0, -176);
    ctx.stroke();
    ctx.restore();
    const tapa = ctx.createRadialGradient(PIVOTE.x - 3, PIVOTE.y - 3, 1, PIVOTE.x, PIVOTE.y, 12);
    tapa.addColorStop(0, '#6a5d4c');
    tapa.addColorStop(1, '#241f1a');
    ctx.fillStyle = tapa;
    ctx.beginPath();
    ctx.arc(PIVOTE.x, PIVOTE.y, 11, 0, Math.PI * 2);
    ctx.fill();
  }
}
