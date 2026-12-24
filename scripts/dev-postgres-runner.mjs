/**
 * Self-Contained Local PostgreSQL 16.16 Preview Database Server (`127.0.0.1:54320`)
 * Allows the product owner to run the full EV8NT live stack on Windows with ZERO manual Postgres install.
 */
import EmbeddedPostgres from 'embedded-postgres';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const PG_PORT = Number(process.env.EV8NT_DEV_PG_PORT ?? 54320);
const DB_NAME = 'ev8nt_dev_preview';
const DB_USER = 'postgres';
const DB_PASS = 'ev8nt_dev';
const DATA_DIR = join(homedir(), '.ev8nt-dev-pg16-data');
const DB_URL = `postgresql://${DB_USER}:${DB_PASS}@127.0.0.1:${PG_PORT}/${DB_NAME}?schema=public`;

async function main() {
  mkdirSync(DATA_DIR, { recursive: true });
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: DB_USER,
    password: DB_PASS,
    port: PG_PORT,
    persistent: true,
  });

  try {
    await pg.initialise();
  } catch (err) {
    const msg = String(err);
    if (!msg.includes('already exists') && !msg.includes('not empty')) {
      console.log('[EV8NT PG16] Reusing existing initialized cluster in', DATA_DIR);
    }
  }

  await pg.start();
  try {
    await pg.createDatabase(DB_NAME);
  } catch {
    // Database already exists on restart — safe to reuse
  }

  console.log(`[EV8NT PG16] Running live PostgreSQL 16.16 on 127.0.0.1:${PG_PORT}/${DB_NAME}`);
  console.log('[EV8NT PG16] Pushing Prisma schema...');
  execSync('pnpm.cmd --filter @ev8nt/api exec prisma db push --skip-generate', {
    env: { ...process.env, DATABASE_URL: DB_URL },
    stdio: 'inherit',
  });

  console.log('[EV8NT PG16] Seeding DEVELOPMENT PREVIEW DATA...');
  execSync('pnpm.cmd --filter @ev8nt/api seed:dev', {
    env: { ...process.env, DATABASE_URL: DB_URL },
    stdio: 'inherit',
  });

  console.log('[EV8NT PG16] Ready and listening. Keep this process running while previewing EV8NT.');
  process.on('SIGINT', async () => {
    await pg.stop();
    process.exit(0);
  });
  process.on('SIGTERM', async () => {
    await pg.stop();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error('[EV8NT PG16] Fatal error:', err);
  process.exit(1);
});
