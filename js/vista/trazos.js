/** Rectángulo con esquinas redondeadas (sin depender de ctx.roundRect). */
export function rectRedondeado(ctx, x, y, ancho, alto, radio) {
  const r = Math.min(radio, ancho / 2, alto / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + ancho, y, x + ancho, y + alto, r);
  ctx.arcTo(x + ancho, y + alto, x, y + alto, r);
  ctx.arcTo(x, y + alto, x, y, r);
  ctx.arcTo(x, y, x + ancho, y, r);
  ctx.closePath();
}

/** Triángulo (punta de flecha) centrado en (x, y), orientado según angulo (rad). Solo construye el trazo. */
export function punta(ctx, x, y, angulo, largo, ancho) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angulo);
  ctx.beginPath();
  ctx.moveTo(largo / 2, 0);
  ctx.lineTo(-largo / 2, ancho / 2);
  ctx.lineTo(-largo / 2, -ancho / 2);
  ctx.closePath();
  ctx.restore();
}
