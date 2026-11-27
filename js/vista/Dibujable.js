import { ErrorNoImplementado } from '../excepciones/errores.js';

/** Contrato de todo elemento que se dibuja en la escena: dibujar(ctx, estado). */
export class Dibujable {
  constructor() {
    if (new.target === Dibujable) throw new ErrorNoImplementado('Dibujable', 'constructor (clase abstracta)');
  }

  /** estado = { iman, bobina, lenz, corrienteMa, fase } */
  dibujar(/* ctx, estado */) {
    throw new ErrorNoImplementado(this.constructor.name, 'dibujar');
  }
}
