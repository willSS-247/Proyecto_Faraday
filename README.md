# Laboratorio de inducción electromagnética

Simulador web de la **ley de Faraday** y la **ley de Lenz** para Física III (UPED). Solo HTML, CSS y JavaScript (módulos ES6) con Canvas 2D, sin librerías ni dependencias.

![Mesa de trabajo con el imán entrando en la bobina](docs/img/escena.png)

## Cómo abrirlo

- **GitHub Pages:** sube el contenido de la carpeta (con `index.html` en la raíz) y activa Pages sobre la rama principal.
- **Sin servidor:** abre `dist/laboratorio-faraday.html` con doble clic. Es el mismo proyecto en un solo archivo. Los módulos de `js/` no abren con doble clic porque los navegadores los bloquean en `file://`.
- **Con servidor local:** `python3 -m http.server` en esta carpeta y abre `http://localhost:8000`.
- Tras cambiar el código, regenera el archivo único con `npm run empaquetar` (Node 18 o superior). `npm test` falla si `dist/` quedó desactualizado.

## Cómo se usa

Arrastra el imán con el puntero o el dedo, o muévelo con las flechas del teclado (Mayús para ir más rápido). También puedes iniciar el oscilador. Cambia N, B, A, R y la frecuencia, invierte la polaridad y registra lecturas en la bitácora para exportarlas a CSV. El galvanómetro tiene tres rangos y el osciloscopio base de tiempo y escala por canal. Hay una práctica sugerida en [`docs/guia-practica.md`](docs/guia-practica.md).

**Frenado de Lenz.** Con la casilla activada, el oscilador es un resorte y la fuerza de Lenz frena de verdad al imán: m·x'' = −m·ω²·x + F_Lenz. La energía mecánica que pierde es exactamente la que disipa la resistencia (hay una prueba que lo comprueba). Sin la casilla, el imán sigue un movimiento impuesto y la fuerza de Lenz solo se muestra como lectura.

**Arrastre con el puntero.** El imán sigue al puntero con un pequeño suavizado (15 ms), así que va apenas por detrás de él y la velocidad mostrada es la del imán, no la del puntero.

## Modelo físico

- Ley de Faraday: **ε = −N·dΦ/dt**. Ley de Ohm: **I = ε/R**.
- El imán es un cilindro magnetizado de 6 cm (radio 0,9 cm, 0,11 kg) y **B es su remanencia Br**. La bobina tiene N espiras repartidas en 5,4 cm y su radio sale del área: a = √(A/π). La bobina dibuja unas N/40 espiras para que se vea; el cálculo usa las N reales.
- El enlace de flujo ψ = N·Φ(x) sale de una fórmula cerrada (`js/modelo/PerfilFlujo.js`) obtenida por reciprocidad con el campo axial de una espira. Su derivada es exacta, así que dΦ/dt = (dΦ/dx)·v no tiene error de diferencias finitas.
- Paso de tiempo **fijo** (1/240 s): el resultado no depende de los fps.
- **Lenz:** la bobina muestra en sus caras los polos que se oponen a la variación del flujo, y las flechas de corriente tienen el sentido de I y una velocidad que crece con |I|. También se muestran la potencia ε·I y la fuerza de frenado sobre el imán.
- **Convención de signos:** +x hacia la derecha. El flujo es positivo si va hacia +x. I > 0 es el sentido antihorario visto desde la derecha, que crea un campo inducido hacia +x.

## Limitaciones conocidas

- **No está validado con un experimento real.** Se verificó contra una integración numérica independiente (inductancia mutua exacta, incluido el campo fuera del eje), no contra mediciones. Lo recomendable es contrastarlo con los datos de la práctica de laboratorio.
- La aproximación de campo sobre el eje vale si el imán es más delgado que la bobina; los rangos de los controles lo garantizan.
- Se desprecia la autoinducción. Con los rangos permitidos τ = L/R es menor al 5 % de la escala de tiempo de la señal (lo vigila una prueba).
- N, A y R son independientes entre sí; en una bobina real, R crece con la longitud del alambre.
- Sin corrientes de Foucault, ruido de medición ni resistencia de contacto.
- Fuera del modo de frenado de Lenz, el movimiento del imán está impuesto desde fuera.

## Verificación

| Comprobación | Resultado medido | Umbral de la prueba |
|---|---|---|
| ε del motor frente a la derivada numérica de Φ(t) | menor al 2 % del pico | 2 % |
| Modelo frente a la referencia numérica independiente | 1,6 % de Φ(0) como máximo (A = 6, 12 y 30 cm²) | 3 % |
| Misma ε(t) a 30, 60 y 144 fps | pico idéntico dentro de 0,5 % | 0,5 % |
| Carga total Q = ∫I·dt a 10, 50 y 200 cm/s | igual al valor teórico dentro de 0,1 % y entre velocidades dentro de 0,2 % | 0,1 % y 0,2 % |
| Energía mecánica perdida frente a la disipada (frenado de Lenz) | dentro del 3 % de la energía inicial | 3 % |

Los umbrales se fijaron después de ver los resultados medidos y son márgenes de aceptación razonables para un modelo aproximado. Las pruebas se comprobaron con mutaciones (se rompió a propósito el signo de ε, los polos de Lenz, el tiempo y el frenado, y las pruebas fallaron).

- **Pruebas:** `npm test` (Node) o `tests/index.html` desde un servidor. Cubren el modelo, las vistas con un canvas simulado y la frescura de `dist/`.
- **Extremo a extremo:** `python3 tests/e2e.py` (opcional; necesita `pip install playwright` y `playwright install chromium`).

## Compatibilidad y rendimiento

- Probado en Chromium (Linux). **No se probó en Firefox, Safari ni con pantalla táctil real.** Por las funciones que usa (campos privados, `Array.at`, `replaceAll`) necesita un navegador reciente, aproximadamente Chrome o Edge 92, Firefox 90 o Safari 15.4 (sin comprobar).
- Rendimiento en Chromium sin tarjeta gráfica: 3,1 ms de JavaScript por fotograma (62 fps). Con la CPU limitada 4 veces baja a unos 35 fps y con 6 veces, a unos 22 fps. La física no cambia (paso fijo), solo la fluidez.
- Contraste de los textos entre 5:1 y 13:1 (calculado, criterio WCAG AA de 4,5:1).

## Estructura

```
index.html        css/laboratorio.css
js/
  config/         constantes únicas (límites, valores por defecto, geometría)
  excepciones/    ErrorLaboratorio → ErrorValidacion, ErrorFisico, ErrorExportacion, ErrorNoImplementado
  modelo/         Iman, Bobina (heredan de ComponenteLaboratorio), PerfilFlujo, MotorFaraday,
                  FuentesMovimiento (ArrastreManual, OsciladorArmonico, OsciladorFrenadoLenz),
                  Simulacion, Bitacora
  io/             ExportadorCsv
  vista/          Dibujable (Mesa, Campo, Bobina, Iman, Escena) e InstrumentoCanvas (Galvanometro, Osciloscopio)
  controlador/    ControladorEntrada (puntero y teclado), ControladorUI (DOM)
  Aplicacion.js   bucle de animación          main.js   arranque
tests/            pruebas del modelo, de las vistas y e2e
scripts/          empaquetar.mjs (genera dist/)
docs/             proceso.md, guia-practica.md
```

El modelo no conoce la vista. Los contratos son clases abstractas que lanzan `ErrorNoImplementado`: `ComponenteLaboratorio`, `FuenteMovimiento`, `Dibujable` e `InstrumentoCanvas`. Los setters validan con `ErrorValidacion`.

## Datos exportados

El CSV (UTF-8, coma como separador) guarda números sin redondear: t, x, v, B, polaridad, N, A, R, Φ por espira, ε, I, P y fuerza de Lenz, de modo que cada medición se puede reproducir.

## Declaración de uso de inteligencia artificial

<!-- Revisa y ajusta este texto para que describa exactamente lo que hiciste tú. -->

Este proyecto se desarrolló con la asistencia de Claude (Anthropic). La IA escribió el código, las pruebas y la documentación a partir de mis requisitos. Yo definí el alcance y los requisitos físicos, decidí las simplificaciones del modelo (sin autoinducción, imán con longitud real, sin audio), pedí y revisé una auditoría de la versión anterior, verifiqué la fidelidad a la ley de Faraday-Lenz con criterios de aceptación y ejecuté las pruebas. El proceso está en [`docs/proceso.md`](docs/proceso.md).

## Bibliografía

Las citas son orientativas: confirma edición, año y capítulos en tu biblioteca.

- Serway, R. A. y Jewett, J. W. *Física para ciencias e ingeniería*, vol. 2 (inducción electromagnética).
- Sears, F. W., Zemansky, M. W., Young, H. D. y Freedman, R. A. *Física universitaria*, vol. 2.
- Griffiths, D. J. *Introduction to Electrodynamics* (ley de Faraday, regla de Lenz e inductancia mutua).
- Jackson, J. D. *Classical Electrodynamics*.
- Maxwell, J. C. (1873). *A Treatise on Electricity and Magnetism* (inductancia mutua de circuitos circulares coaxiales).

## Licencia

Pendiente de elegir por el autor.
