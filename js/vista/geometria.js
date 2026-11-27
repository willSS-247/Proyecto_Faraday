import { ESCALA } from '../config/constantes.js';

/** Geometría de la escena (coordenadas lógicas de 1280 × 720 px). */
export const ORIGEN_X_PX = ESCALA.ANCHO_PX / 2;
export const EJE_Y_PX = 300;
export const MESA_Y_PX = 430;
export const REGLA = Object.freeze({ x0: 16, x1: 1264, y0: 628, alto: 62 });
export const POSTES = Object.freeze({
  izquierdo: Object.freeze({ x: ORIGEN_X_PX - 72, y: 540 }),
  derecho: Object.freeze({ x: ORIGEN_X_PX + 72, y: 540 }),
});

export const cmAPx = (cm) => ORIGEN_X_PX + cm * ESCALA.PX_POR_CM;
export const pxACm = (px) => (px - ORIGEN_X_PX) / ESCALA.PX_POR_CM;
export const largoPx = (cm) => cm * ESCALA.PX_POR_CM;

/** Cuántas espiras se dibujan (una por cada ≈40 reales, entre 5 y 13). */
export function espirasVisibles(espiras) {
  return Math.min(13, Math.max(5, Math.round(espiras / 40)));
}
