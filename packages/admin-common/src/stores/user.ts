/**
 * 用户状态管理
 *
 * 管理当前登录用户信息、权限检查。
 */

import { ref } from 'vue';
import { apiGet } from '../http';
import { getAccessToken, clearAuth } from '../auth';

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: string;
  group?: { id: string; name: string; code: string } | null;
  organization?: { id: string; name: string } | null;
  permissions?: string[];
}

/**
 * 检查用户是否有指定权限
 */
export function hasPermission(permission: string): boolean {
  const user = currentUser.value;
  if (!user) return false;

  // 管理员拥有所有权限
  if (user.role === 'ADMIN') return true;
  if (user.group?.code === 'SUPER_ADMIN' || user.group?.code === 'ADMIN') return true;

  // 检查权限列表
  const permissions = user.permissions || [];
  return permissions.includes('*') || permissions.includes(permission);
}

/**
 * 检查用户是否为管理员
 */
export function isAdmin(): boolean {
  const user = currentUser.value;
  if (!user) return false;
  return user.role === 'ADMIN' || user.group?.code === 'SUPER_ADMIN' || user.group?.code === 'ADMIN';
}

export const currentUser = ref<CurrentUser | null>(null);
export const userLoading = ref(false);

export async function fetchCurrentUser(): Promise<CurrentUser | null> {
  if (!getAccessToken()) {
    currentUser.value = null;
    return null;
  }

  userLoading.value = true;
  try {
    const user = await apiGet<CurrentUser>('/auth/profile');
    currentUser.value = user;
    return user;
  } catch {
    currentUser.value = null;
    return null;
  } finally {
    userLoading.value = false;
  }
}

export function logout(): void {
  clearAuth();
  currentUser.value = null;
}

export function getUserInitials(user: CurrentUser | null): string {
  if (!user) return '?';
  if (user.name) return user.name.charAt(0).toUpperCase();
  return user.email.charAt(0).toUpperCase();
}
