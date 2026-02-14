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
        <div class="stat-label">今日记录</div>
      </t-card>
      <t-card class="stat-card">
        <div class="stat-value stat-error">{{ stats.errors }}</div>
        <div class="stat-label">今日错误</div>
      </t-card>
    </div>

    <!-- Toolbar -->
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索 URL / 消息 / RequestId..."
          clearable
          style="width: 240px"
          @enter="loadLogs"
          @clear="loadLogs"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <t-select
          v-model="filterLevel"
          placeholder="日志级别"
          clearable
          style="width: 120px"
          @change="loadLogs"
        >
          <t-option value="ERROR" label="ERROR" />
          <t-option value="WARN" label="WARN" />
          <t-option value="INFO" label="INFO" />
          <t-option value="DEBUG" label="DEBUG" />
        </t-select>
        <t-select
          v-model="filterCategory"
          placeholder="分类"
          clearable
          style="width: 120px"
          @change="loadLogs"
        >
          <t-option value="HTTP" label="HTTP 请求" />
          <t-option value="Exception" label="异常" />
        </t-select>
        <t-select
          v-model="filterMethod"
          placeholder="方法"
          clearable
          style="width: 100px"
          @change="loadLogs"
        >
          <t-option value="GET" label="GET" />
          <t-option value="POST" label="POST" />
          <t-option value="PUT" label="PUT" />
          <t-option value="PATCH" label="PATCH" />
          <t-option value="DELETE" label="DELETE" />
        </t-select>
        <t-date-range-picker
          v-model="dateRange"
          enable-time-picker
          clearable
          style="width: 340px"
          placeholder="时间范围"
          @change="loadLogs"
        />
        <div class="spacer"></div>
        <t-popconfirm content="确定清理30天前的旧日志？" @confirm="doCleanup">
          <t-button variant="outline" theme="danger" size="small">清理旧日志</t-button>
        </t-popconfirm>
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
        <template #level="{ row }">
          <t-tag :theme="levelTheme(row.level)" variant="light" size="small">
            {{ row.level }}
          </t-tag>
        </template>
        <template #category="{ row }">
          <t-tag variant="outline" size="small">{{ row.category }}</t-tag>
        </template>
        <template #request="{ row }">
          <span v-if="row.method" class="method-text">
            <span :class="['method-badge', `method-${row.method.toLowerCase()}`]">{{ row.method }}</span>
            <span class="url-text">{{ row.url }}</span>
          </span>
          <span v-else class="muted">-</span>
        </template>
        <template #statusCode="{ row }">
          <t-tag
            v-if="row.statusCode"
            :theme="statusTheme(row.statusCode)"
            variant="light"
            size="small"
          >
            {{ row.statusCode }}
          </t-tag>
          <span v-else class="muted">-</span>
        </template>
        <template #duration="{ row }">
          <span v-if="row.duration != null" :class="['duration-text', { slow: row.duration >= 3000 }]">
            {{ row.duration }}ms
          </span>
          <span v-else class="muted">-</span>
        </template>
        <template #detail="{ row }">
          <t-button
            v-if="row.stack || row.requestId"
            variant="text"
            size="small"
            theme="primary"
            @click="showDetail(row)"
          >
            详情
          </t-button>
          <span v-else class="muted">-</span>
        </template>
      </t-table>
    </t-card>

    <!-- Detail Dialog -->
    <t-dialog
      v-model:visible="detailVisible"
      header="日志详情"
      width="700px"
      :footer="false"
    >
      <div v-if="detailRow" class="detail-content">
        <div class="detail-section">
          <div class="detail-row">
            <span class="detail-label">时间</span>
            <span>{{ detailRow.createdAt }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">级别</span>
            <t-tag :theme="levelTheme(detailRow.level)" variant="light" size="small">{{ detailRow.level }}</t-tag>
          </div>
          <div class="detail-row">
            <span class="detail-label">分类</span>
            <span>{{ detailRow.category }}</span>
          </div>
          <div class="detail-row">
            <span class="detail-label">消息</span>
            <span>{{ detailRow.message }}</span>
          </div>
          <div v-if="detailRow.method" class="detail-row">
            <span class="detail-label">请求</span>
            <span>{{ detailRow.method }} {{ detailRow.url }}</span>
          </div>
          <div v-if="detailRow.statusCode" class="detail-row">
            <span class="detail-label">状态码</span>
            <span>{{ detailRow.statusCode }}</span>
          </div>
          <div v-if="detailRow.duration != null" class="detail-row">
            <span class="detail-label">耗时</span>
            <span>{{ detailRow.duration }}ms</span>
          </div>
          <div v-if="detailRow.ip" class="detail-row">
            <span class="detail-label">IP</span>
            <span>{{ detailRow.ip }}</span>
          </div>
          <div v-if="detailRow.userId" class="detail-row">
            <span class="detail-label">用户ID</span>
            <span class="mono">{{ detailRow.userId }}</span>
          </div>
          <div v-if="detailRow.requestId" class="detail-row">
            <span class="detail-label">RequestId</span>
            <span class="mono">{{ detailRow.requestId }}</span>
          </div>
          <div v-if="detailRow.errorCode" class="detail-row">
            <span class="detail-label">错误码</span>
            <span>{{ detailRow.errorCode }}</span>
          </div>
        </div>
        <div v-if="detailRow.stack" class="stack-section">
          <div class="stack-title">错误堆栈</div>
          <pre class="stack-content">{{ detailRow.stack }}</pre>
        </div>
        <div v-if="detailRow.userAgent" class="detail-section">
          <div class="detail-row">
            <span class="detail-label">User-Agent</span>
            <span class="ua-text">{{ detailRow.userAgent }}</span>
          </div>
        </div>
      </div>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search } from 'lucide-vue-next';
import { apiGet, apiPost } from '@product/admin-common';

const SearchIcon = Search;

interface SystemLog {
  id: string;
  level: string;
  category: string;
  message: string;
  method: string | null;
  url: string | null;
  statusCode: number | null;
  duration: number | null;
  ip: string | null;
  userId: string | null;
  requestId: string | null;
  userAgent: string | null;
  stack: string | null;
  errorCode: number | null;
  createdAt: string;
}

const loading = ref(false);
const logs = ref<SystemLog[]>([]);
const search = ref('');
const filterLevel = ref('');
const filterCategory = ref('');
const filterMethod = ref('');
const dateRange = ref<string[]>([]);
const stats = reactive({ total: 0, today: 0, errors: 0 });

const detailVisible = ref(false);
const detailRow = ref<SystemLog | null>(null);

const pagination = reactive({
  current: 1,
  pageSize: 20,
  total: 0,
  showPageSize: false,
});

const columns = [
  { colKey: 'createdAt', title: '时间', width: 140 },
  { colKey: 'level', title: '级别', width: 80 },
  { colKey: 'category', title: '分类', width: 90 },
  { colKey: 'request', title: '请求', width: 280 },
  { colKey: 'statusCode', title: '状态', width: 70 },
  { colKey: 'duration', title: '耗时', width: 80 },
  { colKey: 'detail', title: '详情', width: 70 },
];

function levelTheme(level: string) {
  const map: Record<string, string> = {
    ERROR: 'danger', WARN: 'warning', INFO: 'primary', DEBUG: 'default',
  };
  return map[level] || 'default';
}

function statusTheme(code: number) {
  if (code >= 500) return 'danger';
  if (code >= 400) return 'warning';
  if (code >= 300) return 'default';
  return 'success';
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleString('zh-CN', {
    month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

function showDetail(row: SystemLog) {
  detailRow.value = row;
  detailVisible.value = true;
}

async function loadLogs() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(pagination.current));
    params.set('pageSize', String(pagination.pageSize));
    if (search.value) params.set('search', search.value);
    if (filterLevel.value) params.set('level', filterLevel.value);
    if (filterCategory.value) params.set('category', filterCategory.value);
    if (filterMethod.value) params.set('method', filterMethod.value);
    if (dateRange.value && dateRange.value.length === 2) {
      params.set('startDate', dateRange.value[0]);
      params.set('endDate', dateRange.value[1]);
    }

    const res = await apiGet<any>(`/admin/system-logs?${params.toString()}`);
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
    const res = await apiGet<any>('/admin/system-logs/stats');
    stats.total = res.total;
    stats.today = res.today;
    stats.errors = res.errors;
  } catch {
    // silent
  }
}

async function doCleanup() {
  try {
    const res = await apiPost<any>('/admin/system-logs/cleanup', { days: 30 });
    MessagePlugin.success(`已清理 ${res.deleted} 条旧日志`);
    loadLogs();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '清理失败');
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
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  max-width: 600px;
}

.stat-card { text-align: center; }

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #18181b;
  line-height: 1.2;
}

.stat-today { color: #2563eb; }
.stat-error { color: #dc2626; }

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

.spacer { flex: 1; }
.icon { width: 16px; height: 16px; }

.time-text {
  color: #71717a;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
}

.method-text {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.method-badge {
  font-size: 11px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 3px;
  font-family: monospace;
}

.method-get { color: #16a34a; background: #f0fdf4; }
.method-post { color: #2563eb; background: #eff6ff; }
.method-put, .method-patch { color: #d97706; background: #fffbeb; }
.method-delete { color: #dc2626; background: #fef2f2; }

.url-text {
  color: #52525b;
  font-family: monospace;
  font-size: 12px;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: inline-block;
  vertical-align: middle;
}

.duration-text {
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: #52525b;
}

.duration-text.slow {
  color: #dc2626;
  font-weight: 600;
}

.muted { color: #a1a1aa; }
.mono { font-family: monospace; font-size: 12px; }

/* Detail dialog */
.detail-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.detail-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  font-size: 13px;
  line-height: 1.5;
}

.detail-label {
  color: #71717a;
  min-width: 72px;
  flex-shrink: 0;
  text-align: right;
}

.ua-text {
  word-break: break-all;
  font-size: 12px;
  color: #71717a;
}

.stack-section {
  border-top: 1px solid #e4e4e7;
  padding-top: 12px;
}

.stack-title {
  font-size: 13px;
  font-weight: 600;
  color: #dc2626;
  margin-bottom: 8px;
}

.stack-content {
  background: #18181b;
  color: #fafafa;
  border-radius: 8px;
  padding: 16px;
  font-size: 12px;
  line-height: 1.6;
  overflow: auto;
  max-height: 300px;
  white-space: pre-wrap;
  word-break: break-all;
}

:deep(.t-card) {
  border-radius: 12px;
  border: 1px solid #e4e4e7;
  box-shadow: none;
}

:deep(.t-table) { border-radius: 8px; }
:deep(.t-table th) { background: #f9fafb; font-weight: 500; }
:deep(.t-tag) { border-radius: 6px; }
:deep(.t-dialog) { border-radius: 12px; }
</style>
