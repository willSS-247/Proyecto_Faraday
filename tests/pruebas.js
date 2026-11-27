import { DEFECTO, LIMITES, MU0, SIMULACION } from '../js/config/constantes.js';
import {
  ErrorExportacion,
  ErrorLaboratorio,
  ErrorNoImplementado,
  ErrorValidacion,
} from '../js/excepciones/errores.js';
import { ExportadorCsv } from '../js/io/ExportadorCsv.js';
import { Bitacora } from '../js/modelo/Bitacora.js';
import { Bobina } from '../js/modelo/Bobina.js';
import { ComponenteLaboratorio } from '../js/modelo/ComponenteLaboratorio.js';
import { ControladorEntrada } from '../js/controlador/ControladorEntrada.js';
import { ArrastreManual, FuenteMovimiento } from '../js/modelo/FuentesMovimiento.js';
import { Iman } from '../js/modelo/Iman.js';
import { MotorFaraday } from '../js/modelo/MotorFaraday.js';
import { PerfilFlujo } from '../js/modelo/PerfilFlujo.js';
import { Simulacion } from '../js/modelo/Simulacion.js';
import { enlaceReferenciaWb } from './referencia.js';

export const pruebas = [];
const prueba = (nombre, cuerpo) => pruebas.push({ nombre, cuerpo });

function afirmar(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}
function casiIgual(real, esperado, tolRel, mensaje, escala = Math.abs(esperado)) {
  const error = Math.abs(real - esperado) / (escala || 1);
  if (!(error <= tolRel)) {
    throw new Error(`${mensaje}: obtenido ${real}, esperado ${esperado} (error relativo ${error.toExponential(2)} > ${tolRel})`);
  }
}
function lanza(funcion, Clase, mensaje) {
  try {
    funcion();
  } catch (error) {
    if (error instanceof Clase) return;
    throw new Error(`${mensaje}: se lanzó ${error?.name} en lugar de ${Clase.name}`);
  }
  throw new Error(`${mensaje}: no se lanzó ${Clase.name}`);
}

/** Simulación con el imán en xCm moviéndose a vCmS (cm/s). */
function estado(xCm, vCmS, { espiras, campoT, areaCm2, resistenciaOhm, norteDerecha = true } = {}) {
  const sim = new Simulacion();
  if (espiras) sim.bobina.espiras = espiras;
  if (campoT) sim.iman.campoT = campoT;
  if (areaCm2) sim.bobina.areaCm2 = areaCm2;
  if (resistenciaOhm) sim.bobina.resistenciaOhm = resistenciaOhm;
  if (!norteDerecha) sim.iman.invertirPolaridad();
  sim.iman.moverA(xCm, 0.01, vCmS);
  sim.motor.refrescar();
  return sim;
}

function correrOscilador(dtFotograma, segundos = 3) {
  const sim = new Simulacion();
  sim.usarOscilador(true);
  const serie = { t: [], flujo: [], fem: [] };
  let maxFem = 0;
  const paso = SIMULACION.pasoS;
  sim.avanzar(0, null);
  for (let tiempo = 0; tiempo < segundos - 1e-9; tiempo += dtFotograma) {
    sim.avanzar(dtFotograma, (motor) => {
      serie.t.push(motor.tiempoS);
      serie.flujo.push(motor.flujoPorEspiraWb);
      serie.fem.push(motor.femV);
      maxFem = Math.max(maxFem, Math.abs(motor.femV));
    });
  }
  return { sim, serie, maxFem, paso };
}

// ---------- Ley de Faraday: ε = −N·dΦ/dt ----------

prueba('La derivada analítica dψ/dx coincide con la diferencia centrada de ψ(x)', () => {
  const iman = new Iman();
  const bobina = new Bobina();
  const h = 1e-3; // cm
  let maximo = 0;
  const posiciones = [-15, -8, -3, -1, 0.5, 2, 5, 9, 14];
  for (const x of posiciones) {
    maximo = Math.max(maximo, Math.abs(PerfilFlujo.dEnlaceDx(iman, bobina, x)));
  }
  for (const x of posiciones) {
    const numerica = (PerfilFlujo.enlaceWb(iman, bobina, x + h) - PerfilFlujo.enlaceWb(iman, bobina, x - h)) / ((2 * h) / 100);
    casiIgual(PerfilFlujo.dEnlaceDx(iman, bobina, x), numerica, 1e-6, `dψ/dx en x=${x} cm`, maximo);
  }
});

prueba('ε = −N·dΦ/dt: la fem del motor coincide con la derivada numérica de Φ(t) (oscilador)', () => {
  const { serie, sim } = correrOscilador(SIMULACION.pasoS, 2.5);
  const n = sim.bobina.espiras;
  const dt = SIMULACION.pasoS;
  const pico = Math.max(...serie.fem.map(Math.abs));
  let peor = 0;
  for (let k = 1; k < serie.t.length - 1; k++) {
    const numerica = -n * ((serie.flujo[k + 1] - serie.flujo[k - 1]) / (2 * dt));
    peor = Math.max(peor, Math.abs(serie.fem[k] - numerica) / pico);
  }
  afirmar(peor < 0.02, `el error máximo fue ${(peor * 100).toFixed(2)} % del pico (se pide < 2 %)`);
});

prueba('ε = 0 con el imán en el centro (Φ máximo), aunque se mueva rápido', () => {
  for (const v of [5, 50, 200]) {
    const sim = estado(0, v);
    afirmar(Math.abs(sim.motor.femV) < 1e-12, `ε = ${sim.motor.femV} V con v = ${v} cm/s`);
  }
});

prueba('El flujo es máximo en el centro y simétrico: Φ(−x) = Φ(x)', () => {
  const iman = new Iman();
  const bobina = new Bobina();
  const centro = PerfilFlujo.enlaceWb(iman, bobina, 0);
  for (const x of [1, 3, 6, 12]) {
    const a = PerfilFlujo.enlaceWb(iman, bobina, x);
    casiIgual(PerfilFlujo.enlaceWb(iman, bobina, -x), a, 1e-12, `simetría en ${x} cm`);
    afirmar(a < centro, `Φ(${x}) debería ser menor que Φ(0)`);
  }
});

prueba('La carga total Q = ∫I·dt no depende de la velocidad: Q = −ΔΦ·N/R', () => {
  const resultados = [];
  for (const v of [10, 50, 200]) {
    const sim = new Simulacion();
    const dt = 1 / 2400;
    let x = -18;
    sim.iman.colocarEn(x);
    sim.motor.refrescar();
    let carga = 0;
    let anterior = sim.motor.corrienteA;
    while (x < 0) {
      x = Math.min(0, x + v * dt);
      sim.iman.moverA(x, dt, v);
      sim.motor.avanzar(dt);
      carga += 0.5 * (anterior + sim.motor.corrienteA) * dt;
      anterior = sim.motor.corrienteA;
    }
    const esperada = -(PerfilFlujo.enlaceWb(sim.iman, sim.bobina, 0) - PerfilFlujo.enlaceWb(sim.iman, sim.bobina, -18)) / sim.bobina.resistenciaOhm;
    casiIgual(carga, esperada, 1e-3, `Q a ${v} cm/s`);
    resultados.push(carga);
  }
  casiIgual(resultados[0], resultados[2], 2e-3, 'Q a 10 cm/s frente a 200 cm/s');
});

prueba('ε es proporcional a N y a v, y cambia de signo con la polaridad y con el sentido', () => {
  const base = estado(-3, 40, { espiras: 100 }).motor.femV;
  casiIgual(estado(-3, 40, { espiras: 200 }).motor.femV, 2 * base, 1e-12, 'doble de espiras');
  casiIgual(estado(-3, 80, { espiras: 100 }).motor.femV, 2 * base, 1e-12, 'doble de velocidad');
  casiIgual(estado(-3, 40, { espiras: 100, norteDerecha: false }).motor.femV, -base, 1e-12, 'polaridad invertida');
  casiIgual(estado(-3, -40, { espiras: 100 }).motor.femV, -base, 1e-12, 'sentido contrario');
  casiIgual(estado(-3, 40, { espiras: 100, resistenciaOhm: 20 }).motor.corrienteA, base / 20, 1e-12, 'I = ε/R');
});

// ---------- Ley de Lenz ----------

prueba('Lenz: al acercar un polo, la cara que lo mira muestra el mismo polo (repulsión)', () => {
  const casos = [
    { x: -6, v: 50, norteDerecha: true, cara: 'poloIzquierdo', esperado: 'N' },
    { x: -6, v: 50, norteDerecha: false, cara: 'poloIzquierdo', esperado: 'S' },
    { x: 6, v: -50, norteDerecha: true, cara: 'poloDerecho', esperado: 'S' },
    { x: 6, v: -50, norteDerecha: false, cara: 'poloDerecho', esperado: 'N' },
  ];
  for (const { x, v, norteDerecha, cara, esperado } of casos) {
    const lenz = estado(x, v, { norteDerecha }).motor.estadoLenz();
    afirmar(lenz.hayInduccion, `debe haber inducción en x=${x}`);
    afirmar(lenz[cara] === esperado, `x=${x}, v=${v}, N a la ${norteDerecha ? 'derecha' : 'izquierda'}: ${cara} = ${lenz[cara]}, esperado ${esperado}`);
  }
});

prueba('Lenz: al alejar el imán, la cara más cercana muestra el polo opuesto (atracción)', () => {
  const alejandose = estado(-6, -50).motor.estadoLenz(); // N a la derecha, se aleja hacia la izquierda: cara izquierda mira su extremo S
  afirmar(alejandose.poloIzquierdo === 'N' || alejandose.poloIzquierdo === 'S', 'debe haber polos');
  const lenz = estado(6, 50).motor.estadoLenz(); // se aleja hacia la derecha; su extremo más cercano a la bobina es el S
  afirmar(lenz.poloDerecho === 'N', `cara derecha = ${lenz.poloDerecho}, esperado N (atrae al extremo S que se aleja)`);
  const lenzIzq = estado(-6, -50).motor.estadoLenz(); // se aleja hacia la izquierda; su extremo más cercano es el N
  afirmar(lenzIzq.poloIzquierdo === 'S', `cara izquierda = ${lenzIzq.poloIzquierdo}, esperado S (atrae al extremo N que se aleja)`);
});

prueba('Lenz: el sentido de I es el que crea un campo que se opone a la variación del flujo', () => {
  for (const [x, v] of [[-6, 50], [-6, -50], [6, 50], [6, -50], [-2, 30], [2, -30]]) {
    const { motor } = estado(x, v);
    const campoInducidoHaciaMasX = Math.sign(motor.corrienteA); // I > 0 crea campo hacia +x
    const variacion = Math.sign(motor.dFlujoDtWbS); // Φ > 0 en esta polaridad
    afirmar(campoInducidoHaciaMasX === -variacion, `x=${x}, v=${v}: el campo inducido no se opone a dΦ/dt`);
  }
});

prueba('Energía: P = ε·I = I²R ≥ 0 y la fuerza de Lenz frena al imán (F·v = −P)', () => {
  for (const [x, v] of [[-8, 60], [-3, 60], [-3, -60], [2, 25], [7, -90]]) {
    const { motor, iman, bobina } = estado(x, v);
    casiIgual(motor.potenciaW, motor.corrienteA ** 2 * bobina.resistenciaOhm, 1e-12, 'P = I²R');
    afirmar(motor.potenciaW >= 0, 'P debe ser ≥ 0');
    casiIgual(motor.fuerzaLenzN * iman.velocidadMS, -motor.potenciaW, 1e-9, 'F·v = −P', Math.abs(motor.potenciaW) || 1);
  }
});

// ---------- Independencia de los fps ----------

prueba('La misma ε(t) a 30, 60 y 144 fps con el mismo movimiento', () => {
  const picos = [30, 60, 144].map((fps) => correrOscilador(1 / fps, 3).maxFem);
  for (const pico of picos) casiIgual(pico, picos[1], 5e-3, 'pico de ε');
});

// ---------- Modelo físico frente a la referencia ----------

prueba('Φ(x) coincide con la referencia numérica independiente (campo fuera del eje incluido)', () => {
  const tolerancia = 0.03;
  for (const area of [10, 12, 30]) {
    const iman = new Iman();
    const bobina = new Bobina(250, area, 15);
    const centro = Math.abs(enlaceReferenciaWb(iman, bobina, 0));
    for (const x of [0, 2, 4, 6, 8, 12]) {
      const modelo = PerfilFlujo.enlaceWb(iman, bobina, x);
      const referencia = enlaceReferenciaWb(iman, bobina, x);
      casiIgual(modelo, referencia, tolerancia, `A=${area} cm², x=${x} cm`, centro);
    }
  }
});

prueba('Los rangos de los sliders mantienen despreciable la autoinducción (τ/T < 5 %)', () => {
  const N = LIMITES.espiras.max;
  const A = LIMITES.areaCm2.max * 1e-4;
  const R = LIMITES.resistenciaOhm.min;
  const L = (MU0 * N * N * A) / 0.054;
  const tau = L / R;
  const vMax = 2 * Math.PI * LIMITES.frecuenciaHz.max * DEFECTO.amplitudOsciladorCm; // cm/s
  const escalaTiempo = 7 / vMax; // los picos de ε están separados ≈ 7 cm
  afirmar(tau / escalaTiempo < 0.05, `τ/T = ${((tau / escalaTiempo) * 100).toFixed(1)} %`);
});

prueba('Con los valores por defecto el galvanómetro (±50 mA) no se satura; en los extremos no supera ±500 mA', () => {
  const defecto = correrOscilador(1 / 60, 4);
  const imax = Math.max(...defecto.serie.fem.map((e) => Math.abs(e) / defecto.sim.bobina.resistenciaOhm)) * 1e3;
  afirmar(imax < 50 && imax > 10, `I máxima por defecto = ${imax.toFixed(1)} mA`);
  const sim = new Simulacion();
  sim.bobina.espiras = LIMITES.espiras.max;
  sim.bobina.areaCm2 = LIMITES.areaCm2.max;
  sim.bobina.resistenciaOhm = LIMITES.resistenciaOhm.min;
  sim.iman.campoT = LIMITES.campoT.max;
  sim.frecuenciaHz = LIMITES.frecuenciaHz.max;
  sim.usarOscilador(true);
  let extremo = 0;
  for (let i = 0; i < 240 * 3; i++) {
    sim.avanzar(1 / 240);
    extremo = Math.max(extremo, Math.abs(sim.motor.corrienteMa));
  }
  afirmar(extremo < 500, `I máxima en los extremos = ${extremo.toFixed(0)} mA`);
});

// ---------- Fuentes de movimiento ----------

prueba('El arrastre manual alcanza el objetivo y se detiene (v → 0)', () => {
  const fuente = new ArrastreManual();
  fuente.activar(0);
  fuente.fijarObjetivoCm(5);
  let x = 0;
  for (let i = 0; i < 240; i++) x = fuente.siguientePosicionCm(x, SIMULACION.pasoS);
  casiIgual(x, 5, 1e-3, 'posición final');
  afirmar(Math.abs(fuente.velocidadCmS) < 0.1, `v final = ${fuente.velocidadCmS} cm/s`);
});

prueba('El oscilador arranca sin saltos desde la posición y el sentido actuales', () => {
  const sim = new Simulacion();
  sim.iman.moverA(5, 0.01, -30);
  sim.usarOscilador(true);
  sim.avanzar(SIMULACION.pasoS);
  afirmar(Math.abs(sim.iman.posicionXCm - 5) < 0.2, `salto de posición: ${sim.iman.posicionXCm}`);
  afirmar(sim.iman.velocidadCmS < 0, 'debe seguir moviéndose hacia −x');
});

// ---------- POO: contratos, validación y excepciones ----------

prueba('Las clases abstractas no se pueden instanciar y exigen su contrato', () => {
  lanza(() => new ComponenteLaboratorio('x'), ErrorNoImplementado, 'ComponenteLaboratorio');
  lanza(() => new FuenteMovimiento(), ErrorNoImplementado, 'FuenteMovimiento');
  class Incompleto extends ComponenteLaboratorio {}
  lanza(() => new Incompleto('x').obtenerLectura(), ErrorNoImplementado, 'obtenerLectura');
  class SinPosicion extends FuenteMovimiento {}
  lanza(() => new SinPosicion().siguientePosicionCm(0, 0.1), ErrorNoImplementado, 'siguientePosicionCm');
});

prueba('Polimorfismo: imán y bobina entregan su lectura por el mismo contrato', () => {
  const lecturas = [new Iman(), new Bobina()].map((c) => c.obtenerLectura());
  afirmar('B_imán (T)' in lecturas[0] && 'N (espiras)' in lecturas[1], 'faltan claves en las lecturas');
});

prueba('Los setters validan y lanzan ErrorValidacion (que es un ErrorLaboratorio)', () => {
  const bobina = new Bobina();
  const iman = new Iman();
  lanza(() => (bobina.espiras = 10), ErrorValidacion, 'espiras < mín');
  lanza(() => (bobina.espiras = 100.5), ErrorValidacion, 'espiras no entera');
  lanza(() => (bobina.areaCm2 = Number.NaN), ErrorValidacion, 'área NaN');
  lanza(() => (bobina.resistenciaOhm = -5), ErrorValidacion, 'resistencia negativa');
  lanza(() => (iman.campoT = 5), ErrorValidacion, 'B > máx');
  lanza(() => iman.moverA(99, 0.01), ErrorValidacion, 'posición fuera de rango');
  lanza(() => (bobina.espiras = 10), ErrorLaboratorio, 'jerarquía');
  try {
    bobina.espiras = 10;
  } catch (error) {
    afirmar(error.message.includes('50') && error.message.includes('500'), `el mensaje no indica los límites: ${error.message}`);
  }
  bobina.espiras = LIMITES.espiras.min;
  bobina.espiras = LIMITES.espiras.max;
});

prueba('Reiniciar restablece posición, polaridad, B y parámetros de la bobina', () => {
  const sim = new Simulacion();
  sim.iman.campoT = 0.5;
  sim.iman.invertirPolaridad();
  sim.bobina.espiras = 400;
  sim.bobina.areaCm2 = 20;
  sim.bobina.resistenciaOhm = 50;
  sim.usarOscilador(true);
  sim.avanzar(0.5);
  sim.reiniciar();
  afirmar(sim.iman.posicionXCm === DEFECTO.posicionInicialCm, 'posición');
  afirmar(sim.iman.velocidadCmS === 0, 'velocidad');
  afirmar(sim.iman.campoT === DEFECTO.campoT, 'campo B');
  afirmar(sim.iman.polaridadNorteDerecha, 'polaridad');
  afirmar(sim.bobina.espiras === DEFECTO.espiras && sim.bobina.areaCm2 === DEFECTO.areaCm2 && sim.bobina.resistenciaOhm === DEFECTO.resistenciaOhm, 'bobina');
  afirmar(sim.motor.tiempoS === 0 && !sim.oscilando, 'tiempo y oscilador');
});

prueba('Construir el motor no modifica el imán ni la bobina', () => {
  const iman = new Iman(-5, 0.7);
  iman.invertirPolaridad();
  const bobina = new Bobina(300, 14, 25);
  new MotorFaraday(iman, bobina);
  afirmar(iman.posicionXCm === -5 && iman.campoT === 0.7 && !iman.polaridadNorteDerecha, 'el imán cambió');
  afirmar(bobina.espiras === 300 && bobina.areaCm2 === 14 && bobina.resistenciaOhm === 25, 'la bobina cambió');
});

// ---------- Bitácora y CSV ----------

prueba('La bitácora registra, elimina, limpia y respeta su tope', () => {
  const bitacora = new Bitacora();
  const sim = new Simulacion();
  bitacora.registrar(sim.tomarLectura());
  bitacora.registrar(sim.tomarLectura());
  afirmar(bitacora.cantidad === 2, 'cantidad');
  bitacora.eliminar(0);
  afirmar(bitacora.cantidad === 1, 'eliminar');
  lanza(() => bitacora.eliminar(5), ErrorLaboratorio, 'índice inexistente');
  bitacora.limpiar();
  for (let i = 0; i < Bitacora.MAX_FILAS; i++) bitacora.registrar({ i });
  lanza(() => bitacora.registrar({ i: -1 }), ErrorLaboratorio, 'bitácora llena');
});

prueba('El CSV guarda números crudos con todos los parámetros y se puede leer de vuelta', () => {
  const sim = new Simulacion();
  sim.usarOscilador(true);
  sim.avanzar(1.1);
  const fila = sim.tomarLectura();
  const csv = ExportadorCsv.generar([fila, fila]);
  const lineas = csv.split('\r\n');
  afirmar(lineas.length === 3, 'debe haber encabezado + 2 filas');
  const encabezados = lineas[0].split(',').map((c) => c.replaceAll('"', ''));
  for (const clave of ['A (cm²)', 'R (Ω)', 'N (espiras)', 'B_imán (T)', 'polaridad', 'ε (V)', 'I (mA)']) {
    afirmar(encabezados.includes(clave), `falta la columna ${clave}`);
  }
  const valores = lineas[1].split(',');
  const indiceFem = encabezados.indexOf('ε (V)');
  casiIgual(Number(valores[indiceFem]), fila['ε (V)'], 1e-8, 'ε exportada', Math.abs(fila['ε (V)']) || 1);
  lanza(() => ExportadorCsv.generar([]), ErrorExportacion, 'CSV vacío');
});

// ---------- Frenado de Lenz real (el imán pierde energía) ----------

function sistemaFrenado({ espiras = 500, campoT = 1.3, resistenciaOhm = 10, frenado = true } = {}) {
  const sim = new Simulacion();
  sim.bobina.espiras = espiras;
  sim.iman.campoT = campoT;
  sim.bobina.resistenciaOhm = resistenciaOhm;
  sim.frenadoLenz = frenado;
  sim.usarOscilador(true);
  return sim;
}
const energiaMecanicaJ = (sim) => {
  const omega = 2 * Math.PI * sim.frecuenciaHz;
  return 0.5 * sim.iman.masaKg * (sim.iman.velocidadMS ** 2 + (omega * sim.iman.posicionXCm / 100) ** 2);
};

prueba('Con el frenado de Lenz, la energía mecánica perdida es exactamente la disipada en la resistencia', () => {
  const sim = sistemaFrenado();
  sim.avanzar(SIMULACION.pasoS); // fija el estado inicial
  const e0 = energiaMecanicaJ(sim);
  let disipada = 0;
  for (let i = 0; i < 240 * 3; i++) sim.avanzar(SIMULACION.pasoS, (motor, dt) => (disipada += motor.potenciaW * dt));
  const perdida = e0 - energiaMecanicaJ(sim);
  afirmar(disipada > 0.3 * e0, `se disipó muy poco (${disipada} J de ${e0} J): la prueba no es exigente`);
  afirmar(Math.abs(perdida - disipada) < 0.03 * e0, `ΔE mecánica = ${perdida} J, energía disipada = ${disipada} J (E₀ = ${e0} J)`);
});

prueba('Con el frenado activo la amplitud decae; sin él, se mantiene', () => {
  const amplitud = (sim) => {
    let maximo = 0;
    for (let i = 0; i < 240 * 1; i++) {
      sim.avanzar(SIMULACION.pasoS);
      maximo = Math.max(maximo, Math.abs(sim.iman.posicionXCm));
    }
    return maximo;
  };
  const con = sistemaFrenado();
  const sin = sistemaFrenado({ frenado: false });
  const inicialCon = amplitud(con);
  const inicialSin = amplitud(sin);
  con.avanzar(4);
  sin.avanzar(4);
  afirmar(amplitud(con) < 0.7 * inicialCon, 'con frenado la amplitud debería caer por debajo del 70 %');
  casiIgual(amplitud(sin), inicialSin, 0.02, 'sin frenado la amplitud se mantiene');
});

prueba('Activar o desactivar el frenado con el imán en movimiento no produce saltos', () => {
  const sim = sistemaFrenado({ frenado: false });
  sim.avanzar(0.7);
  const antes = { x: sim.iman.posicionXCm, v: sim.iman.velocidadCmS };
  sim.frenadoLenz = true;
  sim.avanzar(SIMULACION.pasoS);
  afirmar(Math.abs(sim.iman.posicionXCm - antes.x) < 0.3, 'salto de posición');
  afirmar(Math.abs(sim.iman.velocidadCmS - antes.v) < 0.1 * Math.abs(antes.v) + 1, 'salto de velocidad');
});

prueba('Reiniciar apaga el frenado de Lenz', () => {
  const sim = sistemaFrenado();
  sim.reiniciar();
  afirmar(!sim.frenadoLenz && !sim.oscilando, 'el frenado debería quedar apagado');
});

prueba('El teclado acumula pulsaciones rápidas: seis pulsaciones suman seis pasos', () => {
  const sim = new Simulacion();
  const manejadores = {};
  const canvas = { addEventListener: (tipo, f) => (manejadores[tipo] = f) };
  new ControladorEntrada(canvas, {}, sim);
  const inicio = sim.iman.posicionXCm;
  for (let i = 0; i < 6; i++) manejadores.keydown({ key: 'ArrowRight', shiftKey: false, preventDefault() {} });
  casiIgual(sim.manual.objetivoCm, inicio + 6 * 0.75, 1e-9, 'objetivo tras 6 pulsaciones');
});
