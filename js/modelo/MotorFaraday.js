import { SIMULACION } from '../config/constantes.js';
import { ErrorFisico } from '../excepciones/errores.js';
import { PerfilFlujo } from './PerfilFlujo.js';

/**
 * Ley de Faraday-Lenz:  ε = −N·dΦ/dt,  I = ε/R.
 * Convención de signos: +x hacia la derecha; el flujo es positivo si va hacia +x; I > 0 es el
 * sentido antihorario visto desde la derecha, que crea un campo inducido hacia +x.
 * Se desprecia la autoinducción de la bobina.
 */
export class MotorFaraday {
  #iman;
  #bobina;
  #tiempoS = 0;
  #flujoWb = 0; // por espira
  #dFlujoDtWbS = 0; // por espira
  #femV = 0;
  #corrienteA = 0;
  #potenciaW = 0;
  #fuerzaN = 0;

  constructor(iman, bobina) {
    if (!iman || !bobina) throw new ErrorFisico('El motor de inducción necesita un imán y una bobina.');
    this.#iman = iman;
    this.#bobina = bobina;
    this.refrescar();
  }

  /** Avanza el tiempo un paso y recalcula todas las magnitudes con el estado actual. */
  avanzar(dtS) {
    this.#tiempoS += dtS;
    this.refrescar();
  }

  /** Recalcula las magnitudes sin avanzar el tiempo (por ejemplo, tras cambiar un parámetro). */
  refrescar() {
    const n = this.#bobina.espiras;
    const x = this.#iman.posicionXCm - this.#bobina.posicionXCm;
    const dEnlaceDx = PerfilFlujo.dEnlaceDx(this.#iman, this.#bobina, x);
    this.#flujoWb = PerfilFlujo.enlaceWb(this.#iman, this.#bobina, x) / n;
    this.#dFlujoDtWbS = (dEnlaceDx / n) * this.#iman.velocidadMS; // dΦ/dt exacta
    this.#femV = -n * this.#dFlujoDtWbS; // Faraday
    this.#corrienteA = this.#femV / this.#bobina.resistenciaOhm; // Ohm
    this.#potenciaW = this.#femV * this.#corrienteA; // = I²R ≥ 0
    this.#fuerzaN = dEnlaceDx * this.#corrienteA; // fuerza de Lenz sobre el imán: F·v = −P
  }

  reiniciar() {
    this.#tiempoS = 0;
    this.refrescar();
  }

  get tiempoS() {
    return this.#tiempoS;
  }
  get flujoPorEspiraWb() {
    return this.#flujoWb;
  }
  get flujoPorEspiraMwb() {
    return this.#flujoWb * 1e3;
  }
  get dFlujoDtWbS() {
    return this.#dFlujoDtWbS;
  }
  get femV() {
    return this.#femV;
  }
  get corrienteA() {
    return this.#corrienteA;
  }
  get corrienteMa() {
    return this.#corrienteA * 1e3;
  }
  get potenciaW() {
    return this.#potenciaW;
  }
  get fuerzaLenzN() {
    return this.#fuerzaN;
  }

  /** Polos que aparecen en las caras de la bobina para oponerse a la variación del flujo. */
  estadoLenz() {
    if (Math.abs(this.corrienteMa) < SIMULACION.umbralCorrienteMa) {
      return { hayInduccion: false, sentido: 0, poloIzquierdo: null, poloDerecho: null, descripcion: 'Sin variación de flujo: no hay corriente inducida.' };
    }
    const sentido = Math.sign(this.#corrienteA); // +1: campo inducido hacia +x (N a la derecha)
    const flujoAumenta = Math.sign(this.#flujoWb) * this.#dFlujoDtWbS > 0;
    return {
      hayInduccion: true,
      sentido,
      poloIzquierdo: sentido > 0 ? 'S' : 'N',
      poloDerecho: sentido > 0 ? 'N' : 'S',
      descripcion: flujoAumenta
        ? 'El flujo aumenta: la bobina crea un campo opuesto para frenar el aumento.'
        : 'El flujo disminuye: la bobina crea un campo del mismo sentido para frenar la disminución.',
    };
  }
}
