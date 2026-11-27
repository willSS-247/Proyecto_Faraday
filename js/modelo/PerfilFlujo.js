/**
 * Acoplamiento magnético entre el imán y la bobina.
 *
 * Imán: cilindro de longitud L magnetizado a lo largo de su eje (remanencia Br, sección Am).
 * Bobina: N espiras de radio a repartidas uniformemente en una longitud ℓ.
 *
 * Por reciprocidad, el enlace de flujo es ψ = N·Φ = ∫ M·B_bobina/I dV. Con el campo axial de
 * una espira, B = μ0·a²/(2·(a²+z²)^(3/2)), y su integral exacta en z y en la posición de cada
 * espira, queda una fórmula cerrada con raíces cuadradas (S(u) = √(u²+a²)):
 *
 *   ψ(x) = [N·Br·Am / (2ℓ)] · [ S(x+p) − S(x+q) − S(x−q) + S(x−p) ],  p = (L+ℓ)/2,  q = (L−ℓ)/2
 *
 * Aproximación: el campo de cada espira se toma sobre el eje a lo largo del imán (válido si el
 * radio del imán es menor que el de la bobina). Su derivada también es exacta:
 *
 *   dψ/dx = [N·Br·Am / (2ℓ)] · [ g(x+p) − g(x+q) − g(x−q) + g(x−p) ],  g(u) = u/S(u)
 */
export class PerfilFlujo {
  /** Enlace de flujo ψ = N·Φ en Wb·vuelta, con el centro del imán a xRelCm del centro de la bobina. */
  static enlaceWb(iman, bobina, xRelCm) {
    const { k, a, p, q } = PerfilFlujo.#parametros(iman, bobina);
    const x = xRelCm / 100;
    const S = (u) => Math.hypot(u, a);
    return iman.signo * k * (S(x + p) - S(x + q) - S(x - q) + S(x - p));
  }

  /** Derivada espacial dψ/dx en Wb·vuelta/m. */
  static dEnlaceDx(iman, bobina, xRelCm) {
    const { k, a, p, q } = PerfilFlujo.#parametros(iman, bobina);
    const x = xRelCm / 100;
    const g = (u) => u / Math.hypot(u, a);
    return iman.signo * k * (g(x + p) - g(x + q) - g(x - q) + g(x - p));
  }

  static #parametros(iman, bobina) {
    const L = iman.longitudCm / 100;
    const l = bobina.longitudM;
    return {
      k: (bobina.espiras * iman.campoT * iman.areaSeccionM2) / (2 * l),
      a: bobina.radioM,
      p: (L + l) / 2,
      q: (L - l) / 2,
    };
  }
}
