import { MU0 } from '../js/config/constantes.js';

/**
 * Referencia independiente del modelo analítico: el imán se trata como un solenoide de corriente
 * superficial (equivalente a un cilindro magnetizado) y el flujo se obtiene integrando
 * numéricamente la inductancia mutua exacta entre espiras coaxiales (fórmula de Maxwell).
 * Incluye la variación del campo fuera del eje, que el modelo cerrado desprecia.
 */
function integralesEliptica(k) {
  let a = 1;
  let b = Math.sqrt(1 - k * k);
  let c = k;
  let suma = 0.5 * c * c;
  let potencia = 0.5;
  for (let n = 1; n < 40 && Math.abs(c) > 1e-16; n++) {
    const siguiente = { a: (a + b) / 2, b: Math.sqrt(a * b), c: (a - b) / 2 };
    ({ a, b, c } = siguiente);
    potencia *= 2;
    suma += potencia * c * c;
  }
  const K = Math.PI / (2 * a);
  return { K, E: K * (1 - suma) };
}

function inductanciaMutua(r1, r2, d) {
  const k = Math.sqrt((4 * r1 * r2) / ((r1 + r2) ** 2 + d * d));
  const { K, E } = integralesEliptica(k);
  return MU0 * Math.sqrt(r1 * r2) * ((2 / k - k) * K - (2 / k) * E);
}

/** Enlace de flujo ψ (Wb·vuelta) de referencia, con el imán a xCm del centro de la bobina. */
export function enlaceReferenciaWb(iman, bobina, xCm, { ns = 30, nt = 80 } = {}) {
  const L = iman.longitudCm / 100;
  const l = bobina.longitudM;
  const x = xCm / 100;
  const magnetizacion = iman.campoT / MU0; // A/m
  let suma = 0;
  for (let i = 0; i < ns; i++) {
    const s = -l / 2 + ((i + 0.5) * l) / ns;
    for (let j = 0; j < nt; j++) {
      const t = -L / 2 + ((j + 0.5) * L) / nt;
      suma += inductanciaMutua(bobina.radioM, iman.radioCm / 100, x + t - s);
    }
  }
  return iman.signo * bobina.espiras * (magnetizacion * (L / nt)) * (suma / ns);
}
