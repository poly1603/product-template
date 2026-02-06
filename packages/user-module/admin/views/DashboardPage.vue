<template>
  <div class="dashboard">
    <!-- Header -->
    <div class="page-header">
      <div class="header-content">
        <h1>欢迎回来</h1>
        <p>查看系统运行状态和快捷操作</p>
      </div>
      <button class="btn-icon" :disabled="loading" @click="refresh">
        <RefreshCwIcon :class="{ spinning: loading }" />
      </button>
    </div>

    <!-- Stats Grid -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-icon">
          <UsersIcon />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">总用户数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon success">
          <UserCheckIcon />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.active }}</div>
          <div class="stat-label">活跃用户</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon warning">
          <ShieldIcon />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.admins }}</div>
          <div class="stat-label">管理员</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon" :class="health?.ok ? 'success' : 'danger'">
          <ActivityIcon />
        </div>
        <div class="stat-info">
          <div class="stat-value">{{ health?.ok ? '正常' : '异常' }}</div>
          <div class="stat-label">系统状态</div>
        </div>
      </div>
    </div>

    <!-- Content Grid -->
    <div class="content-grid">
      <!-- Quick Actions -->
      <div class="card">
        <div class="card-header">
          <ZapIcon class="card-icon" />
          <h3>快捷操作</h3>
        </div>
        <div class="quick-actions">
          <button class="action-btn" @click="$router.push('/users')">
            <UsersIcon />
            <span>用户管理</span>
            <ChevronRightIcon class="chevron" />
          </button>
          <button class="action-btn" @click="$router.push('/settings/portal')">
            <GlobeIcon />
            <span>门户配置</span>
            <ChevronRightIcon class="chevron" />
          </button>
          <button class="action-btn" @click="$router.push('/settings/app')">
            <SmartphoneIcon />
            <span>应用配置</span>
            <ChevronRightIcon class="chevron" />
          </button>
          <button class="action-btn" @click="$router.push('/settings/site')">
            <SettingsIcon />
            <span>站点设置</span>
            <ChevronRightIcon class="chevron" />
          </button>
        </div>
      </div>

      <!-- System Status -->
      <div class="card">
        <div class="card-header">
          <ServerIcon class="card-icon" />
          <h3>服务状态</h3>
        </div>
        <div class="status-list">
          <div class="status-item">
            <div class="status-info">
              <DatabaseIcon />
              <span>MySQL 数据库</span>
            </div>
            <div :class="['status-badge', health?.mysql ? 'online' : 'offline']">
              {{ health?.mysql ? '连接正常' : '未连接' }}
            </div>
          </div>
          <div class="status-item">
            <div class="status-info">
              <HardDriveIcon />
              <span>Redis 缓存</span>
            </div>
            <div :class="['status-badge', health?.redis ? 'online' : 'offline']">
              {{ health?.redis ? '连接正常' : '未连接' }}
            </div>
          </div>
          <div class="status-item">
            <div class="status-info">
              <CpuIcon />
              <span>API 服务</span>
            </div>
            <div :class="['status-badge', health?.ok ? 'online' : 'offline']">
              {{ health?.ok ? '运行中' : '已停止' }}
            </div>
          </div>
        </div>
      </div>

      <!-- Current User -->
      <div class="card">
        <div class="card-header">
          <UserIcon class="card-icon" />
          <h3>当前登录</h3>
        </div>
        <div v-if="error" class="error-msg">
          <AlertCircleIcon />
          <span>{{ error }}</span>
        </div>
        <div v-else class="user-info">
          <div class="user-avatar">
            {{ me?.email?.[0]?.toUpperCase() || 'A' }}
          </div>
          <div class="user-details">
            <div class="user-email">{{ me?.email || '-' }}</div>
            <div class="user-id">ID: {{ me?.userId || '-' }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { 
  RefreshCw, Users, UserCheck, Shield, Activity, Zap, Globe, 
  Smartphone, Settings, ChevronRight, Server, Database, HardDrive,
  Cpu, User, AlertCircle 
} from 'lucide-vue-next';
import { apiGet } from '@product/admin-common';

const RefreshCwIcon = RefreshCw;
const UsersIcon = Users;
const UserCheckIcon = UserCheck;
const ShieldIcon = Shield;
const ActivityIcon = Activity;
const ZapIcon = Zap;
const GlobeIcon = Globe;
const SmartphoneIcon = Smartphone;
const SettingsIcon = Settings;
const ChevronRightIcon = ChevronRight;
const ServerIcon = Server;
const DatabaseIcon = Database;
const HardDriveIcon = HardDrive;
const CpuIcon = Cpu;
const UserIcon = User;
const AlertCircleIcon = AlertCircle;

type MeResp = {
  userId: string;
  email: string;
};

type StatsResp = {
  total: number;
  active: number;
  admins: number;
};

type HealthResp = {
  ok: boolean;
  mysql: boolean;
  redis: boolean;
};

const loading = ref(false);
const error = ref('');
const me = ref<MeResp | null>(null);
const stats = reactive({ total: 0, active: 0, admins: 0 });
const health = ref<HealthResp | null>(null);

async function refresh() {
  loading.value = true;
  error.value = '';
  try {
    const [meRes, statsRes, healthRes] = await Promise.all([
      apiGet<MeResp>('/auth/me'),
      apiGet<StatsResp>('/users/stats').catch(() => ({ total: 0, active: 0, admins: 0 })),
      apiGet<HealthResp>('/health').catch(() => ({ ok: false, mysql: false, redis: false }))
    ]);
    me.value = meRes;
    stats.total = statsRes.total;
    stats.active = statsRes.active;
    stats.admins = statsRes.admins;
    health.value = healthRes;
  } catch (e: any) {
    error.value = e?.message ?? 'request_failed';
  } finally {
    loading.value = false;
  }
}

onMounted(refresh);
</script>

<style scoped>
.dashboard {
  max-width: 1200px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.header-content h1 {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.header-content p {
  color: var(--text-secondary);
  margin: 0;
  font-size: 14px;
}

.btn-icon {
  width: 40px;
  height: 40px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-container);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  transition: all 0.15s;
}

.btn-icon:hover {
  background: var(--bg-page);
  color: var(--text-primary);
  border-color: var(--admin-primary-color);
}

.btn-icon:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-icon svg {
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

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stat-card {
  background: var(--bg-container);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.2s;
}

.stat-card:hover {
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: var(--bg-page);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
}

.stat-icon svg {
  width: 24px;
  height: 24px;
}

.stat-icon.success {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.stat-icon.warning {
  background: rgba(245, 158, 11, 0.1);
  color: #f59e0b;
}

.stat-icon.danger {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.content-grid {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 16px;
}

.card {
  background: var(--bg-container);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.card-header h3 {
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.card-icon {
  width: 20px;
  height: 20px;
  color: var(--admin-primary-color);
}

.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.action-btn {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--bg-container);
  color: var(--text-primary);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.15s;
  width: 100%;
  text-align: left;
}

.action-btn svg {
  width: 18px;
  height: 18px;
  color: var(--text-secondary);
}

.action-btn span {
  flex: 1;
}

.action-btn .chevron {
  width: 16px;
  height: 16px;
  opacity: 0;
  transform: translateX(-4px);
  transition: all 0.15s;
}

.action-btn:hover {
  background: #f9fafb;
  border-color: #d4d4d8;
}

.action-btn:hover .chevron {
  opacity: 1;
  transform: translateX(0);
}

.status-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.status-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  background: #f9fafb;
  border-radius: 8px;
}

.status-info {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #18181b;
  font-size: 14px;
}

.status-info svg {
  width: 18px;
  height: 18px;
  color: #71717a;
}

.status-badge {
  padding: 4px 10px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.status-badge.online {
  background: #dcfce7;
  color: #16a34a;
}

.status-badge.offline {
  background: #fee2e2;
  color: #dc2626;
}

.error-msg {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  background: #fef2f2;
  border-radius: 8px;
  color: #dc2626;
  font-size: 14px;
}

.error-msg svg {
  width: 18px;
  height: 18px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;
}

.user-avatar {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 18px;
  font-weight: 600;
}

.user-details {
  flex: 1;
}

.user-email {
  font-size: 14px;
  font-weight: 500;
  color: #18181b;
}

.user-id {
  font-size: 12px;
  color: #71717a;
  margin-top: 2px;
}

@media (max-width: 1024px) {
  .content-grid {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  
  .content-grid {
    grid-template-columns: 1fr;
  }
}
</style>
