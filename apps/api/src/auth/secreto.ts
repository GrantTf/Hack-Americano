/** JWT_SECRET obligatorio en producción; en desarrollo usa uno fijo para no bloquear a nadie. */
export function secretoJwt(): string {
  const s = process.env.JWT_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === 'production' || process.env.VERCEL) throw new Error('Falta JWT_SECRET');
  return 'solo-desarrollo-cambiar-en-.env';
}
