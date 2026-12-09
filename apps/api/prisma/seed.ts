// Seed de demo (spec de Gianca, Día 1 mañana). Idempotente: se puede correr varias veces.
// - 8 usuarios de roles-permisos.md con la contraseña de SEED_PASSWORD (nunca en el código).
// - Si puntajes_riesgo / planes_zona están vacías: 20 puntajes y 3 acciones de ejemplo
//   (version_modelo 'ejemplo-seed'). Sebas las reemplaza al cargar el modelo real.
// Uso: pnpm --filter api seed
import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const USUARIOS = [
  { email: 'admin@territorio.demo', nombre: 'Admin', rol: 'admin' },
  { email: 'riesgo@territorio.demo', nombre: 'Equipo de Riesgo', rol: 'funcionario' },
  { email: 'planeacion@territorio.demo', nombre: 'Planeación', rol: 'funcionario' },
  { email: 'campo@territorio.demo', nombre: 'Equipo de Campo', rol: 'funcionario' },
  { email: 'ciudadana.esperanza@territorio.demo', nombre: 'Ciudadana La Esperanza', rol: 'ciudadano', id_hogar: 'HOG-00007', zonas: ['ZI-01'] },
  { email: 'ciudadano.altobonito@territorio.demo', nombre: 'Ciudadano Alto Bonito', rol: 'ciudadano', id_hogar: 'HOG-00652', zonas: ['ZD-01'] },
  { email: 'ciudadana.villalinda@territorio.demo', nombre: 'Ciudadana Villa Linda', rol: 'ciudadano', id_hogar: 'HOG-01110', zonas: ['ZF-01'] },
  { email: 'vecino@territorio.demo', nombre: 'Vecino ZI-01', rol: 'ciudadano', zonas: ['ZI-01'] },
] as const;

const nivel = (p: number) => (p < 40 ? 'bajo' : p < 60 ? 'medio' : p < 80 ? 'alto' : 'critico');

async function usuarios() {
  const clave = process.env.SEED_PASSWORD;
  if (!clave) throw new Error('Falta SEED_PASSWORD en .env');
  const hash = await bcrypt.hash(clave, 10);
  const hogares = new Set(
    (await prisma.hogares.findMany({
      where: { id_hogar: { in: USUARIOS.flatMap((u) => ('id_hogar' in u ? [u.id_hogar] : [])) } },
      select: { id_hogar: true },
    })).map((h) => h.id_hogar),
  );
  for (const u of USUARIOS) {
    const idHogar = 'id_hogar' in u ? u.id_hogar : null;
    if (idHogar && !hogares.has(idHogar)) console.warn(`  ${idHogar} no existe todavía: ${u.email} queda sin vincular`);
    const datos = {
      nombre: u.nombre, rol: u.rol, password_hash: hash, activo: true,
      id_hogar: idHogar && hogares.has(idHogar) ? idHogar : null,
      zonas: 'zonas' in u ? [...u.zonas] : [],
      acepta_notificaciones: u.rol === 'ciudadano',
    };
    await prisma.usuarios.upsert({ where: { email: u.email }, create: { email: u.email, ...datos }, update: datos });
  }
  console.log(`usuarios: ${USUARIOS.length} listos`);
}

async function puntajesEjemplo() {
  if ((await prisma.puntajes_riesgo.count()) > 0) return console.log('puntajes_riesgo: ya tiene datos, no se toca');
  // Primero los inmuebles de los hogares vinculados, luego 17 más repartidos entre zonas.
  const vinculados = await prisma.hogares.findMany({
    where: { id_hogar: { in: ['HOG-00007', 'HOG-00652', 'HOG-01110'] } }, select: { id_inmueble: true },
  });
  const otros = await prisma.inmuebles.findMany({
    where: { id_inmueble: { notIn: vinculados.map((v) => v.id_inmueble) } },
    orderBy: { id_inmueble: 'asc' }, take: 17,
    distinct: ['id_zona'],
  });
  const extra = otros.length < 17
    ? await prisma.inmuebles.findMany({ where: { id_inmueble: { notIn: [...vinculados.map((v) => v.id_inmueble), ...otros.map((o) => o.id_inmueble)] } }, take: 17 - otros.length, orderBy: { id_inmueble: 'asc' } })
    : [];
  const ids = [...vinculados.map((v) => v.id_inmueble), ...otros.map((o) => o.id_inmueble), ...extra.map((e) => e.id_inmueble)];
  if (!ids.length) return console.log('puntajes_riesgo: no hay inmuebles cargados todavía, se omite');
  const filas = await prisma.inmuebles.findMany({ where: { id_inmueble: { in: ids } } });
  for (const [k, i] of filas.entries()) {
    const amenaza = i.nivel_amenaza === 'alta' ? 32 : i.nivel_amenaza === 'media' ? 22 : 10;
    const fisica = i.estado_estructural === 'Malo' ? 26 : i.estado_estructural === 'Regular' ? 17 : 9;
    const social = Math.min(25, (i.num_personas ?? 0) * 2 + ((i.menores_5 ?? 0) + (i.adultos_mayores ?? 0)) * 3);
    const puntaje = Math.min(100, amenaza + fisica + social + (k % 5));
    await prisma.puntajes_riesgo.create({
      data: {
        id_inmueble: i.id_inmueble, puntaje, nivel: nivel(puntaje), version_modelo: 'ejemplo-seed',
        alerta_construccion_nueva: i.anio_construccion_aprox === 2026 && ['alta', 'media'].includes(i.nivel_amenaza ?? ''),
        factores: {
          amenaza, fisica, social,
          detalle: [
            { variable: 'nivel_amenaza', valor: i.nivel_amenaza, puntos: amenaza, max: 40 },
            { variable: 'estado_estructural', valor: i.estado_estructural, puntos: fisica, max: 35, ...(i.estado_estructural ? {} : { imputado: true }) },
            { variable: 'num_personas', valor: i.num_personas, puntos: social, max: 25 },
          ],
          texto: `EJEMPLO (seed): amenaza ${i.nivel_amenaza ?? 'sin dato'} de ${i.tipo_amenaza ?? 'riesgo'}, estructura ${i.estado_estructural ?? 'sin dato'}.`,
        },
      },
    });
  }
  console.log(`puntajes_riesgo: ${filas.length} filas de ejemplo`);
}

async function planesEjemplo() {
  if ((await prisma.planes_zona.count()) > 0) return console.log('planes_zona: ya tiene datos, no se toca');
  if (!(await prisma.zonas_amenaza.findUnique({ where: { id_zona: 'ZI-04' } }))) return console.log('planes_zona: falta la zona ZI-04, se omite');
  const costo = async (intervencion: string, cantidad: number) => {
    const c = await prisma.costos_referencia.findUnique({ where: { intervencion } });
    return c ? { intervencion, cantidad, costo_estimado_cop: Number(c.costo_referencia_cop) * cantidad } : {};
  };
  await prisma.planes_zona.createMany({
    data: [
      { id_zona: 'ZI-04', accion: 'mitigar', orden_prioridad: 1, descripcion: 'EJEMPLO: limpieza y mantenimiento del cauce', inmuebles_objetivo: 20, meta_reduccion_pct: 15, indicador: 'Metros de cauce limpios', ...(await costo('Limpieza y mantenimiento de cauce', 500)) },
      { id_zona: 'ZI-04', accion: 'vigilar', orden_prioridad: 2, descripcion: 'EJEMPLO: visitas técnicas a las viviendas de mayor puntaje', inmuebles_objetivo: 10, meta_reduccion_pct: 5, indicador: 'Visitas realizadas', ...(await costo('Visita técnica de evaluación', 10)) },
      { id_zona: 'ZI-04', accion: 'comunicar', orden_prioridad: 3, descripcion: 'EJEMPLO: alertas push cuando la lluvia supere el umbral', indicador: 'Dispositivos suscritos a la zona' },
    ],
  });
  console.log('planes_zona: 3 acciones de ejemplo en ZI-04');
}

try {
  await usuarios();
  await puntajesEjemplo();
  await planesEjemplo();
} finally {
  await prisma.$disconnect();
}
