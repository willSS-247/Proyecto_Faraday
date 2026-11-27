import { LIMITES } from '../config/constantes.js';
import { ErrorLaboratorio } from '../excepciones/errores.js';
import { ExportadorCsv } from '../io/ExportadorCsv.js';
import { RANGOS_MA } from '../vista/Galvanometro.js';
import { ESCALAS_OSC } from '../vista/Osciloscopio.js';

const fmt = (valor, decimales) => {
  const n = Math.abs(valor) < 0.5 * 10 ** -decimales ? 0 : valor;
  return n.toFixed(decimales).replace('-', '−');
};

const SLIDERS = [
  { id: 'espiras', limites: LIMITES.espiras, dec: 0, leer: (s) => s.bobina.espiras, escribir: (s, v) => (s.bobina.espiras = v) },
  { id: 'campo', limites: LIMITES.campoT, dec: 2, leer: (s) => s.iman.campoT, escribir: (s, v) => (s.iman.campoT = v) },
  { id: 'area', limites: LIMITES.areaCm2, dec: 0, leer: (s) => s.bobina.areaCm2, escribir: (s, v) => (s.bobina.areaCm2 = v) },
  { id: 'resistencia', limites: LIMITES.resistenciaOhm, dec: 0, leer: (s) => s.bobina.resistenciaOhm, escribir: (s, v) => (s.bobina.resistenciaOhm = v) },
  { id: 'frecuencia', limites: LIMITES.frecuenciaHz, dec: 2, leer: (s) => s.frecuenciaHz, escribir: (s, v) => (s.frecuenciaHz = v) },
];

const COLUMNAS = [
  ['t (s)', 2],
  ['x_imán (cm)', 1],
  ['v_imán (cm/s)', 1],
  ['Φ_B por espira (mWb)', 4],
  ['ε (V)', 3],
  ['I (mA)', 2],
];

/** Une el DOM con el modelo: controles, lecturas, instrumentos, bitácora y avisos. */
export class ControladorUI {
  #doc;
  #sim;
  #bitacora;
  #galv;
  #osc;
  #ultimo = new Map();
  #temporizadorAviso = null;

  constructor(documento, { simulacion, bitacora, galvanometro, osciloscopio }) {
    this.#doc = documento;
    this.#sim = simulacion;
    this.#bitacora = bitacora;
    this.#galv = galvanometro;
    this.#osc = osciloscopio;
  }

  #el = (id) => this.#doc.getElementById(id);

  /** Ejecuta una acción del usuario; los errores del laboratorio se muestran como aviso. */
  #accion(funcion) {
    try {
      funcion();
    } catch (error) {
      this.mostrarError(error);
    }
  }

  iniciar() {
    for (const s of SLIDERS) {
      const el = this.#el(`ctl-${s.id}`);
      Object.assign(el, { min: s.limites.min, max: s.limites.max, step: s.limites.paso });
      el.addEventListener('input', () =>
        this.#accion(() => {
          s.escribir(this.#sim, Number(el.value));
          this.#sim.motor.refrescar();
          this.#mostrarValor(s);
        }),
      );
    }
    this.#llenarSelect('sel-rango', RANGOS_MA, (v) => `±${v} mA`, (v) => (this.#galv.rangoMa = v), this.#galv.rangoMa);
    for (const [canal, id, unidad] of [['tiempo', 'sel-tiempo', 's/div'], ['flujo', 'sel-flujo', 'mWb/div'], ['fem', 'sel-fem', 'V/div']]) {
      this.#llenarSelect(id, ESCALAS_OSC[canal], (v) => `${v} ${unidad}`, (v) => this.#osc.establecerEscala(canal, v), this.#osc.escala(canal));
    }
    this.#clic('btn-polaridad', () => {
      this.#sim.iman.invertirPolaridad();
      this.#sim.motor.refrescar();
    });
    this.#clic('btn-oscilador', () => this.#sim.usarOscilador(!this.#sim.oscilando));
    this.#clic('btn-reiniciar', () => {
      this.#sim.reiniciar();
      this.#galv.reiniciar();
      this.#osc.limpiar();
      this.sincronizarControles();
    });
    this.#el('chk-frenado').addEventListener('change', (e) => this.#accion(() => (this.#sim.frenadoLenz = e.target.checked)));
    this.#clic('btn-congelar', () => (this.#osc.congelado = !this.#osc.congelado));
    this.#clic('btn-registrar', () => {
      this.#bitacora.registrar(this.#sim.tomarLectura());
      this.#pintarTabla();
    });
    this.#clic('btn-exportar', () => ExportadorCsv.descargar(ExportadorCsv.generar(this.#bitacora.filas)));
    this.#clic('btn-limpiar', () => {
      this.#bitacora.limpiar();
      this.#pintarTabla();
    });
    this.sincronizarControles();
    this.#pintarTabla();
  }

  #clic(id, accion) {
    this.#el(id).addEventListener('click', () => this.#accion(accion));
  }

  #llenarSelect(id, valores, etiqueta, aplicar, actual) {
    const select = this.#el(id);
    for (const v of valores) select.add(new Option(etiqueta(v), String(v), false, v === actual));
    select.addEventListener('change', () =>
      this.#accion(() => {
        try {
          aplicar(Number(select.value));
        } catch (error) {
          select.value = String(actual);
          throw error;
        }
      }),
    );
  }

  /** Lleva los controles al estado del modelo (al iniciar y tras reiniciar). */
  sincronizarControles() {
    for (const s of SLIDERS) {
      this.#el(`ctl-${s.id}`).value = s.leer(this.#sim);
      this.#mostrarValor(s);
    }
    this.#el('chk-frenado').checked = this.#sim.frenadoLenz;
  }

  #mostrarValor(s) {
    const unidad = s.limites.unidad === 'espiras' ? '' : ` ${s.limites.unidad}`;
    this.#el(`sal-${s.id}`).textContent = `${fmt(s.leer(this.#sim), s.dec)}${unidad}`;
  }

  #escribir(id, texto) {
    if (this.#ultimo.get(id) === texto) return;
    this.#ultimo.set(id, texto);
    this.#el(id).textContent = texto;
  }

  /** Refresca lecturas y estados de botones (se llama unas 10 veces por segundo). */
  actualizarLecturas() {
    const { motor, iman } = this.#sim;
    this.#escribir('v-t', fmt(motor.tiempoS, 2));
    this.#escribir('v-x', fmt(iman.posicionXCm, 1));
    this.#escribir('v-v', fmt(iman.velocidadCmS, 1));
    this.#escribir('v-flujo', fmt(motor.flujoPorEspiraMwb, 4));
    this.#escribir('v-fem', fmt(motor.femV, 3));
    this.#escribir('v-i', fmt(motor.corrienteMa, 2));
    this.#escribir('v-p', fmt(motor.potenciaW * 1e3, 3));
    this.#escribir('v-f', fmt(motor.fuerzaLenzN * 1e3, 2));
    this.#escribir('lenz-texto', motor.estadoLenz().descripcion);
    this.#escribir('estado-polaridad', iman.polaridadNorteDerecha ? 'N a la derecha' : 'N a la izquierda');
    const oscilando = this.#sim.oscilando;
    this.#escribir('btn-oscilador', oscilando ? 'Detener oscilador' : 'Iniciar oscilador');
    this.#el('btn-oscilador').setAttribute('aria-pressed', String(oscilando));
    this.#escribir('btn-congelar', this.#osc.congelado ? 'Continuar' : 'Congelar');
    this.#el('btn-congelar').setAttribute('aria-pressed', String(this.#osc.congelado));
  }

  #pintarTabla() {
    const cuerpo = this.#el('tabla-cuerpo');
    cuerpo.replaceChildren();
    this.#bitacora.filas.forEach((fila, indice) => {
      const tr = this.#doc.createElement('tr');
      tr.append(this.#celda(String(indice + 1)));
      for (const [clave, decimales] of COLUMNAS) tr.append(this.#celda(fmt(fila[clave], decimales)));
      const quitar = this.#doc.createElement('button');
      quitar.type = 'button';
      quitar.className = 'quitar';
      quitar.textContent = 'Quitar';
      quitar.setAttribute('aria-label', `Quitar la lectura ${indice + 1}`);
      quitar.addEventListener('click', () =>
        this.#accion(() => {
          this.#bitacora.eliminar(indice);
          this.#pintarTabla();
        }),
      );
      const td = this.#doc.createElement('td');
      td.append(quitar);
      tr.append(td);
      cuerpo.append(tr);
    });
    this.#el('bitacora-vacia').hidden = this.#bitacora.cantidad > 0;
    this.#el('bitacora-contador').textContent = `${this.#bitacora.cantidad} lecturas`;
  }

  #celda(texto) {
    const td = this.#doc.createElement('td');
    td.textContent = texto;
    return td;
  }

  mostrarError(error) {
    const esDelLaboratorio = error instanceof ErrorLaboratorio;
    if (!esDelLaboratorio) console.error(error);
    const aviso = this.#el('aviso');
    aviso.textContent = esDelLaboratorio ? error.message : `Error inesperado: ${error?.message ?? error}`;
    aviso.hidden = false;
    clearTimeout(this.#temporizadorAviso);
    this.#temporizadorAviso = setTimeout(() => (aviso.hidden = true), 6000);
  }
}
