/**
 * HTTP 请求工具
 *
 * 封装 fetch，统一处理 token 注入、业务错误码、自动跳转登录。
 */

import { getApiBaseUrl } from '../config';
import { getAccessToken, clearAuth } from '../auth';

/**
 * API 响应格式
 */
export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message: string;
  timestamp: number;
  errors?: any[];
}

/**
 * HTTP 错误
 */
export interface HttpError {
  code: number;
  status: number;
  message: string;
  errors?: any[];
}

type RequestOptions = {
  params?: Record<string, unknown>;
};

/**
 * 错误码常量
 */
export const ErrorCodes = {
  SUCCESS: 0,
  UNAUTHORIZED: 2000,
  TOKEN_EXPIRED: 2002,
  TOKEN_INVALID: 2003,
  FORBIDDEN: 2004,
  SESSION_REVOKED: 2011,
} as const;

/**
 * 发送 API 请求
 */
export async function apiRequest<T>(method: string, path: string, body?: unknown): Promise<T> {
  const base = getApiBaseUrl();
  const token = getAccessToken();

  const options: RequestOptions | undefined =
    typeof body === 'object' && body !== null && (body as any).params && method === 'GET'
      ? (body as any)
      : undefined;

  const bodyData = options ? undefined : body;

  const url = (() => {
    if (!options?.params) return `${base}${path}`;
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(options.params)) {
      if (v === undefined || v === null || v === '') continue;
      if (Array.isArray(v)) {
        for (const item of v) {
          if (item === undefined || item === null || item === '') continue;
          sp.append(k, String(item));
        }
      } else {
        sp.append(k, String(v));
      }
    }
    const qs = sp.toString();
    return qs ? `${base}${path}${path.includes('?') ? '&' : '?'}${qs}` : `${base}${path}`;
  })();

  const res = await fetch(url, {
    method,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: bodyData ? JSON.stringify(bodyData) : undefined,
  });

  // 解析响应
  let json: ApiResponse<T>;
  try {
    json = await res.json();
  } catch {
    const err: HttpError = {
      code: 9000,
      status: res.status,
      message: `HTTP ${res.status}`,
    };
    throw err;
  }

  // 检查是否需要重新登录
  if (
    json.code === ErrorCodes.UNAUTHORIZED ||
    json.code === ErrorCodes.TOKEN_EXPIRED ||
    json.code === ErrorCodes.TOKEN_INVALID ||
    json.code === ErrorCodes.SESSION_REVOKED
  ) {
    clearAuth();
    // 仅被管理员踢出时设置标记
    if (json.code === ErrorCodes.SESSION_REVOKED) {
      sessionStorage.setItem('session_kicked', '1');
    }
    window.location.href = '/login';
    const err: HttpError = { code: json.code, status: 401, message: json.message };
    throw err;
  }

  // 检查业务错误
  if (json.code !== ErrorCodes.SUCCESS) {
    const err: HttpError = {
      code: json.code,
      status: res.status,
      message: json.message,
      errors: json.errors,
    };
    throw err;
  }

  return json.data;
}

export async function apiGet<T>(path: string, options?: RequestOptions): Promise<T> {
  return await apiRequest<T>('GET', path, options);
}

export async function apiPost<T>(path: string, body?: unknown): Promise<T> {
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

/**
 * 获取错误消息
 */
export function getErrorMessage(error: unknown): string {
  if (error && typeof error === 'object') {
    if ('message' in error) return String((error as any).message);
  }
  return '操作失败，请稍后重试';
}
