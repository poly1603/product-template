/**
 * 主题状态管理
 *
 * 管理主题模式（light/dark/system）、主题色、侧边栏折叠状态。
 * 持久化到 localStorage。
 */

import { ref } from 'vue';

// 主题模式
export type ThemeMode = 'light' | 'dark' | 'system';

// 主题色
export const themeColors = [
  { name: '默认蓝', value: '#0052d9' },
  { name: '科技紫', value: '#7c3aed' },
  { name: '活力橙', value: '#f97316' },
  { name: '清新绿', value: '#10b981' },
  { name: '玫瑰红', value: '#e11d48' },
  { name: '天空蓝', value: '#0ea5e9' },
];

// 持久化存储 Key
const THEME_KEY = 'admin-theme-mode';
const COLOR_KEY = 'admin-theme-color';
const SIDEBAR_KEY = 'admin-sidebar-collapsed';

function getStoredTheme(): ThemeMode {
  const stored = localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') {
    return stored;
  }
  return 'light';
}

function getStoredColor(): string {
  return localStorage.getItem(COLOR_KEY) || themeColors[0].value;
}

function getStoredSidebarCollapsed(): boolean {
  return localStorage.getItem(SIDEBAR_KEY) === 'true';
}

// 响应式状态
export const themeMode = ref<ThemeMode>(getStoredTheme());
export const themeColor = ref(getStoredColor());
export const sidebarCollapsed = ref(getStoredSidebarCollapsed());

/** 计算实际主题（处理 system） */
export function getActualTheme(): 'light' | 'dark' {
  if (themeMode.value === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return themeMode.value;
}

/** 应用主题到 DOM */
export function applyTheme(): void {
  const actualTheme = getActualTheme();
  const root = document.documentElement;

  // 设置暗黑模式
  if (actualTheme === 'dark') {
    root.setAttribute('theme-mode', 'dark');
    document.body.setAttribute('theme-mode', 'dark');
  } else {
    root.removeAttribute('theme-mode');
    document.body.removeAttribute('theme-mode');
  }

  // 设置主题色
  root.style.setProperty('--td-brand-color', themeColor.value);
  root.style.setProperty('--admin-primary-color', themeColor.value);

  // 计算主题色 RGB 变体
  const hexToRgb = (hex: string) => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
      : null;
  };

  const rgb = hexToRgb(themeColor.value);
  if (rgb) {
    root.style.setProperty('--admin-primary-rgb', `${rgb.r}, ${rgb.g}, ${rgb.b}`);
  }
}

/** 切换主题模式 */
export function setThemeMode(mode: ThemeMode): void {
  themeMode.value = mode;
  localStorage.setItem(THEME_KEY, mode);
  applyTheme();
}

/** 切换主题色 */
export function setThemeColor(color: string): void {
  themeColor.value = color;
  localStorage.setItem(COLOR_KEY, color);
  applyTheme();
}

/** 切换侧边栏折叠 */
export function toggleSidebar(): void {
  sidebarCollapsed.value = !sidebarCollapsed.value;
  localStorage.setItem(SIDEBAR_KEY, String(sidebarCollapsed.value));
}

export function setSidebarCollapsed(collapsed: boolean): void {
  sidebarCollapsed.value = collapsed;
  localStorage.setItem(SIDEBAR_KEY, String(collapsed));
}

// 监听系统主题变化
if (typeof window !== 'undefined') {
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (themeMode.value === 'system') {
      applyTheme();
    }
  });
}

/** 初始化主题（在 onMounted 中调用） */
export function initTheme(): void {
  applyTheme();
}
