/**
 * Centralised Environment Validator (`pnpm env:validate --env=development|staging|production`)
 * - Checks all 91 documented variables against `.env.example` & target `.env.<env>`.
 * - Flags missing mandatory vars, weak secrets, dev-bypass conflicts in prod, and ANY secret
 *   accidentally placed in client-exposed `EXPO_PUBLIC_*` / `NEXT_PUBLIC_*` variables.
 * - NEVER prints secret values!
 */
import fs from 'node:fs';
import path from 'node:path';

const argEnv = process.argv.find((a) => a.startsWith('--env='))?.split('=')[1];
const root = process.cwd();

function parseEnvFile(filePath) {
  const map = {};
  if (!fs.existsSync(filePath)) return null;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    map[key] = val;
  }
  return map;
}

const masterKeys = Object.keys(parseEnvFile(path.join(root, '.env.example')) ?? {});
const CLIENT_ALLOWLIST = new Set([
  'EXPO_PUBLIC_API_URL',
  'NEXT_PUBLIC_API_URL',
  'EXPO_PUBLIC_WEB_URL',
  'NEXT_PUBLIC_WEB_URL',
  'EXPO_PUBLIC_MEDIA_URL',
  'NEXT_PUBLIC_MEDIA_URL',
  'EXPO_PUBLIC_SUPPORT_EMAIL',
  'EXPO_PUBLIC_SUPPORT_PHONE_E164',
  'EXPO_PUBLIC_PLATFORM_WHATSAPP_E164',
]);

const FORBIDDEN_CLIENT_PATTERN = /(SECRET|PASSWORD|PASS|TOKEN|PRIVATE|AUTH_KEY|ACCESS_KEY|WEBHOOK|DATABASE_URL|REDIS_URL|API_KEY)/i;

const envName = argEnv ?? 'example';
const targetFile = envName === 'example' ? path.join(root, '.env.example') : path.join(root, `.env.${envName}`);
const env = parseEnvFile(targetFile);

if (!env) {
  console.error(`MISSING FILE: ${targetFile}. Run: node scripts/env-init.mjs --env=${envName}`);
  process.exit(1);
}

const errors = [];
const warnings = [];

// 1. Check all 91 keys accounted for in master template & target template
const missingKeys = masterKeys.filter((k) => !(k in env));
if (missingKeys.length > 0) {
  warnings.push(`Missing ${missingKeys.length} optional/template keys compared to .env.example: ${missingKeys.slice(0, 8).join(', ')}${missingKeys.length > 8 ? '...' : ''}`);
}

// 2. Enforce strict non-secret client allowlist
for (const k of Object.keys(env)) {
  if ((k.startsWith('EXPO_PUBLIC_') || k.startsWith('NEXT_PUBLIC_')) && (!CLIENT_ALLOWLIST.has(k) || FORBIDDEN_CLIENT_PATTERN.test(k))) {
    errors.push(`CLIENT_BUNDLE_SECURITY_VIOLATION: ${k} is NOT in the approved non-secret allowlist!`);
  }
}

// 3. Check production invariants
const isProd = env.NODE_ENV === 'production' || envName === 'production';
if (isProd) {
  if (env.EV8NT_DEV_TESTING_MODE === 'true') errors.push('PROD_FORBIDS_EV8NT_DEV_TESTING_MODE=true');
  if (env.EV8NT_DEV_PREVIEW_SEED === 'true') errors.push('PROD_FORBIDS_EV8NT_DEV_PREVIEW_SEED=true');
  if (!env.DATABASE_URL || env.DATABASE_URL.includes('USER:PASSWORD')) errors.push('PROD_INVALID_OR_PLACEHOLDER:DATABASE_URL');
  for (const sk of ['JWT_ACCESS_SECRET', 'QR_SIGNING_SECRET', 'DATA_ENCRYPTION_KEY']) {
    const v = env[sk] ?? '';
    if (v.length < 32 || /dev_|REPLACE|MANDATORY|CHANGE_ME/i.test(v)) {
      errors.push(`PROD_WEAK_OR_PLACEHOLDER:${sk} (len=${v.length})`);
    }
  }
  if (!env.EV8NT_MASTER_ADMIN_MOBILES) errors.push('PROD_MISSING:EV8NT_MASTER_ADMIN_MOBILES');
}

// 4. Conditional enabled integration credential checks
const checks = [
  ['EV8NT_ENABLE_LIVE_RAZORPAY', 'RAZORPAY', ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET']],
  ['EV8NT_ENABLE_LIVE_MSG91', 'MSG91', ['MSG91_AUTH_KEY', 'MSG91_DLT_ENTITY_ID', 'MSG91_SENDER_ID', 'MSG91_OTP_TEMPLATE_ID']],
  ['EV8NT_ENABLE_LIVE_META', 'META_WHATSAPP', ['META_APP_ID', 'META_APP_SECRET', 'META_WEBHOOK_VERIFY_TOKEN']],
  ['EV8NT_ENABLE_LIVE_R2', 'CLOUDFLARE_R2', ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET']],
  ['EV8NT_ENABLE_LIVE_SMTP', 'HOSTINGER_SMTP', ['HOSTINGER_SMTP_HOST', 'HOSTINGER_SMTP_USER', 'HOSTINGER_SMTP_PASS']],
  ['EV8NT_ENABLE_LIVE_GEMINI', 'GOOGLE_GEMINI', ['GEMINI_API_KEY']],
  ['EV8NT_ENABLE_LIVE_PUSH', 'EXPO_PUSH', ['EXPO_ACCESS_TOKEN']],
];
for (const [flag, label, reqKeys] of checks) {
  if (env[flag] === 'true') {
    for (const rk of reqKeys) {
      if (!env[rk] || env[rk].trim() === '') errors.push(`ENABLED_${label}_MISSING:${rk}`);
    }
  }
}

console.log(`=== EV8NT Environment Validation (${path.basename(targetFile)}) ===`);
console.log(`Master keys in .env.example: ${masterKeys.length} | Keys present: ${Object.keys(env).length}`);
console.log(`Errors: ${errors.length} | Warnings: ${warnings.length}`);
for (const w of warnings) console.log(`  WARN: ${w}`);
for (const e of errors) console.error(`  ERROR: ${e}`);
if (errors.length > 0) process.exit(1);
console.log('VALIDATION PASSED (zero secrets printed).');
