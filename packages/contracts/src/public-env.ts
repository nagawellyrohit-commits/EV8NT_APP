/**
 * Strict Non-Secret Client Environment Variable Allowlist (Mobile & Web)
 * NEVER expose backend API keys, secrets, passwords, webhook tokens, or DB URLs to client bundles!
 */
export const EV8NT_ALLOWED_PUBLIC_CLIENT_ENV_KEYS = [
  'EXPO_PUBLIC_API_URL',
  'NEXT_PUBLIC_API_URL',
  'EXPO_PUBLIC_WEB_URL',
  'NEXT_PUBLIC_WEB_URL',
  'EXPO_PUBLIC_MEDIA_URL',
  'NEXT_PUBLIC_MEDIA_URL',
  'EXPO_PUBLIC_SUPPORT_EMAIL',
  'EXPO_PUBLIC_SUPPORT_PHONE_E164',
  'EXPO_PUBLIC_PLATFORM_WHATSAPP_E164',
] as const;

export type Ev8ntPublicClientEnvKey = (typeof EV8NT_ALLOWED_PUBLIC_CLIENT_ENV_KEYS)[number];

export function isAllowedPublicClientEnvKey(key: string): boolean {
  return (EV8NT_ALLOWED_PUBLIC_CLIENT_ENV_KEYS as readonly string[]).includes(key);
}
