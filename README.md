# Laboratorio de inducción electromagnética

Simulador web de la **ley de Faraday** y la **ley de Lenz** para Física III (UPED).

![Mesa de trabajo con el imán entrando en la bobina](docs/img/escena.png)

## Cómo se usarlo

Arrastra el imán con el puntero, o muévelo con las flechas del teclado. También puedes iniciar el oscilador. Cambia N, B, A, R y la frecuencia, invierte la polaridad y registra lecturas en la bitácora para exportarlas a CSV. El galvanómetro tiene tres rangos y el osciloscopio base de tiempo y escala por canal. Hay una práctica sugerida en [`docs/guia-practica.md`](docs/guia-practica.md).

**Frenado de Lenz.** Con la casilla activada, el oscilador es un resorte y la fuerza de Lenz frena de verdad al imán: m·x'' = −m·ω²·x + F_Lenz. La energía mecánica que pierde es exactamente la que disipa la resistencia. Sin la casilla, el imán sigue un movimiento impuesto y la fuerza de Lenz solo se muestra como lectura.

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


