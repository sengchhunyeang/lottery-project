// Fills an empty database with the demo shop and the four demo staff accounts.
//   npm run db:seed            only if the database has no menu yet
//   npm run db:seed -- --reset replace menu/orders/... with the demo data
// Staff password: SEED_STAFF_PASSWORD from the env file, or a new random one
// that is written to .env.local (never committed) and not printed.
import { randomBytes } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { getPool, tx } from '../api/_lib/db.js';
import { resetBusinessData, seedStaff } from '../api/_lib/seed.js';

const reset = process.argv.includes('--reset');
let password = process.env.SEED_STAFF_PASSWORD ?? '';
if (!password) {
  password = randomBytes(9).toString('base64url');
  appendFileSync('.env.local', `\n# Password for the demo staff accounts (npm run db:seed)\nSEED_STAFF_PASSWORD=${password}\n`);
  console.log('Generated a staff password and saved it to .env.local as SEED_STAFF_PASSWORD');
}

const result = await tx(async (db) => {
  const { rows: [{ n }] } = await db.query('select count(*)::int as n from categories');
  let business = 'kept (already has data)';
  if (n === 0 || reset) {
    await resetBusinessData(db);
    business = reset ? 'reset to demo data' : 'filled with demo data';
  }
  const staffAdded = await seedStaff(db, password);
  const { rows: [counts] } = await db.query(`select
    (select count(*) from categories)::int as categories, (select count(*) from products)::int as products,
    (select count(*) from orders)::int as orders, (select count(*) from order_items)::int as order_items,
    (select count(*) from customers)::int as customers, (select count(*) from expenses)::int as expenses,
    (select count(*) from stock_movements)::int as stock_movements, (select count(*) from staff)::int as staff,
    (select count(*) from inquiries)::int as inquiries, (select count(*) from settings)::int as settings`);
  return { business, staffAdded, counts };
});

console.log(`Business data: ${result.business}. Staff accounts added: ${result.staffAdded}.`);
console.log('Rows:', result.counts);
await getPool().end();
