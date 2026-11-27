import { ErrorLaboratorio } from '../excepciones/errores.js';

/** Registro de mediciones. Guarda números sin redondear; el formato es cosa de la vista. */
export class Bitacora {
  static MAX_FILAS = 500;
  #filas = [];

  get cantidad() {
    return this.#filas.length;
  }
  get filas() {
    return [...this.#filas];
  }

  registrar(fila) {
    if (this.#filas.length >= Bitacora.MAX_FILAS) {
      throw new ErrorLaboratorio(`La bitácora está llena (${Bitacora.MAX_FILAS} lecturas). Exporta o limpia antes de seguir.`);
    }
    this.#filas.push(Object.freeze({ ...fila }));
  }

  eliminar(indice) {
    if (!Number.isInteger(indice) || indice < 0 || indice >= this.#filas.length) {
      throw new ErrorLaboratorio(`No existe la lectura número ${indice + 1}.`);
    }
    this.#filas.splice(indice, 1);
  }

  limpiar() {
    this.#filas.length = 0;
  }
}
