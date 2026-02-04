import { getApiBaseUrl } from '../runtime-config';

export async function apiGet<T>(path: string): Promise<T> {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}${path}`, {
    headers: {
      'Accept': 'application/json'
    }
  });

  if (!res.ok) {
    throw new Error(`http_${res.status}`);
  }

  return (await res.json()) as T;
}
