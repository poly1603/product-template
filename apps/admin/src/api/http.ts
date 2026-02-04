import { getApiBaseUrl } from '../runtime-config';
import { getAccessToken } from './auth';

export type HttpError = {
  status: number;
  message: string;
};

export async function apiRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  const base = getApiBaseUrl();
  const token = getAccessToken();

  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!res.ok) {
    const msg = await res.text();
    const err: HttpError = { status: res.status, message: msg || `http_${res.status}` };
    throw err;
  }

  return (await res.json()) as T;
}

export async function apiGet<T>(path: string): Promise<T> {
  return await apiRequest<T>('GET', path);
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  return await apiRequest<T>('POST', path, body);
}

export async function apiPut<T>(path: string, body: unknown): Promise<T> {
  return await apiRequest<T>('PUT', path, body);
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  return await apiRequest<T>('PATCH', path, body);
}

export async function apiDelete<T>(path: string): Promise<T> {
  return await apiRequest<T>('DELETE', path);
}
