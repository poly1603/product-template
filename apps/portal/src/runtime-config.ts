export type RuntimeConfig = {
  apiBaseUrl?: string;
};

let runtimeConfig: RuntimeConfig = {};

export async function loadRuntimeConfig() {
  try {
    const res = await fetch('/runtime-config.json', { cache: 'no-store' });
    if (!res.ok) return;
    runtimeConfig = (await res.json()) as RuntimeConfig;
  } catch {
    runtimeConfig = {};
  }
}

export function getApiBaseUrl() {
  return runtimeConfig.apiBaseUrl ?? '/api';
}
