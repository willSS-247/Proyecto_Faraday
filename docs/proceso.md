# Proceso de desarrollo

Registro de cómo se llegó a esta versión, escrito para poder explicarla y defenderla. Revisa cada punto y corrige lo que no refleje lo que hiciste tú.

## 1. Requisitos iniciales (del estudiante)

Simulador web de la ley de Faraday y la ley de Lenz para Física III, con HTML5, CSS3 y JavaScript ES6 sin librerías; arquitectura Modelo-Vista con POO (encapsulamiento con validación, herencia, polimorfismo con contratos, excepciones propias); estética de laboratorio clásico con bobina en dos capas, imán con polos, líneas de campo y flechas de corriente; ε = −N·dΦ/dt e I = ε/R; galvanómetro, osciloscopio de doble trazo, controles, modo manual y automático, y bitácora exportable a CSV.

## 2. Versión 1 y su auditoría

El estudiante tenía una primera versión que sentía hecha por IA y con errores. Se ejecutó su código y se encontraron, entre otros:

- La suite de pruebas fallaba en cada carga (el constructor del motor modificaba el imán).
- Las flechas de corriente y los polos inducidos nunca se dibujaban, y los polos estaban invertidos.
- Con el imán exactamente en el centro, ε valía −0,396 V en vez de 0 (derivada de un solo lado).
- El botón de audio lanzaba un error, y el audio no estaba en los requisitos.
- El flujo no salía de la geometría y los extremos de los controles daban 134 V y 26,7 A.

Resultado: una lista de 63 puntos y una sección de fidelidad a Faraday con criterios de aceptación.

## 3. Decisiones del estudiante

| Decisión | Motivo |
|---|---|
| Despreciar la autoinducción y declararlo | Modelo más simple; con los rangos elegidos afecta menos del 5 % |
| Eliminar el audio | No estaba en los requisitos |
| Imán con longitud real | Corrige la forma del flujo y coincide con el dibujo |
| Priorizar la fidelidad a la ley de Faraday | Es el objetivo del simulador |

## 4. Versión 2

Se reescribió el proyecto conservando la estructura por capas y se verificó con:

- Pruebas del modelo que pueden fallar (se comprobaron con mutaciones).
- Una referencia numérica independiente del flujo (inductancia mutua exacta).
- Una prueba de extremo a extremo en un navegador real.

## 5. Revisión como juez y correcciones

Se analizaron los puntos débiles de la versión 2. Se corrigió, entre otras cosas, que la fuerza de Lenz no frenaba al imán (ahora hay un modo con resorte y frenado real, con conservación de energía comprobada), el teclado que no acumulaba pulsaciones y la falta de documentación del proceso, las limitaciones y la bibliografía.

## 6. Qué hizo la IA y qué hiciste tú

Completa esta tabla con hechos.

| Tarea | IA | Estudiante |
|---|---|---|
| Requisitos y alcance | | |
| Código, pruebas y documentación | | |
| Decisiones de modelado (sección 3) | | |
| Revisión crítica y auditorías | | |
| Ejecución y comprobación de las pruebas | | |
| Contraste con datos de la práctica real | | |
