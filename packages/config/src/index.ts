export interface PublicAppConfig {
  apiBaseUrl: string;
  messengerUrl: string | null;
  messengerHomeserver: string | null;
}

function cleanUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname.endsWith('.test')
      ? url.toString().replace(/\/$/, '')
      : null;
  } catch {
    return null;
  }
}

export function publicConfigFromEnv(env: Record<string, string | undefined>): PublicAppConfig {
  return {
    apiBaseUrl: env.VITE_API_BASE_URL?.trim().replace(/\/$/, '') ?? '',
    messengerUrl: cleanUrl(env.VITE_MESSENGER_URL),
    messengerHomeserver: cleanUrl(env.VITE_MESSENGER_HOMESERVER_URL),
  };
}
