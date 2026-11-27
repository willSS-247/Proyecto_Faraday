/**
 * Constantes únicas del laboratorio (fuente de verdad).
 * En la interfaz las longitudes van en cm; en los cálculos se convierten a SI.
 */
export const MU0 = 4e-7 * Math.PI; // permeabilidad del vacío, H/m

export const ESCALA = Object.freeze({ PX_POR_CM: 24, ANCHO_PX: 1280, ALTO_PX: 720 });

/** Rangos válidos de cada parámetro. Los usan los setters, los mensajes de error y los sliders del HTML. */
export const LIMITES = Object.freeze({
  espiras: Object.freeze({ min: 50, max: 500, paso: 10, unidad: 'espiras' }),
  campoT: Object.freeze({ min: 0.2, max: 1.3, paso: 0.05, unidad: 'T' }),
  areaCm2: Object.freeze({ min: 6, max: 30, paso: 1, unidad: 'cm²' }),
  resistenciaOhm: Object.freeze({ min: 10, max: 100, paso: 5, unidad: 'Ω' }),
  frecuenciaHz: Object.freeze({ min: 0.1, max: 1, paso: 0.05, unidad: 'Hz' }),
  posicionCm: Object.freeze({ min: -18, max: 18, paso: 0.1, unidad: 'cm' }),
});

export const DEFECTO = Object.freeze({
  espiras: 250,
  campoT: 1.0,
  areaCm2: 12,
  resistenciaOhm: 15,
  frecuenciaHz: 0.5,
  posicionInicialCm: -12,
  amplitudOsciladorCm: 12,
});

/** Dimensiones físicas del imán (cilindro magnetizado a lo largo de su eje) y de la bobina. */
export const GEOMETRIA = Object.freeze({ longitudImanCm: 6, radioImanCm: 0.9, longitudBobinaCm: 5.4, densidadImanKgM3: 7500 });

export const SIMULACION = Object.freeze({
  pasoS: 1 / 240, // paso fijo: el resultado no depende de los fps
  maxFotogramaS: 0.1, // tope de tiempo real que se simula por fotograma
  umbralCorrienteMa: 0.05, // por debajo se considera que no hay corriente inducida
  tauSeguimientoS: 0.015, // suavizado del arrastre con el mouse
});
