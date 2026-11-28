/** Ejecuta un script SQL de prisma/sql contra DIRECT_URL (sesión) sin mostrar la cadena de conexión. Uso: node prisma/sql/aplicar.js archivo.sql */
const fs = require('fs');
const path = require('path');
const { PrismaClient } = require('@prisma/client');

const env = fs.readFileSync(path.join(__dirname, '..', '..', '.env'), 'utf8');
const url = (env.match(/^DIRECT_URL\s*=\s*(.*)$/m) || [])[1]?.trim().replace(/^"|"$/g, '');
if (!url) throw new Error('Falta DIRECT_URL en apps/api/.env');
const sql = fs.readFileSync(path.join(__dirname, process.argv[2]), 'utf8');

(async () => {
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  try {
    await prisma.$executeRawUnsafe(sql);
    const tablas = await prisma.$queryRawUnsafe(
      "SELECT count(*)::int AS total, count(*) FILTER (WHERE rowsecurity)::int AS con_rls FROM pg_tables WHERE schemaname = 'public'",
    );
    const anon = await prisma.$queryRawUnsafe(
      // OFFSET 0 evita que PostgreSQL evalúe el permiso sobre tablas de otros esquemas antes de filtrar.
      "SELECT count(*)::int AS visibles_para_anon FROM (SELECT tablename FROM pg_tables WHERE schemaname = 'public' OFFSET 0) t " +
        "WHERE EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') AND has_table_privilege('anon', format('public.%I', t.tablename), 'SELECT')",
    );
    console.log(JSON.stringify({ ...tablas[0], ...anon[0] }));
  } finally {
    await prisma.$disconnect();
  }
})().catch((e) => {
  console.error('Error:', e.message.replace(/postgres(ql)?:\/\/\S+/g, '[conexión]'));
  process.exit(1);
});
