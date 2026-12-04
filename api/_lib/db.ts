// Postgres access for the API. Files under api/_lib are not deployed as
// routes by Vercel (underscore prefix).
import pg, { type PoolClient } from 'pg';
import { attachDatabasePool } from '@vercel/functions';

// DATE columns come back as 'YYYY-MM-DD' strings (not JS Dates shifted by the
// server's timezone); bigint counts come back as numbers.
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(20, (v) => Number(v));

let pool: pg.Pool | undefined;

// Pooled connection string, one pool per function instance, released by
// Vercel Fluid compute between invocations (Neon's recommended setup on Vercel).
export function getPool(): pg.Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) throw new Error('DATABASE_URL is not set');
    pool = new pg.Pool({ connectionString, max: 5 });
    attachDatabasePool(pool);
  }
  return pool;
}

export type Db = Pick<PoolClient, 'query'>;

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params: unknown[] = []
): Promise<T[]> {
  const { rows } = await getPool().query<T>(text, params);
  return rows;
}

// Runs fn in one transaction; rolls back if it throws.
export async function tx<T>(fn: (db: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (err) {
    await client.query('rollback').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}
