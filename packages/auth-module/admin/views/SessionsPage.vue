<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <!-- 统计卡片 -->
    <t-row :gutter="16">
      <t-col :span="6">
        <t-card>
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
              <MonitorIcon class="icon" />
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.activeSessions }}</div>
              <div class="stat-label">活跃会话</div>
            </div>
          </div>
        </t-card>
      </t-col>
      <t-col :span="6">
        <t-card>
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%)">
              <UsersIcon class="icon" />
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ stats.activeUsers }}</div>
              <div class="stat-label">在线用户</div>
            </div>
          </div>
        </t-card>
      </t-col>
    </t-row>

    <!-- 会话列表 -->
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索用户邮箱或姓名"
          clearable
          style="width: 240px"
          @enter="loadSessions"
          @clear="loadSessions"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <div class="spacer"></div>
        <t-button theme="default" @click="loadSessions">
          <template #icon><RefreshIcon class="icon" /></template>
          刷新
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="sessions"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
        :pagination="pagination"
        @page-change="onPageChange"
      >
        <template #user="{ row }">
          <div class="user-cell">
            <t-avatar size="small">{{ row.user?.name?.[0] || row.user?.email?.[0] || '?' }}</t-avatar>
            <div class="user-info">
              <div class="user-name">{{ row.user?.name || '-' }}</div>
              <div class="user-email">{{ row.user?.email }}</div>
            </div>
          </div>
        </template>
        <template #device="{ row }">
          <div class="device-cell">
            <component :is="getDeviceIcon(row.device)" class="device-icon" />
            <div class="device-info">
              <div class="device-name">{{ row.browser || '-' }}</div>
              <div class="device-os">{{ row.os || '-' }}</div>
            </div>
          </div>
        </template>
        <template #ip="{ row }">
          <div>
            <div>{{ row.ip || '-' }}</div>
            <div class="text-secondary">{{ row.location || '-' }}</div>
          </div>
        </template>
        <template #lastActiveAt="{ row }">
          <t-space size="small">
            <t-tag v-if="row.isCurrent" theme="primary" variant="light">当前会话</t-tag>
            <t-tag v-if="isRecentActive(row.lastActiveAt)" theme="success" variant="light">在线</t-tag>
            <span v-else>{{ formatDate(row.lastActiveAt) }}</span>
          </t-space>
        </template>
        <template #createdAt="{ row }">
          {{ formatDate(row.createdAt) }}
        </template>
        <template #actions="{ row }">
          <t-popconfirm v-if="!row.isCurrent" content="确定强制踢出此会话？" @confirm="revokeSession(row.id)">
            <t-button theme="danger" variant="text" size="small">踢出</t-button>
          </t-popconfirm>
          <t-button v-else theme="default" variant="text" size="small" disabled>当前</t-button>
        </template>
      </t-table>
    </t-card>
  </t-space>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search, RefreshCw, Monitor, Users, Smartphone, Tablet, Laptop } from 'lucide-vue-next';
import { apiGet, apiDelete } from '@product/admin-common';

const SearchIcon = Search;
const RefreshIcon = RefreshCw;
const MonitorIcon = Monitor;
const UsersIcon = Users;

interface Session {
  id: string;
  userId: string;
  token: string;
  device: string;
  deviceName: string | null;
  os: string | null;
  browser: string | null;
  ip: string | null;
  location: string | null;
  isCurrent: boolean;
  isActive: boolean;
  lastActiveAt: string;
  createdAt: string;
  expiresAt: string;
  user?: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
  };
}

interface SessionListResponse {
  items: Session[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

interface Stats {
  activeSessions: number;
  activeUsers: number;
}

const loading = ref(false);
const sessions = ref<Session[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const search = ref('');
const stats = ref<Stats>({ activeSessions: 0, activeUsers: 0 });

const columns = [
  { colKey: 'user', title: '用户', width: 220 },
  { colKey: 'device', title: '设备', width: 180 },
  { colKey: 'ip', title: 'IP / 位置', width: 150 },
  { colKey: 'lastActiveAt', title: '最后活跃', width: 150 },
  { colKey: 'createdAt', title: '登录时间', width: 160 },
  { colKey: 'actions', title: '操作', width: 100 }
];

const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showJumper: true,
  showPageSize: true,
  pageSizeOptions: [10, 20, 50]
}));

function getDeviceIcon(device: string) {
  if (device === 'Mobile') return Smartphone;
  if (device === 'Tablet') return Tablet;
  return Laptop;
}

function isRecentActive(dateStr: string) {
  if (!dateStr) return false;
  const diff = Date.now() - new Date(dateStr).getTime();
  return diff < 5 * 60 * 1000;
}

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadSessions() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(page.value));
    params.set('pageSize', String(pageSize.value));
    if (search.value) params.set('search', search.value);

    const res = await apiGet<SessionListResponse>(`/auth/sessions/all?${params.toString()}`);
    sessions.value = res.items;
    total.value = res.total;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  try {
    const res = await apiGet<Stats>('/auth/sessions/stats');
    stats.value = res;
  } catch {}
}

function onPageChange(pageInfo: { current: number; pageSize: number }) {
  page.value = pageInfo.current;
  pageSize.value = pageInfo.pageSize;
  loadSessions();
}

async function revokeSession(sessionId: string) {
  try {
    await apiDelete(`/auth/sessions/admin/${sessionId}`);
    MessagePlugin.success('已踢出该会话');
    loadSessions();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '操作失败');
  }
}

onMounted(() => {
  loadSessions();
  loadStats();
});
</script>

<style scoped>
.stat-card { display: flex; align-items: center; gap: 16px; }
.stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: white; }
.stat-icon .icon { width: 24px; height: 24px; }
.stat-info { flex: 1; }
.stat-value { font-size: 24px; font-weight: 600; color: #1a1a1a; }
.stat-label { font-size: 13px; color: #71717a; margin-top: 2px; }

.toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.spacer { flex: 1; }
.icon { width: 16px; height: 16px; }

.user-cell { display: flex; align-items: center; gap: 10px; }
.user-info { min-width: 0; }
.user-name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-email { font-size: 12px; color: #71717a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.device-cell { display: flex; align-items: center; gap: 10px; }
.device-icon { width: 20px; height: 20px; color: #71717a; }
.device-info { min-width: 0; }
.device-name { font-weight: 500; }
.device-os { font-size: 12px; color: #71717a; }

.text-secondary { font-size: 12px; color: #71717a; }

:deep(.t-card) { border-radius: 12px; border: 1px solid #e4e4e7; box-shadow: none; }
:deep(.t-table) { border-radius: 8px; }
:deep(.t-table th) { background: #f9fafb; font-weight: 500; }
:deep(.t-avatar) { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
:deep(.t-tag) { border-radius: 6px; }
:deep(.t-button--variant-text) { font-weight: 500; }
</style>
