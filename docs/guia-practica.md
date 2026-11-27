# Guía de práctica con el simulador

Tres ejercicios para usar el laboratorio como en una práctica real. Los valores esperados son los que da el modelo con los parámetros por defecto (N = 250, B = 1,0 T, A = 12 cm², R = 15 Ω); compáralos con los tuyos y con los datos de tu práctica.

## Ejercicio 1. La fem depende de la rapidez de variación del flujo

1. Pulsa «Iniciar oscilador» con f = 0,5 Hz y mira el pico de ε en el osciloscopio (CH2): unos **0,32 V**.
2. Sube f a 1,0 Hz: el pico se duplica (**≈ 0,65 V**).
3. Vuelve a 0,5 Hz y sube N a 500: el pico también se duplica (**≈ 0,65 V**).
4. Explica con ε = −N·dΦ/dt por qué ocurre cada cambio.
5. Fíjate en que ε vale 0 cuando el imán está en el centro de la bobina, justo cuando Φ es máximo. ¿Por qué?

## Ejercicio 2. La ley de Lenz

1. Detén el oscilador y arrastra lentamente el imán hacia la bobina, con el polo norte por delante. Anota qué polo aparece en la cara de la bobina que mira al imán y qué dice el texto bajo la mesa.
2. Aleja el imán. ¿Qué cambia?
3. Pulsa «Invertir polaridad» y repite. Registra al menos tres lecturas en cada caso y expórtalas.
4. Comprueba en tus datos que, al acercar, la cara que mira al imán repele, y al alejar, atrae.

## Ejercicio 3. Energía y frenado de Lenz

1. Pon N = 500, B = 1,3 T y f = 1 Hz. Activa «Frenado de Lenz sobre el imán» e inicia el oscilador.
2. Con R = 10 Ω, observa cuánto cae la amplitud: tras 6 s queda en **≈ 0,7 cm**.
3. Reinicia con R = 100 Ω: tras 6 s la amplitud sigue en **≈ 5,7 cm**.
4. Explica por qué una resistencia menor frena más (F = −(dψ/dx)²·v/R) y a dónde va la energía que pierde el imán (P = I²R).

## Para contrastar con el laboratorio real

Mide en tu práctica el pico de ε a dos velocidades distintas y compáralo con el simulador ajustando N, B y A. Anota las diferencias y propón por qué existen (autoinducción, imán real, resistencia del alambre).
