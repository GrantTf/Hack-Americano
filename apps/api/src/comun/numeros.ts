/** Prisma devuelve numeric como Decimal y count(*) como bigint: los pasamos a number para el JSON. */
export const num = (v: unknown): number => (v === null || v === undefined ? 0 : Number(v));
export const numONull = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));
