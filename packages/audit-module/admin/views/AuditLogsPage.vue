<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <!-- Stats -->
    <div class="stats-row">
      <t-card class="stat-card">
        <div class="stat-value">{{ stats.total }}</div>
        <div class="stat-label">全部日志</div>
      </t-card>
      <t-card class="stat-card">
        <div class="stat-value stat-today">{{ stats.today }}</div>
        <div class="stat-label">今日操作</div>
      </t-card>
    </div>

    <!-- Toolbar -->
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索目标/操作..."
          clearable
          style="width: 200px"
          @enter="loadLogs"
          @clear="loadLogs"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <t-select
          v-model="filterAction"
          placeholder="操作类型"
          clearable
          style="width: 140px"
          @change="loadLogs"
        >
          <t-option value="CREATE" label="创建" />
          <t-option value="UPDATE" label="更新" />
          <t-option value="DELETE" label="删除" />
          <t-option value="LOGIN" label="登录" />
          <t-option value="LOGOUT" label="登出" />
          <t-option value="CONFIG_CHANGE" label="配置变更" />
          <t-option value="STATUS_CHANGE" label="状态变更" />
          <t-option value="PASSWORD_CHANGE" label="密码修改" />
        </t-select>
        <t-select
          v-model="filterTarget"
          placeholder="目标类型"
          clearable
          style="width: 140px"
          @change="loadLogs"
        >
          <t-option value="user" label="用户" />
          <t-option value="organization" label="组织" />
          <t-option value="user_group" label="用户组" />
          <t-option value="site_config" label="站点配置" />
          <t-option value="portal_config" label="门户配置" />
          <t-option value="app_config" label="应用配置" />
          <t-option value="system_config" label="系统配置" />
        </t-select>
        <t-date-range-picker
          v-model="dateRange"
          enable-time-picker
          clearable
          style="width: 340px"
          placeholder="日期范围"
          @change="loadLogs"
        />
        <div class="spacer"></div>
      </div>
    </t-card>

    <!-- Table -->
    <t-card>
      <t-table
        :data="logs"
        :columns="columns"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        stripe
        hover
        @page-change="onPageChange"
      >
        <template #createdAt="{ row }">
          <span class="time-text">{{ formatTime(row.createdAt) }}</span>
        </template>
        <template #user="{ row }">
          <span v-if="row.user" class="user-text">{{ row.user.name || row.user.email }}</span>
          <span v-else class="user-text muted">系统</span>
        </template>
        <template #action="{ row }">
          <t-tag :theme="actionTheme(row.action)" variant="light" size="small">
            {{ actionLabel(row.action) }}
          </t-tag>
        </template>
        <template #target="{ row }">
          <span class="target-text">{{ targetLabel(row.target) }}</span>
        </template>
        <template #targetId="{ row }">
          <t-tag v-if="row.targetId" variant="outline" size="small" class="id-tag">
            {{ row.targetId.substring(0, 10) }}...
          </t-tag>
          <span v-else class="muted">-</span>
        </template>
        <template #ip="{ row }">
          <span class="ip-text">{{ row.ip || '-' }}</span>
        </template>
        <template #details="{ row }">
          <t-button
            v-if="row.details"
            variant="text"
            size="small"
            theme="primary"
            @click="showDetails(row)"
          >
            查看
          </t-button>
          <span v-else class="muted">-</span>
        </template>
      </t-table>
    </t-card>

    <!-- Details Dialog -->
    <t-dialog
      v-model:visible="detailVisible"
      header="操作详情"
      width="600px"
      :footer="false"
    >
      <pre class="detail-json">{{ detailContent }}</pre>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search } from 'lucide-vue-next';
import { apiGet } from '@product/admin-common';

const SearchIcon = Search;

interface AuditLog {
  id: string;
  userId: string | null;
  user: { id: string; email: string; name: string } | null;
  action: string;
  target: string;
  targetId: string | null;
  details: any;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

const loading = ref(false);
const logs = ref<AuditLog[]>([]);
const search = ref('');
const filterAction = ref('');
const filterTarget = ref('');
const dateRange = ref<string[]>([]);
const stats = reactive({ total: 0, today: 0 });

const detailVisible = ref(false);
const detailContent = ref('');

const pagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showPageSize: false,
});

const columns = [
  { colKey: 'createdAt', title: '时间', width: 160 },
  { colKey: 'user', title: '操作人', width: 140 },
  { colKey: 'action', title: '操作', width: 100 },
  { colKey: 'target', title: '目标', width: 100 },
  { colKey: 'targetId', title: '目标ID', width: 130 },
  { colKey: 'ip', title: 'IP', width: 130 },
  { colKey: 'details', title: '详情', width: 80 },
];

function actionLabel(action: string) {
  const map: Record<string, string> = {
    CREATE: '创建', UPDATE: '更新', DELETE: '删除',
    LOGIN: '登录', LOGOUT: '登出', EXPORT: '导出', IMPORT: '导入',
    VIEW: '查看', BATCH_DELETE: '批量删除', STATUS_CHANGE: '状态变更',
    PASSWORD_CHANGE: '密码修改', CONFIG_CHANGE: '配置变更',
  };
  return map[action] || action;
}

function actionTheme(action: string) {
  const map: Record<string, string> = {
    CREATE: 'success', UPDATE: 'primary', DELETE: 'danger',
    LOGIN: 'warning', LOGOUT: 'default', CONFIG_CHANGE: 'warning',
    STATUS_CHANGE: 'primary', PASSWORD_CHANGE: 'warning',
    BATCH_DELETE: 'danger',
  };
  return map[action] || 'default';
}

function targetLabel(target: string) {
  const map: Record<string, string> = {
    user: '用户', organization: '组织', user_group: '用户组',
    site_config: '站点配置', portal_config: '门户配置',
    app_config: '应用配置', app_release: '应用版本',
    doc_page: '文档', nav_menu: '导航菜单', system_config: '系统配置',
  };
  return map[target] || target;
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function showDetails(row: AuditLog) {
  detailContent.value = JSON.stringify(row.details, null, 2);
  detailVisible.value = true;
}

async function loadLogs() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(pagination.current));
    params.set('pageSize', String(pagination.pageSize));
    if (search.value) params.set('search', search.value);
    if (filterAction.value) params.set('action', filterAction.value);
    if (filterTarget.value) params.set('target', filterTarget.value);
    if (dateRange.value && dateRange.value.length === 2) {
      params.set('startDate', dateRange.value[0]);
      params.set('endDate', dateRange.value[1]);
    }

    const res = await apiGet<any>(`/admin/audit-logs?${params.toString()}`);
    logs.value = res.items;
    pagination.total = res.total;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  try {
    const res = await apiGet<any>('/admin/audit-logs/stats');
    stats.total = res.total;
    stats.today = res.today;
  } catch {
    // silent
  }
}

function onPageChange(pageInfo: any) {
  pagination.current = pageInfo.current;
  pagination.pageSize = pageInfo.pageSize;
  loadLogs();
}

onMounted(() => {
  loadLogs();
  loadStats();
});
</script>

<style scoped>
.stats-row {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 16px;
  max-width: 400px;
}

.stat-card {
  text-align: center;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #18181b;
  line-height: 1.2;
}

.stat-today { color: #2563eb; }

.stat-label {
  font-size: 13px;
  color: #71717a;
  margin-top: 4px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.spacer {
  flex: 1;
}

.icon {
  width: 16px;
  height: 16px;
}

.time-text {
  color: #71717a;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.user-text {
  font-weight: 500;
}

.muted {
  color: #a1a1aa;
}

.target-text {
  font-size: 13px;
}

.ip-text {
  color: #71717a;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.id-tag {
  font-family: monospace;
  font-size: 12px;
}

.detail-json {
  background: #f4f4f5;
  border-radius: 8px;
  padding: 16px;
  font-size: 13px;
  line-height: 1.6;
  overflow: auto;
  max-height: 400px;
  white-space: pre-wrap;
  word-break: break-all;
}

:deep(.t-card) {
  border-radius: 12px;
  border: 1px solid #e4e4e7;
  box-shadow: none;
}

:deep(.t-table) {
  border-radius: 8px;
}

:deep(.t-table th) {
  background: #f9fafb;
  font-weight: 500;
}

:deep(.t-tag) {
  border-radius: 6px;
}

:deep(.t-dialog) {
  border-radius: 12px;
}

:deep(.t-button--variant-text) {
  font-weight: 500;
}
</style>
