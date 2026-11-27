/** Jerarquía de excepciones del laboratorio. Todas heredan de ErrorLaboratorio. */
export class ErrorLaboratorio extends Error {
  constructor(mensaje, opciones) {
    super(mensaje, opciones);
    this.name = new.target.name;
  }
}

/** Un parámetro está fuera de su rango o no es un número. */
export class ErrorValidacion extends ErrorLaboratorio {
  constructor(parametro, valor, limites) {
    super(`${parametro}: el valor ${valor} no es válido; debe estar entre ${limites.min} y ${limites.max} ${limites.unidad}.`);
    this.parametro = parametro;
    this.valor = valor;
    this.limites = limites;
  }
}

/** El modelo físico recibió un estado imposible. */
export class ErrorFisico extends ErrorLaboratorio {}

/** No se pudo registrar o exportar una medición. */
export class ErrorExportacion extends ErrorLaboratorio {}

/** Una clase abstracta no recibió la implementación de un método del contrato. */
export class ErrorNoImplementado extends ErrorLaboratorio {
  constructor(clase, metodo) {
    super(`${clase} debe implementar ${metodo}().`);
  }
}

/** Devuelve el valor si es un número finito dentro de los límites; si no, lanza ErrorValidacion. */
export function validarRango(parametro, valor, limites, { entero = false } = {}) {
  const valido =
    typeof valor === 'number' &&
    Number.isFinite(valor) &&
    valor >= limites.min &&
    valor <= limites.max &&
    (!entero || Number.isInteger(valor));
  if (!valido) throw new ErrorValidacion(parametro, valor, limites);
  return valor;
}
