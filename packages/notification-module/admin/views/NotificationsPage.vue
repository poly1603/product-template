<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <!-- Stats Cards -->
    <div class="stats-row">
      <t-card class="stat-card">
        <div class="stat-value">{{ stats.total }}</div>
        <div class="stat-label">全部通知</div>
      </t-card>
      <t-card class="stat-card">
        <div class="stat-value stat-published">{{ stats.published }}</div>
        <div class="stat-label">已发布</div>
      </t-card>
      <t-card class="stat-card">
        <div class="stat-value stat-draft">{{ stats.draft }}</div>
        <div class="stat-label">草稿</div>
      </t-card>
      <t-card class="stat-card">
        <div class="stat-value stat-online">{{ stats.onlineUsers }}</div>
        <div class="stat-label">在线用户</div>
      </t-card>
    </div>

    <!-- Toolbar -->
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索通知标题..."
          clearable
          style="width: 240px"
          @enter="loadNotifications"
          @clear="loadNotifications"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <t-select
          v-model="filterType"
          placeholder="类型"
          clearable
          style="width: 140px"
          @change="loadNotifications"
        >
          <t-option value="SYSTEM" label="系统通知" />
          <t-option value="PERSONAL" label="个人通知" />
          <t-option value="ANNOUNCEMENT" label="公告" />
        </t-select>
        <t-select
          v-model="filterPublished"
          placeholder="状态"
          clearable
          style="width: 120px"
          @change="loadNotifications"
        >
          <t-option value="true" label="已发布" />
          <t-option value="false" label="草稿" />
        </t-select>
        <div class="spacer"></div>
        <t-button theme="primary" @click="$router.push('/notifications/create')">
          <template #icon><PlusIcon class="icon" /></template>
          创建通知
        </t-button>
      </div>
    </t-card>

    <!-- Table -->
    <t-card>
      <t-table
        :data="notifications"
        :columns="columns"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        stripe
        hover
        @page-change="onPageChange"
      >
        <template #title="{ row }">
          <div class="notification-title">
            <span v-if="row.priority === 'URGENT'" class="priority-dot urgent"></span>
            <span v-else-if="row.priority === 'HIGH'" class="priority-dot high"></span>
            {{ row.title }}
          </div>
        </template>
        <template #type="{ row }">
          <t-tag :theme="typeTheme(row.type)" variant="light" size="small">
            {{ typeLabel(row.type) }}
          </t-tag>
        </template>
        <template #priority="{ row }">
          <t-tag :theme="priorityTheme(row.priority)" variant="outline" size="small">
            {{ priorityLabel(row.priority) }}
          </t-tag>
        </template>
        <template #scope="{ row }">
          <span class="scope-text">{{ scopeLabel(row.scope) }}</span>
        </template>
        <template #isPublished="{ row }">
          <t-tag v-if="row.isPublished" theme="success" variant="light" size="small">已发布</t-tag>
          <t-tag v-else theme="default" variant="light" size="small">草稿</t-tag>
        </template>
        <template #publishedAt="{ row }">
          <span class="time-text">{{ row.publishedAt ? formatTime(row.publishedAt) : '-' }}</span>
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button
              theme="primary"
              variant="text"
              size="small"
              @click="$router.push(`/notifications/${row.id}`)"
            >
              编辑
            </t-button>
            <t-button
              v-if="!row.isPublished"
              theme="success"
              variant="text"
              size="small"
              @click="publishNotification(row)"
            >
              发布
            </t-button>
            <t-button
              v-else
              theme="warning"
              variant="text"
              size="small"
              @click="unpublishNotification(row)"
            >
              撤回
            </t-button>
            <t-popconfirm content="确定删除该通知？" @confirm="deleteNotification(row.id)">
              <t-button theme="danger" variant="text" size="small">删除</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </t-card>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Plus, Search } from 'lucide-vue-next';
import { apiGet, apiPost, apiDelete } from '@product/admin-common';

const PlusIcon = Plus;
const SearchIcon = Search;

interface Notification {
  id: string;
  title: string;
  type: string;
  priority: string;
  scope: string;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  sender: { id: string; name: string; email: string } | null;
  recipientCount: number;
}

const loading = ref(false);
const notifications = ref<Notification[]>([]);
const search = ref('');
const filterType = ref('');
const filterPublished = ref('');
const stats = reactive({ total: 0, published: 0, draft: 0, onlineUsers: 0 });

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showPageSize: false,
});

const columns = [
  { colKey: 'title', title: '标题', ellipsis: true, width: 220 },
  { colKey: 'type', title: '类型', width: 100 },
  { colKey: 'priority', title: '优先级', width: 90 },
  { colKey: 'scope', title: '范围', width: 90 },
  { colKey: 'isPublished', title: '状态', width: 80 },
  { colKey: 'publishedAt', title: '发布时间', width: 160 },
  { colKey: 'actions', title: '操作', width: 180 },
];

function typeLabel(type: string) {
  const map: Record<string, string> = { SYSTEM: '系统通知', PERSONAL: '个人通知', ANNOUNCEMENT: '公告' };
  return map[type] || type;
}

function typeTheme(type: string) {
  const map: Record<string, string> = { SYSTEM: 'primary', PERSONAL: 'warning', ANNOUNCEMENT: 'danger' };
  return map[type] || 'default';
}

function priorityLabel(priority: string) {
  const map: Record<string, string> = { LOW: '低', NORMAL: '普通', HIGH: '高', URGENT: '紧急' };
  return map[priority] || priority;
}

function priorityTheme(priority: string) {
  const map: Record<string, string> = { LOW: 'default', NORMAL: 'primary', HIGH: 'warning', URGENT: 'danger' };
  return map[priority] || 'default';
}

function scopeLabel(scope: string) {
  const map: Record<string, string> = { ALL: '全体', ROLE: '按角色', USER: '指定用户' };
  return map[scope] || scope;
}

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  return d.toLocaleString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

async function loadNotifications() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(pagination.current));
    params.set('pageSize', String(pagination.pageSize));
    if (search.value) params.set('search', search.value);
    if (filterType.value) params.set('type', filterType.value);
    if (filterPublished.value) params.set('isPublished', filterPublished.value);

    const res = await apiGet<any>(`/admin/notifications?${params.toString()}`);
    notifications.value = res.items;
    pagination.total = res.total;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  try {
    const res = await apiGet<any>('/admin/notifications/stats');
    stats.total = res.total;
    stats.published = res.published;
    stats.draft = res.draft;
    stats.onlineUsers = res.onlineUsers;
  } catch {
    // silent
  }
}

function onPageChange(pageInfo: any) {
  pagination.current = pageInfo.current;
  pagination.pageSize = pageInfo.pageSize;
  loadNotifications();
}

async function publishNotification(row: Notification) {
  try {
    await apiPost(`/admin/notifications/${row.id}/publish`);
    MessagePlugin.success('发布成功');
    loadNotifications();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '发布失败');
  }
}

async function unpublishNotification(row: Notification) {
  try {
    await apiPost(`/admin/notifications/${row.id}/unpublish`);
    MessagePlugin.success('已撤回');
    loadNotifications();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '撤回失败');
  }
}

async function deleteNotification(id: string) {
  try {
    await apiDelete(`/admin/notifications/${id}`);
    MessagePlugin.success('删除成功');
    loadNotifications();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

onMounted(() => {
  loadNotifications();
  loadStats();
});
</script>

<style scoped>
.stats-row {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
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

.stat-published { color: #16a34a; }
.stat-draft { color: #a1a1aa; }
.stat-online { color: #2563eb; }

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

.notification-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}

.priority-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.priority-dot.urgent {
  background: #ef4444;
  box-shadow: 0 0 4px rgba(239, 68, 68, 0.4);
}

.priority-dot.high {
  background: #f59e0b;
}

.scope-text {
  color: #71717a;
  font-size: 13px;
}

.time-text {
  color: #71717a;
  font-size: 13px;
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

:deep(.t-button--variant-text) {
  font-weight: 500;
}
</style>
