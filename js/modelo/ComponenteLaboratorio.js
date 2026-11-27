import { ErrorNoImplementado } from '../excepciones/errores.js';

/**
 * Clase abstracta de todo elemento físico del laboratorio.
 * Contrato: obtenerLectura() y reiniciar().
 */
export class ComponenteLaboratorio {
  #nombre;

  constructor(nombre) {
    if (new.target === ComponenteLaboratorio) {
      throw new ErrorNoImplementado('ComponenteLaboratorio', 'constructor (clase abstracta)');
    }
    this.#nombre = nombre;
  }

  get nombre() {
    return this.#nombre;
  }

  /** Parámetros actuales como { 'etiqueta (unidad)': valor }. */
  obtenerLectura() {
    throw new ErrorNoImplementado(this.constructor.name, 'obtenerLectura');
  }

  /** Vuelve al estado inicial. */
  reiniciar() {
    throw new ErrorNoImplementado(this.constructor.name, 'reiniciar');
  }
}
