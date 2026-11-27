// Prueba de humo de las vistas con un canvas simulado (no necesita navegador).
import { Galvanometro } from '../js/vista/Galvanometro.js';
import { Osciloscopio } from '../js/vista/Osciloscopio.js';
import { EscenaView } from '../js/vista/EscenaView.js';
import { Simulacion } from '../js/modelo/Simulacion.js';
import { ErrorValidacion } from '../js/excepciones/errores.js';

const llamadas = [];
const ctx = new Proxy({}, {
  get: (_, p) => (p === 'createLinearGradient' || p === 'createRadialGradient' ? () => ({ addColorStop() {} }) : (...a) => void llamadas.push([p, ...a])),
  set: () => true,
});
const canvas = () => ({ getContext: () => ctx, width: 0, height: 0 });
const textos = () => llamadas.filter((c) => c[0] === 'fillText').map((c) => c[1]);
let fallos = 0;
const comprobar = (nombre, condicion) => { console.log(`  ${condicion ? 'ok   ' : 'FALLA'}  ${nombre}`); if (!condicion) fallos++; };

const escena = new EscenaView(canvas(), canvas);
const sim = new Simulacion();
sim.iman.moverA(-6, 0.01, 50); // acercándose con el polo N por delante
sim.motor.refrescar();
llamadas.length = 0;
escena.dibujar(sim);
const t = textos();
comprobar('la escena dibuja los polos inducidos cuando hay corriente', t.includes('polos inducidos'));
comprobar('al acercar el polo N, la cara izquierda muestra N', t.filter((x) => x === 'N' || x === 'S').slice(-2)[0] === 'N');
sim.iman.moverA(-6, 0.01, 0);
sim.motor.refrescar();
llamadas.length = 0;
escena.dibujar(sim);
comprobar('sin movimiento no se dibujan polos inducidos', !textos().includes('polos inducidos'));

const galv = new Galvanometro(canvas());
for (let i = 0; i < 480; i++) galv.integrar(25, 1 / 240);
comprobar('la aguja se estabiliza en I / rango (25/50 = 0.5)', Math.abs(galv.desviacion - 0.5) < 0.01);
galv.rangoMa = 5;
galv.integrar(25, 1 / 240);
comprobar('sobrecarga si |I| supera el rango', galv.sobrecarga);
try { galv.rangoMa = 7; comprobar('rango inválido rechazado', false); } catch (e) { comprobar('rango inválido rechazado', e instanceof ErrorValidacion); }
galv.dibujar();

const osc = new Osciloscopio(canvas());
sim.usarOscilador(true);
sim.avanzar(2, (m) => osc.registrar(m));
osc.dibujar();
osc.establecerEscala('tiempo', 0.2);
osc.dibujar();
try { osc.establecerEscala('fem', 3); comprobar('escala inválida rechazada', false); } catch (e) { comprobar('escala inválida rechazada', e instanceof ErrorValidacion); }
console.log(`\n${fallos ? 'Hay fallos' : 'Vistas correctas'}`);
process.exit(fallos ? 1 : 0);
