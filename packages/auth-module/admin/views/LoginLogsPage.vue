<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <t-input
          v-if="canViewAll"
          v-model="search"
          placeholder="搜索邮箱"
          clearable
          style="width: 200px"
          @enter="loadLogs"
          @clear="loadLogs"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <t-select v-model="statusFilter" placeholder="状态" clearable style="width: 120px" @change="loadLogs">
          <t-option value="SUCCESS" label="成功" />
          <t-option value="FAILED" label="失败" />
          <t-option value="LOCKED" label="已锁定" />
          <t-option value="CAPTCHA_FAIL" label="验证码错误" />
        </t-select>
        <t-date-range-picker
          v-model="dateRange"
          placeholder="选择日期范围"
          style="width: 260px"
          @change="loadLogs"
        />
        <div class="spacer"></div>
        <t-button theme="default" @click="loadLogs">
          <template #icon><RefreshIcon class="icon" /></template>
          刷新
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="logs"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
        :pagination="pagination"
        @page-change="onPageChange"
      >
        <template #user="{ row }">
          <div v-if="row.user" class="user-cell">
            <t-avatar size="small">{{ row.user.name?.[0] || row.user.email[0] }}</t-avatar>
            <div class="user-info">
              <div class="user-name">{{ row.user.name || '-' }}</div>
              <div class="user-email">{{ row.user.email }}</div>
            </div>
          </div>
          <div v-else class="user-email">{{ row.email }}</div>
        </template>
        <template #status="{ row }">
          <t-tag :theme="statusTheme(row.status)" variant="light">{{ statusLabel(row.status) }}</t-tag>
        </template>
        <template #device="{ row }">
          <t-popup :content="getDeviceDetail(row)" placement="top">
            <div class="device-cell">
              <component :is="getDeviceIcon(row.device)" class="device-icon" />
              <div class="device-info">
                <div class="device-name">{{ formatBrowser(row) }}</div>
                <div class="device-model">{{ row.deviceModel || row.device || '-' }}</div>
              </div>
            </div>
          </t-popup>
        </template>
        <template #os="{ row }">
          <div class="os-cell">
            <div class="os-name">{{ formatOs(row) }}</div>
          </div>
        </template>
        <template #ip="{ row }">
          <t-popup placement="top">
            <template #content>
              <div class="ip-detail">
                <div v-if="row.realIp"><b>外网IP:</b> {{ row.realIp }}</div>
                <div v-if="row.ip && row.ip !== row.realIp"><b>请求IP:</b> {{ row.ip }}</div>
                <div v-if="row.localIp"><b>内网IP:</b> {{ row.localIp }}</div>
                <div v-if="row.isp"><b>运营商:</b> {{ row.isp }}</div>
                <div v-if="row.country || row.province || row.city">
                  <b>位置:</b> {{ [row.country, row.province, row.city].filter(Boolean).join(' ') }}
                </div>
              </div>
            </template>
            <div class="ip-cell">
              <div>{{ row.realIp || row.ip || '-' }}</div>
              <div class="text-secondary">{{ row.location || '-' }}</div>
            </div>
          </t-popup>
        </template>
        <template #loginAt="{ row }">
          {{ formatDate(row.loginAt) }}
        </template>
        <template #failReason="{ row }">
          <span v-if="row.failReason" class="text-danger">{{ row.failReason }}</span>
          <span v-else>-</span>
        </template>
      </t-table>
    </t-card>
  </t-space>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search, RefreshCw, Smartphone, Tablet, Laptop } from 'lucide-vue-next';
import { apiGet, currentUser, hasPermission } from '@product/admin-common';

const SearchIcon = Search;
const RefreshIcon = RefreshCw;

const canViewAll = computed(() => hasPermission('login-log:view-all'));

interface LoginLog {
  id: string;
  userId: string | null;
  email: string;
  loginType: string;
  status: 'SUCCESS' | 'FAILED' | 'LOCKED' | 'CAPTCHA_FAIL';
  failReason: string | null;
  ip: string | null;
  realIp: string | null;
  forwardedIp: string | null;
  localIp: string | null;
  location: string | null;
  country: string | null;
  province: string | null;
  city: string | null;
  isp: string | null;
  device: string | null;
  deviceModel: string | null;
  os: string | null;
  osVersion: string | null;
  browser: string | null;
  browserVersion: string | null;
  engine: string | null;
  loginAt: string;
  user?: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
  };
}

interface LoginLogListResponse {
  items: LoginLog[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const loading = ref(false);
const logs = ref<LoginLog[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(20);
const search = ref('');
const statusFilter = ref('');
const dateRange = ref<string[]>([]);

const columns = computed(() => {
  const cols = [
    { colKey: 'status', title: '状态', width: 90 },
    { colKey: 'device', title: '设备/浏览器', width: 180 },
    { colKey: 'os', title: '操作系统', width: 130 },
    { colKey: 'ip', title: 'IP / 位置', width: 160 },
    { colKey: 'loginAt', title: '登录时间', width: 170 },
    { colKey: 'failReason', title: '失败原因', ellipsis: true }
  ];
  if (canViewAll.value) {
    cols.unshift({ colKey: 'user', title: '用户', width: 200 });
  }
  return cols;
});

const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showJumper: true,
  showPageSize: true,
  pageSizeOptions: [10, 20, 50, 100]
}));

function statusTheme(status: string) {
  if (status === 'SUCCESS') return 'success';
  if (status === 'FAILED') return 'danger';
  if (status === 'LOCKED') return 'warning';
  return 'default';
}

function statusLabel(status: string) {
  if (status === 'SUCCESS') return '成功';
  if (status === 'FAILED') return '失败';
  if (status === 'LOCKED') return '已锁定';
  if (status === 'CAPTCHA_FAIL') return '验证码错误';
  return status;
}

function getDeviceIcon(device: string) {
  if (device === 'Mobile') return Smartphone;
  if (device === 'Tablet') return Tablet;
  return Laptop;
}

function formatBrowser(row: LoginLog) {
  if (!row.browser) return '-';
  return row.browserVersion ? `${row.browser} ${row.browserVersion.split('.')[0]}` : row.browser;
}

function formatOs(row: LoginLog) {
  if (!row.os) return '-';
  return row.osVersion ? `${row.os} ${row.osVersion}` : row.os;
}

function getDeviceDetail(row: LoginLog) {
  const parts: string[] = [];
  if (row.deviceModel) parts.push(`设备: ${row.deviceModel}`);
  if (row.os) parts.push(`系统: ${formatOs(row)}`);
  if (row.browser) parts.push(`浏览器: ${formatBrowser(row)}`);
  if (row.engine) parts.push(`引擎: ${row.engine}`);
  return parts.join('\n') || '未知设备';
}

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadLogs() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(page.value));
    params.set('pageSize', String(pageSize.value));
    if (statusFilter.value) params.set('status', statusFilter.value);
    if (dateRange.value && dateRange.value.length === 2) {
      params.set('startDate', dateRange.value[0]);
      params.set('endDate', dateRange.value[1]);
    }

    if (canViewAll.value && search.value) {
      params.set('email', search.value);
    }

    const res = await apiGet<LoginLogListResponse>(`/auth/login-logs/all?${params.toString()}`);
    logs.value = res.items;
    total.value = res.total;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

function onPageChange(pageInfo: { current: number; pageSize: number }) {
  page.value = pageInfo.current;
  pageSize.value = pageInfo.pageSize;
  loadLogs();
}

onMounted(() => {
  loadLogs();
});
</script>

<style scoped>
.toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.spacer { flex: 1; }
.icon { width: 16px; height: 16px; }

.user-cell { display: flex; align-items: center; gap: 10px; }
.user-info { min-width: 0; }
.user-name { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-email { font-size: 12px; color: #71717a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.device-cell { display: flex; align-items: center; gap: 10px; }
.device-icon { width: 18px; height: 18px; color: #71717a; }
.device-info { min-width: 0; }
.device-name { font-weight: 500; font-size: 13px; }
.device-model { font-size: 12px; color: #71717a; }

.os-cell { display: flex; flex-direction: column; }
.os-name { font-size: 13px; }

.text-secondary { font-size: 12px; color: #71717a; }
.text-danger { color: #dc2626; font-size: 13px; }

.ip-cell { cursor: pointer; }
.ip-detail { font-size: 12px; line-height: 1.6; }
.ip-detail b { color: var(--td-text-color-primary); margin-right: 4px; }

:deep(.t-card) { border-radius: 12px; border: 1px solid #e4e4e7; box-shadow: none; }
:deep(.t-table) { border-radius: 8px; }
:deep(.t-table th) { background: #f9fafb; font-weight: 500; }
:deep(.t-avatar) { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
:deep(.t-tag) { border-radius: 6px; }
:deep(.t-button--variant-text) { font-weight: 500; }
</style>
