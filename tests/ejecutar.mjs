import { pruebas } from './pruebas.js';

let fallos = 0;
for (const { nombre, cuerpo } of pruebas) {
  try {
    await cuerpo();
    console.log(`  ok     ${nombre}`);
  } catch (error) {
    fallos++;
    console.log(`  FALLA  ${nombre}\n         ${error.message}`);
  }
}
console.log(`\n${pruebas.length - fallos} de ${pruebas.length} pruebas correctas`);
process.exit(fallos ? 1 : 0);
