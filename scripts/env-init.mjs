/**
 * Secure Local Environment Initializer (`pnpm env:init --env=development|staging|production`)
 * - Creates root `.env.<env>` from `.env.<env>.example` (SINGLE authoritative source!).
 * - Auto-generates strong 64-hex random secrets for JWT_ACCESS_SECRET, QR_SIGNING_SECRET, DATA_ENCRYPTION_KEY.
 * - NEVER overwrites an existing `.env.<env>` file (preserves existing credentials safely!).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const argEnv = process.argv.find((a) => a.startsWith('--env='))?.split('=')[1] ?? 'development';
const allowed = new Set(['development', 'staging', 'production']);
if (!allowed.has(argEnv)) {
  console.error(`Invalid --env=${argEnv}. Use development | staging | production.`);
  process.exit(1);
}

const root = process.cwd();
const templatePath = path.join(root, `.env.${argEnv}.example`);
const targetPath = path.join(root, `.env.${argEnv}`);

if (fs.existsSync(targetPath)) {
  console.log(`SKIP: ${targetPath} already exists — existing credentials preserved (never overwritten).`);
  process.exit(0);
}

if (!fs.existsSync(templatePath)) {
  console.error(`Missing template: ${templatePath}`);
  process.exit(1);
}

let content = fs.readFileSync(templatePath, 'utf8');
const genHex = () => crypto.randomBytes(32).toString('hex');
content = content
  .replace(/^JWT_ACCESS_SECRET=.*$/m, `JWT_ACCESS_SECRET=${genHex()}`)
  .replace(/^QR_SIGNING_SECRET=.*$/m, `QR_SIGNING_SECRET=${genHex()}`)
  .replace(/^DATA_ENCRYPTION_KEY=.*$/m, `DATA_ENCRYPTION_KEY=${genHex()}`);

fs.writeFileSync(targetPath, content, { mode: 0o600 });
console.log(`CREATED: ${targetPath} (mode 0600, fresh random signing secrets generated).`);
console.log(`NEXT: Review & fill external API credentials, then run: node scripts/env-validate.mjs --env=${argEnv}`);
