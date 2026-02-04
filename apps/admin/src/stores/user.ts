import { ref } from 'vue';
import { apiGet } from '../api/http';
import { getAccessToken, clearAccessToken } from '../api/auth';

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
  role: string;
  group?: { id: string; name: string; code: string } | null;
  organization?: { id: string; name: string } | null;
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
  } catch (e) {
    currentUser.value = null;
    return null;
  } finally {
    userLoading.value = false;
  }
}

export function logout() {
  clearAccessToken();
  currentUser.value = null;
}

export function getUserInitials(user: CurrentUser | null): string {
  if (!user) return '?';
  if (user.name) return user.name.charAt(0).toUpperCase();
  return user.email.charAt(0).toUpperCase();
}
