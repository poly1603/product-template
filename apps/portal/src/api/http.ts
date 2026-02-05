import { getApiBaseUrl } from '../runtime-config';

/**
 * API 响应格式
 */
export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message: string;
  timestamp: number;
}

/**
 * 发送 GET 请求
 */
export async function apiGet<T>(path: string): Promise<T> {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}${path}`, {
    headers: {
      'Accept': 'application/json'
    }
  });

  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    throw new Error(`HTTP ${res.status}`);
  }

  // 检查业务错误
  if (json.code !== 0) {
    throw new Error(json.message || `请求失败`);
  }

  return json.data;
}

/**
 * 发送 POST 请求
 */
export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
  const base = getApiBaseUrl();
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  });

  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    throw new Error(`HTTP ${res.status}`);
  }

  if (json.code !== 0) {
    throw new Error(json.message || `请求失败`);
  }

  return json.data;
}
