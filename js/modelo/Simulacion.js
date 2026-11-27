import { SIMULACION } from '../config/constantes.js';
import { Bobina } from './Bobina.js';
import { ArrastreManual, OsciladorArmonico, OsciladorFrenadoLenz } from './FuentesMovimiento.js';
import { Iman } from './Iman.js';
import { MotorFaraday } from './MotorFaraday.js';

/** Orquesta el modelo: mueve el imán con la fuente activa y calcula la inducción en pasos fijos. */
export class Simulacion {
  #iman;
  #bobina;
  #motor;
  #manual = new ArrastreManual();
  #oscilador = new OsciladorArmonico();
  #dinamica;
  #frenado = false;
  #fuente = this.#manual;
  #oscilando = false;
  #acumuladorS = 0;

  constructor(iman = new Iman(), bobina = new Bobina()) {
    this.#iman = iman;
    this.#bobina = bobina;
    this.#motor = new MotorFaraday(iman, bobina);
    this.#dinamica = new OsciladorFrenadoLenz(iman, bobina);
    this.#manual.activar(iman.posicionXCm);
  }

  get iman() {
    return this.#iman;
  }
  get bobina() {
    return this.#bobina;
  }
  get motor() {
    return this.#motor;
  }
  get manual() {
    return this.#manual;
  }
  get oscilador() {
    return this.#oscilador;
  }
  get oscilando() {
    return this.#oscilando;
  }

  /** Frecuencia del oscilador (la natural del resorte, si el frenado de Lenz está activo). */
  get frecuenciaHz() {
    return this.#oscilador.frecuenciaHz;
  }
  set frecuenciaHz(valor) {
    this.#oscilador.frecuenciaHz = valor;
    this.#dinamica.frecuenciaHz = valor;
  }

  /** Si es true, el oscilador es un resorte y la fuerza de Lenz frena al imán de verdad. */
  get frenadoLenz() {
    return this.#frenado;
  }
  set frenadoLenz(activo) {
    const nuevo = Boolean(activo);
    if (nuevo === this.#frenado) return;
    this.#frenado = nuevo;
    if (this.#oscilando) this.#tomarControl(this.#fuenteOscilante());
  }

  #fuenteOscilante() {
    return this.#frenado ? this.#dinamica : this.#oscilador;
  }

  #tomarControl(fuente) {
    this.#fuente = fuente;
    fuente.activar(this.#iman.posicionXCm, this.#iman.velocidadCmS);
  }

  usarOscilador(activo) {
    if (activo === this.#oscilando) return;
    this.#oscilando = activo;
    this.#tomarControl(activo ? this.#fuenteOscilante() : this.#manual);
  }

  /**
   * Avanza dtRealS segundos de tiempo real en pasos fijos. alPaso(motor, pasoS) se llama tras
   * cada paso, para que los instrumentos muestreen a una cadencia independiente de los fps.
   */
  avanzar(dtRealS, alPaso) {
    this.#acumuladorS += Math.min(Math.max(dtRealS, 0), SIMULACION.maxFotogramaS);
    const paso = SIMULACION.pasoS;
    while (this.#acumuladorS >= paso) {
      const x = this.#fuente.siguientePosicionCm(this.#iman.posicionXCm, paso);
      this.#iman.moverA(x, paso, this.#fuente.velocidadCmS);
      this.#motor.avanzar(paso);
      alPaso?.(this.#motor, paso);
      this.#acumuladorS -= paso;
    }
  }

  reiniciar() {
    this.#oscilando = false;
    this.#frenado = false;
    this.#fuente = this.#manual;
    this.#iman.reiniciar();
    this.#bobina.reiniciar();
    this.#motor.reiniciar();
    this.#manual.activar(this.#iman.posicionXCm);
    this.#acumuladorS = 0;
  }

  /** Una fila de medición: los componentes aportan sus parámetros de forma polimórfica. */
  tomarLectura() {
    const m = this.#motor;
    return Object.assign(
      { 't (s)': m.tiempoS },
      ...[this.#iman, this.#bobina].map((componente) => componente.obtenerLectura()),
      {
        'Φ_B por espira (mWb)': m.flujoPorEspiraMwb,
        'ε (V)': m.femV,
        'I (mA)': m.corrienteMa,
        'P (mW)': m.potenciaW * 1e3,
        'F_Lenz (mN)': m.fuerzaLenzN * 1e3,
      },
    );
  }
}
