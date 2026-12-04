// Applies db/migrations/*.sql in name order, each once, each in its own
// transaction. Uses the direct (unpooled) connection, as Neon recommends for
// schema changes.
// Run: npm run db:migrate
import { readdir, readFile } from 'node:fs/promises';
import pg from 'pg';

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL_UNPOOLED is not set. Run `neon env pull` first.');
  process.exit(1);
}

const dir = new URL('../db/migrations/', import.meta.url);
const files = (await readdir(dir)).filter((f) => f.endsWith('.sql')).sort();

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query(`create table if not exists schema_migrations (
    name text primary key, applied_at timestamptz not null default now())`);
  const done = new Set((await client.query('select name from schema_migrations')).rows.map((r) => r.name));
  let applied = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await readFile(new URL(file, dir), 'utf8');
    await client.query('begin');
    try {
      await client.query(sql);
      await client.query('insert into schema_migrations (name) values ($1)', [file]);
      await client.query('commit');
      console.log(`applied ${file}`);
      applied += 1;
    } catch (err) {
      await client.query('rollback');
      console.error(`FAILED ${file}: ${err.message}`);
      process.exitCode = 1;
      break;
    }
  }
  const { rows } = await client.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by table_name"
  );
  console.log(`${applied} new migration(s). Tables: ${rows.map((r) => r.table_name).join(', ')}`);
} finally {
  await client.end();
}
