import { ErrorExportacion } from '../excepciones/errores.js';

/** Convierte la bitácora a CSV (UTF-8 con BOM, coma como separador, punto decimal). */
export class ExportadorCsv {
  static generar(filas) {
    if (!filas.length) throw new ErrorExportacion('No hay mediciones registradas para exportar.');
    const columnas = Object.keys(filas[0]);
    const celda = (valor) =>
      typeof valor === 'number' ? String(Number(valor.toPrecision(9))) : `"${String(valor).replaceAll('"', '""')}"`;
    const lineas = [columnas.map(celda).join(',')];
    for (const fila of filas) lineas.push(columnas.map((c) => celda(fila[c])).join(','));
    return lineas.join('\r\n');
  }

  static descargar(texto, nombre = 'faraday-mediciones.csv') {
    try {
      const blob = new Blob(['\ufeff', texto], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.download = nombre;
      document.body.append(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (causa) {
      throw new ErrorExportacion('El navegador no pudo crear el archivo CSV.', { cause: causa });
    }
  }
}
