<template>
  <div class="app">
    <header class="app-header">
      <div class="brand" @click="goHome">
        <div class="brand-mark"></div>
        <span class="brand-name">{{ config.siteName || 'Product' }}</span>
      </div>
      <nav class="nav">
        <template v-for="menu in navMenus" :key="menu.id">
          <router-link 
            v-if="menu.url.startsWith('/') && !menu.url.startsWith('/api/')"
            :to="menu.url" 
            class="nav-link"
          >
            {{ menu.label }}
          </router-link>
          <a 
            v-else 
            :href="menu.url" 
            :target="menu.target || '_self'" 
            class="nav-link"
          >
            {{ menu.label }}
          </a>
        </template>
        <button class="nav-btn" @click="openAdmin">管理后台</button>
      </nav>
      <!-- Mobile menu button -->
      <button class="mobile-menu-btn" @click="mobileMenuOpen = !mobileMenuOpen">
        <span></span>
        <span></span>
        <span></span>
      </button>
    </header>
    
    <!-- Mobile menu -->
    <div class="mobile-menu" :class="{ open: mobileMenuOpen }">
      <template v-for="menu in navMenus" :key="menu.id">
        <router-link 
          v-if="menu.url.startsWith('/') && !menu.url.startsWith('/api/')"
          :to="menu.url" 
          class="mobile-menu-link"
          @click="mobileMenuOpen = false"
        >
          {{ menu.label }}
        </router-link>
        <a 
          v-else 
          :href="menu.url" 
          :target="menu.target || '_self'" 
          class="mobile-menu-link"
          @click="mobileMenuOpen = false"
        >
          {{ menu.label }}
        </a>
      </template>
      <button class="mobile-menu-link" @click="openAdmin">管理后台</button>
    </div>
    
    <main>
      <router-view />
    </main>
    <footer class="app-footer">
      <div class="footer-content">
        <div class="footer-brand">
          <div class="brand-mark small"></div>
          <span>{{ config.siteName || 'Product' }}</span>
        </div>
        <p class="copyright">{{ config.copyright || '© 2024 All rights reserved.' }}</p>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { apiGet } from './api/http';

interface NavMenu {
  id: number;
  label: string;
  url: string;
  target?: string;
}

interface PortalConfig {
  siteName?: string;
  copyright?: string;
  menus?: NavMenu[];
}

const router = useRouter();
const config = ref<PortalConfig>({});
const navMenus = ref<NavMenu[]>([]);
const mobileMenuOpen = ref(false);

onMounted(async () => {
  try {
    const res = await apiGet<PortalConfig>('/public/cms/portal');
    config.value = res || {};
    navMenus.value = res?.menus || getDefaultMenus();
  } catch {
    navMenus.value = getDefaultMenus();
  }
});

function getDefaultMenus(): NavMenu[] {
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  return [
    { id: 1, label: '首页', url: '/' },
    { id: 2, label: '下载', url: '/download' },
    { id: 3, label: '文档', url: '/docs' },
    { id: 4, label: 'API文档', url: `${apiBase}/docs`, target: '_blank' }
  ];
}

function goHome() {
  router.push('/');
}

function openAdmin() {
  const adminUrl = import.meta.env.VITE_ADMIN_URL || 'http://localhost:5174';
  window.open(adminUrl, '_blank');
}
</script>

<style scoped>
.app {
  min-height: 100vh;
}

.app-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 40px;
  height: 72px;
  background: rgba(10, 10, 10, 0.8);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}

.brand-mark {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.brand-mark.small {
  width: 24px;
  height: 24px;
  border-radius: 6px;
}

.brand-name {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.nav {
  display: flex;
  align-items: center;
  gap: 32px;
}

.nav-link {
  color: rgba(255, 255, 255, 0.7);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: color 0.2s;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: #fff;
}

.nav-btn {
  padding: 10px 20px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.nav-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  border-color: rgba(255, 255, 255, 0.3);
}

.mobile-menu-btn {
  display: none;
  flex-direction: column;
  gap: 5px;
  padding: 8px;
  background: transparent;
  border: none;
  cursor: pointer;
}

.mobile-menu-btn span {
  display: block;
  width: 20px;
  height: 2px;
  background: #fff;
  transition: all 0.3s;
}

.mobile-menu {
  display: none;
  position: fixed;
  top: 72px;
  left: 0;
  right: 0;
  background: rgba(10, 10, 10, 0.95);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  padding: 20px;
  z-index: 999;
  flex-direction: column;
  gap: 16px;
  transform: translateY(-100%);
  opacity: 0;
  transition: all 0.3s;
}

.mobile-menu.open {
  transform: translateY(0);
  opacity: 1;
}

.mobile-menu-link {
  display: block;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  font-size: 16px;
  font-weight: 500;
  padding: 12px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  background: transparent;
  border: none;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  text-align: left;
  width: 100%;
  cursor: pointer;
}

main {
  min-height: 100vh;
}

.app-footer {
  padding: 60px 24px 40px;
  background: #050505;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
}

.footer-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
}

.copyright {
  color: rgba(255, 255, 255, 0.4);
  font-size: 13px;
}

@media (max-width: 768px) {
  .app-header {
    padding: 0 20px;
  }
  
  .nav {
    display: none;
  }
  
  .mobile-menu-btn {
    display: flex;
  }
  
  .mobile-menu {
    display: flex;
  }
}
</style>
