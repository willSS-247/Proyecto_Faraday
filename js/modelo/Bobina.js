import { ComponenteLaboratorio } from './ComponenteLaboratorio.js';
import { DEFECTO, GEOMETRIA, LIMITES } from '../config/constantes.js';
import { validarRango } from '../excepciones/errores.js';

/** Solenoide de cobre centrado en el origen. Su radio sale del área: a = √(A/π). */
export class Bobina extends ComponenteLaboratorio {
  #espiras = DEFECTO.espiras;
  #areaCm2 = DEFECTO.areaCm2;
  #resistenciaOhm = DEFECTO.resistenciaOhm;
  #inicial;

  constructor(espiras = DEFECTO.espiras, areaCm2 = DEFECTO.areaCm2, resistenciaOhm = DEFECTO.resistenciaOhm) {
    super('Bobina de cobre');
    this.#inicial = {
      espiras: validarRango('Número de espiras', espiras, LIMITES.espiras, { entero: true }),
      areaCm2: validarRango('Área de la espira', areaCm2, LIMITES.areaCm2),
      resistenciaOhm: validarRango('Resistencia', resistenciaOhm, LIMITES.resistenciaOhm),
    };
    this.reiniciar();
  }

  /** La bobina está fija en el origen de la mesa. */
  get posicionXCm() {
    return 0;
  }

  get espiras() {
    return this.#espiras;
  }
  set espiras(valor) {
    this.#espiras = validarRango('Número de espiras', valor, LIMITES.espiras, { entero: true });
  }

  get areaCm2() {
    return this.#areaCm2;
  }
  set areaCm2(valor) {
    this.#areaCm2 = validarRango('Área de la espira', valor, LIMITES.areaCm2);
  }
  get areaM2() {
    return this.#areaCm2 * 1e-4;
  }
  get radioCm() {
    return Math.sqrt(this.#areaCm2 / Math.PI);
  }
  get radioM() {
    return this.radioCm / 100;
  }

  get resistenciaOhm() {
    return this.#resistenciaOhm;
  }
  set resistenciaOhm(valor) {
    this.#resistenciaOhm = validarRango('Resistencia', valor, LIMITES.resistenciaOhm);
  }

  get longitudCm() {
    return GEOMETRIA.longitudBobinaCm;
  }
  get longitudM() {
    return GEOMETRIA.longitudBobinaCm / 100;
  }

  reiniciar() {
    this.#espiras = this.#inicial.espiras;
    this.#areaCm2 = this.#inicial.areaCm2;
    this.#resistenciaOhm = this.#inicial.resistenciaOhm;
  }

  obtenerLectura() {
    return {
      'N (espiras)': this.#espiras,
      'A (cm²)': this.#areaCm2,
      'R (Ω)': this.#resistenciaOhm,
    };
  }
}
