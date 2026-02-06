/**
 * 运行时配置
 *
 * 从 /runtime-config.json 加载可在部署时修改的配置项（如 API 地址）。
 */

export type RuntimeConfig = {
  apiBaseUrl?: string;
};

let runtimeConfig: RuntimeConfig = {};

/** 加载运行时配置（在 main.ts 中最早调用） */
export async function loadRuntimeConfig(): Promise<void> {
  try {
    const res = await fetch('/runtime-config.json', { cache: 'no-store' });
    if (!res.ok) return;
    runtimeConfig = (await res.json()) as RuntimeConfig;
  } catch {
    runtimeConfig = {};
  }
}

/** 获取 API 基础路径，默认 '/api' */
export function getApiBaseUrl(): string {
  return runtimeConfig.apiBaseUrl ?? '/api';
}
