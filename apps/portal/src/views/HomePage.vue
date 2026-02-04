<template>
  <div class="home">
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-bg">
        <div class="gradient-sphere sphere-1"></div>
        <div class="gradient-sphere sphere-2"></div>
        <div class="gradient-sphere sphere-3"></div>
        <div class="grid-overlay"></div>
      </div>
      
      <div class="hero-content" :class="{ visible: mounted }">
        <div class="hero-badge">
          <span class="pulse"></span>
          {{ config.badge || '全栈开发模板' }}
        </div>
        
        <h1 class="hero-title">
          <span class="line" v-for="(line, i) in titleLines" :key="i" :style="{ transitionDelay: `${i * 0.1}s` }">
            {{ line }}
          </span>
        </h1>
        
        <p class="hero-desc">{{ config.heroSubtitle }}</p>
        
        <div class="hero-actions">
          <button class="btn-primary" @click="handlePrimaryAction">
            <span>{{ config.heroButtonText || '开始使用' }}</span>
            <ArrowRightIcon />
          </button>
          <button class="btn-secondary" @click="scrollToFeatures">
            <span>了解更多</span>
            <ChevronDownIcon />
          </button>
        </div>

        <div class="hero-stats">
          <div class="stat-item" v-for="(stat, i) in stats" :key="i">
            <div class="stat-value">{{ stat.value }}</div>
            <div class="stat-label">{{ stat.label }}</div>
          </div>
        </div>
      </div>

      <div class="scroll-indicator" :class="{ visible: mounted }">
        <MouseIcon />
        <span>向下滚动</span>
      </div>
    </section>

    <!-- Features Section -->
    <section id="features" class="features">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">核心特性</h2>
          <p class="section-desc">开箱即用的企业级功能，助力快速构建现代化应用</p>
        </div>
        
        <div class="features-grid">
          <div 
            v-for="(feature, i) in features" 
            :key="i" 
            class="feature-card"
            :style="{ transitionDelay: `${i * 0.1}s` }"
          >
            <div class="feature-icon" :style="{ background: getGradient(i) }">
              <component :is="getIcon(feature.icon)" />
            </div>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Tech Stack Section -->
    <section class="tech-stack">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">技术栈</h2>
          <p class="section-desc">采用业界主流技术，稳定可靠</p>
        </div>
        
        <div class="tech-grid">
          <div v-for="tech in techStack" :key="tech.name" class="tech-item">
            <div class="tech-icon">
              <component :is="tech.icon" />
            </div>
            <div class="tech-name">{{ tech.name }}</div>
            <div class="tech-desc">{{ tech.desc }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="cta">
      <div class="container">
        <div class="cta-content">
          <h2>准备开始了吗？</h2>
          <p>立即部署您的应用，体验现代化开发流程</p>
          <div class="cta-actions">
            <button class="btn-primary btn-large" @click="goToDownload">
              <DownloadIcon />
              <span>下载应用</span>
            </button>
            <button class="btn-outline btn-large" @click="goToDocs">
              <BookOpenIcon />
              <span>查看文档</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Status Section -->
    <section class="status-section">
      <div class="container">
        <div class="status-card">
          <div class="status-header">
            <ServerIcon />
            <h3>系统状态</h3>
            <button class="refresh-btn" @click="refreshHealth" :disabled="healthLoading">
              <RefreshCwIcon :class="{ spinning: healthLoading }" />
            </button>
          </div>
          <div class="status-grid">
            <div class="status-item">
              <span class="status-dot" :class="health?.ok ? 'online' : 'offline'"></span>
              <span class="status-name">API 服务</span>
              <span class="status-value">{{ health?.ok ? '正常运行' : '离线' }}</span>
            </div>
            <div class="status-item">
              <span class="status-dot" :class="health?.mysql ? 'online' : 'offline'"></span>
              <span class="status-name">数据库</span>
              <span class="status-value">{{ health?.mysql ? '已连接' : '未连接' }}</span>
            </div>
            <div class="status-item">
              <span class="status-dot" :class="health?.redis ? 'online' : 'offline'"></span>
              <span class="status-name">缓存</span>
              <span class="status-value">{{ health?.redis ? '已连接' : '未连接' }}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { 
  ArrowRight, ChevronDown, Mouse, Server, RefreshCw, Download, BookOpen,
  Zap, Shield, Rocket, Database, Settings, Users, Code, Globe, Smartphone,
  Layout, Lock, Cpu
} from 'lucide-vue-next';
import { apiGet } from '../api/http';

const ArrowRightIcon = ArrowRight;
const ChevronDownIcon = ChevronDown;
const MouseIcon = Mouse;
const ServerIcon = Server;
const RefreshCwIcon = RefreshCw;
const DownloadIcon = Download;
const BookOpenIcon = BookOpen;

const iconMap: Record<string, any> = {
  Zap, Shield, Rocket, Database, Settings, Users, Code, Globe, Smartphone, Layout, Lock, Cpu
};

const router = useRouter();
const mounted = ref(false);
const healthLoading = ref(false);
const health = ref<{ ok: boolean; mysql: boolean; redis: boolean } | null>(null);

const config = ref({
  badge: '全栈开发模板',
  heroTitle: '构建现代化\n企业级应用',
  heroSubtitle: '基于 Vue 3 + NestJS 的全栈模板，内置用户管理、配置中心、多环境部署等企业级功能',
  heroButtonText: '进入控制台',
  heroButtonLink: '/admin',
  features: [] as any[]
});

const titleLines = computed(() => (config.value.heroTitle || '').split('\n'));

const features = computed(() => {
  if (config.value.features?.length) return config.value.features;
  return [
    { icon: 'Users', title: '用户管理', desc: '完整的用户系统，支持角色权限、状态管理' },
    { icon: 'Settings', title: '配置中心', desc: '站点配置、门户配置、应用配置集中管理' },
    { icon: 'Database', title: '数据持久化', desc: 'Prisma ORM + MySQL，类型安全的数据访问' },
    { icon: 'Shield', title: '安全认证', desc: 'JWT 认证体系，密码加密，接口鉴权' },
    { icon: 'Rocket', title: '多环境部署', desc: 'Docker 容器化，支持本地/测试/生产环境' },
    { icon: 'Zap', title: '极致体验', desc: 'HMR 热更新，TypeScript 全栈类型安全' }
  ];
});

const stats = [
  { value: '3', label: '核心模块' },
  { value: 'TS', label: '类型安全' },
  { value: '10+', label: '内置功能' },
  { value: 'MIT', label: '开源协议' }
];

const techStack = [
  { name: 'Vue 3', desc: '渐进式框架', icon: Code },
  { name: 'NestJS', desc: '企业级后端', icon: Server },
  { name: 'TypeScript', desc: '类型安全', icon: Layout },
  { name: 'Prisma', desc: 'ORM 框架', icon: Database },
  { name: 'TDesign', desc: 'UI 组件库', icon: Smartphone },
  { name: 'Docker', desc: '容器化部署', icon: Globe }
];

const gradients = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)'
];

function getGradient(index: number) {
  return gradients[index % gradients.length];
}

function getIcon(name: string) {
  return iconMap[name] || Zap;
}

function handlePrimaryAction() {
  if (config.value.heroButtonLink?.startsWith('http')) {
    window.open(config.value.heroButtonLink, '_blank');
  } else {
    window.open('http://localhost:5174', '_blank'); // Admin
  }
}

function scrollToFeatures() {
  document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
}

function goToDownload() {
  router.push('/download');
}

function goToDocs() {
  router.push('/docs');
}

async function refreshHealth() {
  healthLoading.value = true;
  try {
    health.value = await apiGet('/health');
  } catch {
    health.value = { ok: false, mysql: false, redis: false };
  } finally {
    healthLoading.value = false;
  }
}

async function loadConfig() {
  try {
    const res = await apiGet('/public/config/portal');
    if (res) {
      config.value = { ...config.value, ...res };
    }
  } catch {
    // Use defaults
  }
}

onMounted(async () => {
  await loadConfig();
  refreshHealth();
  setTimeout(() => { mounted.value = true; }, 100);
});
</script>

<style scoped>
.home {
  min-height: 100vh;
  background: #09090b;
  color: #fff;
}

/* Hero Section */
.hero {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 120px 24px 80px;
  overflow: hidden;
}

.hero-bg {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.gradient-sphere {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.5;
  animation: float 20s ease-in-out infinite;
}

.sphere-1 {
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, #667eea 0%, transparent 70%);
  top: -200px;
  left: -100px;
}

.sphere-2 {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, #764ba2 0%, transparent 70%);
  bottom: -150px;
  right: -100px;
  animation-delay: -10s;
}

.sphere-3 {
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, #f093fb 0%, transparent 70%);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation-delay: -5s;
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-30px) rotate(5deg); }
}

.grid-overlay {
  position: absolute;
  inset: 0;
  background-image: 
    linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
  background-size: 60px 60px;
}

.hero-content {
  position: relative;
  z-index: 10;
  text-align: center;
  max-width: 900px;
  opacity: 0;
  transform: translateY(40px);
  transition: all 0.8s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-content.visible {
  opacity: 1;
  transform: translateY(0);
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 50px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 32px;
}

.pulse {
  width: 8px;
  height: 8px;
  background: #22c55e;
  border-radius: 50%;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(1.2); }
}

.hero-title {
  font-size: clamp(40px, 8vw, 72px);
  font-weight: 700;
  line-height: 1.1;
  margin: 0 0 24px 0;
  letter-spacing: -0.02em;
}

.hero-title .line {
  display: block;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.6s cubic-bezier(0.16, 1, 0.3, 1);
}

.hero-content.visible .hero-title .line {
  opacity: 1;
  transform: translateY(0);
}

.hero-desc {
  font-size: 18px;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.6);
  margin: 0 0 40px 0;
  max-width: 600px;
  margin-left: auto;
  margin-right: auto;
}

.hero-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 60px;
}

.btn-primary, .btn-secondary, .btn-outline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 28px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  color: #fff;
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 40px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  color: #fff;
}

.btn-secondary:hover {
  background: rgba(255, 255, 255, 0.15);
}

.btn-outline {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: #fff;
}

.btn-outline:hover {
  background: rgba(255, 255, 255, 0.1);
}

.btn-large {
  padding: 16px 32px;
  font-size: 17px;
}

.btn-primary svg, .btn-secondary svg, .btn-outline svg {
  width: 20px;
  height: 20px;
}

.hero-stats {
  display: flex;
  justify-content: center;
  gap: 48px;
  flex-wrap: wrap;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #fff;
}

.stat-label {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
  margin-top: 4px;
}

.scroll-indicator {
  position: absolute;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
  opacity: 0;
  transition: opacity 0.6s;
  animation: bounce 2s ease-in-out infinite;
}

.scroll-indicator.visible {
  opacity: 1;
}

.scroll-indicator svg {
  width: 24px;
  height: 24px;
}

@keyframes bounce {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  50% { transform: translateX(-50%) translateY(10px); }
}

/* Container */
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px;
}

/* Section Header */
.section-header {
  text-align: center;
  margin-bottom: 60px;
}

.section-title {
  font-size: 36px;
  font-weight: 700;
  margin: 0 0 16px 0;
  color: #fff;
}

.section-desc {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

/* Features Section */
.features {
  padding: 120px 0;
  background: linear-gradient(180deg, #09090b 0%, #18181b 100%);
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.feature-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 32px;
  transition: all 0.3s;
}

.feature-card:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.15);
  transform: translateY(-4px);
}

.feature-icon {
  width: 56px;
  height: 56px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 20px;
}

.feature-icon svg {
  width: 28px;
  height: 28px;
  color: #fff;
}

.feature-card h3 {
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 12px 0;
  color: #fff;
}

.feature-card p {
  font-size: 15px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

/* Tech Stack Section */
.tech-stack {
  padding: 120px 0;
  background: #18181b;
}

.tech-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 24px;
}

.tech-item {
  text-align: center;
  padding: 24px 16px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  transition: all 0.2s;
}

.tech-item:hover {
  background: rgba(255, 255, 255, 0.06);
  transform: translateY(-2px);
}

.tech-icon {
  width: 48px;
  height: 48px;
  margin: 0 auto 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 12px;
}

.tech-icon svg {
  width: 24px;
  height: 24px;
  color: #fff;
}

.tech-name {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 4px;
}

.tech-desc {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

/* CTA Section */
.cta {
  padding: 120px 0;
  background: linear-gradient(180deg, #18181b 0%, #09090b 100%);
}

.cta-content {
  text-align: center;
}

.cta-content h2 {
  font-size: 40px;
  font-weight: 700;
  margin: 0 0 16px 0;
}

.cta-content p {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0 0 40px 0;
}

.cta-actions {
  display: flex;
  gap: 16px;
  justify-content: center;
  flex-wrap: wrap;
}

/* Status Section */
.status-section {
  padding: 80px 0;
  background: #09090b;
}

.status-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 32px;
  max-width: 600px;
  margin: 0 auto;
}

.status-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
}

.status-header svg {
  width: 24px;
  height: 24px;
  color: rgba(255, 255, 255, 0.6);
}

.status-header h3 {
  flex: 1;
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

.refresh-btn {
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  color: rgba(255, 255, 255, 0.6);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.refresh-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.refresh-btn svg {
  width: 18px;
  height: 18px;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.status-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 10px;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.status-dot.online {
  background: #22c55e;
  box-shadow: 0 0 10px rgba(34, 197, 94, 0.5);
}

.status-dot.offline {
  background: #ef4444;
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
}

.status-name {
  flex: 1;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
}

.status-value {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

/* Responsive */
@media (max-width: 1024px) {
  .features-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .tech-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 768px) {
  .hero {
    padding: 100px 20px 60px;
  }
  
  .hero-stats {
    gap: 32px;
  }
  
  .features-grid {
    grid-template-columns: 1fr;
  }
  
  .tech-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .section-title {
    font-size: 28px;
  }
  
  .cta-content h2 {
    font-size: 28px;
  }
}
</style>
