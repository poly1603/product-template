<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <!-- 统计卡片 -->
    <div class="stats-row">
      <div class="stat-card">
        <div class="stat-icon blue"><BriefcaseIcon /></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.total }}</div>
          <div class="stat-label">岗位总数</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon green"><CheckCircleIcon /></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.enabled }}</div>
          <div class="stat-label">启用岗位</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon purple"><UsersIcon /></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.assignedUsers }}</div>
          <div class="stat-label">已分配用户</div>
        </div>
      </div>
    </div>

    <!-- 工具栏 -->
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索岗位名称或编码"
          clearable
          style="width: 260px"
          @enter="loadPositions"
          @clear="loadPositions"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate(null)">
          <template #icon><PlusIcon class="icon" /></template>
          新增岗位
        </t-button>
      </div>
    </t-card>

    <!-- 岗位树表 -->
    <t-card>
      <t-table
        :data="flatPositions"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
      >
        <template #name="{ row }">
          <span :style="{ paddingLeft: (row.level - 1) * 24 + 'px' }" class="name-cell">
            <FolderIcon v-if="row._hasChildren" class="tree-icon" />
            <BriefcaseIcon v-else class="tree-icon" />
            {{ row.name }}
          </span>
        </template>
        <template #code="{ row }">
          <t-tag variant="outline" size="small">{{ row.code }}</t-tag>
        </template>
        <template #userCount="{ row }">
          <t-button
            v-if="row._count?.users > 0"
            variant="text"
            theme="primary"
            size="small"
            @click="openUsers(row)"
          >
            {{ row._count.users }} 人
          </t-button>
          <span v-else class="text-secondary">0 人</span>
        </template>
        <template #status="{ row }">
          <t-tag :theme="row.isEnabled ? 'success' : 'default'" variant="light">
            {{ row.isEnabled ? '启用' : '禁用' }}
          </t-tag>
        </template>
        <template #createdAt="{ row }">
          {{ formatDate(row.createdAt) }}
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button theme="primary" variant="text" size="small" @click="openCreate(row.id)">添加子级</t-button>
            <t-button theme="primary" variant="text" size="small" @click="openEdit(row)">编辑</t-button>
            <t-button theme="danger" variant="text" size="small" @click="confirmDelete(row)">删除</t-button>
          </t-space>
        </template>
      </t-table>
    </t-card>

    <!-- 新增/编辑对话框 -->
    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingPosition ? '编辑岗位' : '新增岗位'"
      :confirm-btn="{ content: '保存', loading: saving }"
      width="520px"
      @confirm="savePosition"
    >
      <t-form :data="form" label-width="80px">
        <t-form-item label="上级岗位">
          <t-tree-select
            v-model="form.parentId"
            :data="treeData"
            :tree-props="{ keys: { value: 'id', label: 'name', children: 'children' } }"
            placeholder="无(顶级岗位)"
            clearable
            filterable
          />
        </t-form-item>
        <t-form-item label="岗位名称" required>
          <t-input v-model="form.name" placeholder="如：总经理、部门主管、工程师" />
        </t-form-item>
        <t-form-item label="岗位编码" required>
          <t-input v-model="form.code" placeholder="如：CEO、DEPT_MANAGER、ENGINEER" :disabled="!!editingPosition" />
        </t-form-item>
        <t-form-item label="描述">
          <t-textarea v-model="form.description" placeholder="岗位职责说明" :maxlength="200" />
        </t-form-item>
        <t-form-item label="职级">
          <t-input-number v-model="form.grade" :min="0" tips="职级越高代表权限越大，用于审批流程判断" />
        </t-form-item>
        <t-form-item label="排序">
          <t-input-number v-model="form.sort" :min="0" />
        </t-form-item>
        <t-form-item label="状态">
          <t-select v-model="form.status">
            <t-option value="ACTIVE" label="启用" />
            <t-option value="INACTIVE" label="禁用" />
          </t-select>
        </t-form-item>
      </t-form>
    </t-dialog>

    <!-- 岗位用户抽屉 -->
    <t-drawer
      v-model:visible="usersDrawerVisible"
      :header="`${currentPosition?.name || ''} — 关联用户`"
      size="480px"
    >
      <div class="drawer-toolbar">
        <t-select
          v-model="assignUserId"
          placeholder="选择用户"
          filterable
          clearable
          style="flex: 1"
        >
          <t-option
            v-for="u in availableUsers"
            :key="u.id"
            :value="u.id"
            :label="u.name ? `${u.name} (${u.email})` : u.email"
          />
        </t-select>
        <t-button theme="primary" :disabled="!assignUserId" @click="handleAssignUser">
          分配
        </t-button>
      </div>

      <div class="user-list">
        <div v-for="up in positionUsers" :key="up.id" class="user-item">
          <t-avatar size="small" class="user-avatar">
            {{ up.user?.name?.[0] || up.user?.email?.[0] || '?' }}
          </t-avatar>
          <div class="user-info">
            <div class="user-name">
              {{ up.user?.name || up.user?.email }}
              <t-tag v-if="up.isPrimary" theme="primary" variant="light" size="small" style="margin-left: 6px">主岗</t-tag>
            </div>
            <div class="user-meta">{{ up.user?.email }} · {{ up.user?.organization?.name || '未分配组织' }}</div>
          </div>
          <t-popconfirm content="确定移除该用户？" @confirm="handleRemoveUser(up.user?.id)">
            <t-button theme="danger" variant="text" size="small">移除</t-button>
          </t-popconfirm>
        </div>
        <div v-if="positionUsers.length === 0" class="empty-state">
          暂无关联用户
        </div>
      </div>
    </t-drawer>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { MessagePlugin, DialogPlugin } from 'tdesign-vue-next';
import { Search, Plus, Briefcase, Folder, CheckCircle, Users } from 'lucide-vue-next';
import { apiGet, apiPost, apiPatch, apiDelete } from '@product/admin-common';

const SearchIcon = Search;
const PlusIcon = Plus;
const BriefcaseIcon = Briefcase;
const FolderIcon = Folder;
const CheckCircleIcon = CheckCircle;
const UsersIcon = Users;

interface Position {
  id: string;
  name: string;
  code: string;
  parentId: string | null;
  level: number;
  grade: number;
  description: string | null;
  isEnabled: boolean;
  sortOrder: number;
  createdAt: string;
  children?: Position[];
  _count?: { users: number; children: number };
  _hasChildren?: boolean;
}

interface PositionUser {
  id: string;
  isPrimary: boolean;
  user?: {
    id: string;
    email: string;
    name: string | null;
    avatar: string | null;
    organization?: { id: string; name: string } | null;
  };
}

interface SimpleUser {
  id: string;
  email: string;
  name: string | null;
}

const loading = ref(false);
const saving = ref(false);
const search = ref('');
const positions = ref<Position[]>([]);
const stats = reactive({ total: 0, enabled: 0, assignedUsers: 0 });

// Dialog
const dialogVisible = ref(false);
const editingPosition = ref<Position | null>(null);
const form = reactive({
  name: '',
  code: '',
  description: '',
  parentId: null as string | null,
  sort: 0,
  grade: 0,
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
});

// Users drawer
const usersDrawerVisible = ref(false);
const currentPosition = ref<Position | null>(null);
const positionUsers = ref<PositionUser[]>([]);
const allUsers = ref<SimpleUser[]>([]);
const assignUserId = ref<string>('');

const columns = [
  { colKey: 'name', title: '岗位名称', width: 260 },
  { colKey: 'code', title: '编码', width: 140 },
  { colKey: 'grade', title: '职级', width: 80 },
  { colKey: 'userCount', title: '关联用户', width: 100 },
  { colKey: 'status', title: '状态', width: 80 },
  { colKey: 'sortOrder', title: '排序', width: 80 },
  { colKey: 'createdAt', title: '创建时间', width: 160 },
  { colKey: 'actions', title: '操作', width: 220 },
];

const flatPositions = computed(() => {
  const result: Position[] = [];
  const flatten = (items: Position[]) => {
    for (const item of items) {
      result.push({ ...item, _hasChildren: !!(item.children?.length || item._count?.children) });
      if (item.children?.length) flatten(item.children);
    }
  };
  flatten(positions.value);
  return result;
});

const treeData = computed(() => positions.value);

const availableUsers = computed(() => {
  const assignedIds = new Set(positionUsers.value.map((up) => up.user?.id));
  return allUsers.value.filter((u) => !assignedIds.has(u.id));
});

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadPositions() {
  loading.value = true;
  try {
    const params = search.value ? `?search=${encodeURIComponent(search.value)}` : '';
    const res = await apiGet<Position[]>(`/position/tree${params}`);
    positions.value = res;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function loadStats() {
  try {
    const res = await apiGet<{ total: number; enabled: number; assignedUsers: number }>('/position/stats');
    stats.total = res.total;
    stats.enabled = res.enabled;
    stats.assignedUsers = res.assignedUsers;
  } catch {}
}

function openCreate(parentId: string | null) {
  editingPosition.value = null;
  form.name = '';
  form.code = '';
  form.description = '';
  form.parentId = parentId;
  form.sort = 0;
  form.grade = 0;
  form.status = 'ACTIVE';
  dialogVisible.value = true;
}

function openEdit(pos: Position) {
  editingPosition.value = pos;
  form.name = pos.name;
  form.code = pos.code;
  form.description = pos.description || '';
  form.parentId = pos.parentId;
  form.sort = pos.sortOrder;
  form.grade = pos.grade ?? 0;
  form.status = pos.isEnabled ? 'ACTIVE' : 'INACTIVE';
  dialogVisible.value = true;
}

async function savePosition() {
  if (!form.name.trim()) {
    MessagePlugin.warning('请输入岗位名称');
    return;
  }
  if (!form.code.trim()) {
    MessagePlugin.warning('请输入岗位编码');
    return;
  }
  saving.value = true;
  try {
    const data = {
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim() || null,
      parentId: form.parentId,
      sort: form.sort,
      grade: form.grade,
      status: form.status,
    };
    if (editingPosition.value) {
      await apiPatch(`/position/${editingPosition.value.id}`, data);
      MessagePlugin.success('更新成功');
    } else {
      await apiPost('/position', data);
      MessagePlugin.success('创建成功');
    }
    dialogVisible.value = false;
    loadPositions();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function confirmDelete(pos: Position) {
  try {
    const info = await apiGet<{ childrenCount: number; usersCount: number }>(`/position/${pos.id}/delete-info`);
    if (info.usersCount > 0) {
      MessagePlugin.error(`该岗位及其子岗位下共关联 ${info.usersCount} 个用户，删除后将解除关联`);
    }
    let content = `确定删除岗位「${pos.name}」吗？`;
    if (info.childrenCount > 0) {
      content = `岗位「${pos.name}」下还有 ${info.childrenCount} 个子岗位，删除后将一并删除所有子岗位，确定继续吗？`;
    }
    const dialog = DialogPlugin.confirm({
      header: '删除确认',
      body: content,
      theme: 'danger',
      confirmBtn: { content: '确定删除', theme: 'danger' },
      cancelBtn: '取消',
      onConfirm: async () => {
        try {
          await apiDelete(`/position/${pos.id}`);
          MessagePlugin.success('删除成功');
          loadPositions();
          loadStats();
        } catch (e: any) {
          MessagePlugin.error(e?.message || '删除失败');
        }
        dialog.destroy();
      },
    });
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取信息失败');
  }
}

// ===== 用户抽屉 =====

async function openUsers(pos: Position) {
  currentPosition.value = pos;
  usersDrawerVisible.value = true;
  assignUserId.value = '';
  await Promise.all([loadPositionUsers(pos.id), loadAllUsers()]);
}

async function loadPositionUsers(positionId: string) {
  try {
    positionUsers.value = await apiGet<PositionUser[]>(`/position/${positionId}/users`);
  } catch {}
}

async function loadAllUsers() {
  try {
    const res = await apiGet<{ items: SimpleUser[] }>('/users?pageSize=500');
    allUsers.value = res.items;
  } catch {}
}

async function handleAssignUser() {
  if (!assignUserId.value || !currentPosition.value) return;
  try {
    await apiPost(`/position/${currentPosition.value.id}/users`, { userId: assignUserId.value });
    MessagePlugin.success('分配成功');
    assignUserId.value = '';
    await loadPositionUsers(currentPosition.value.id);
    loadPositions();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '分配失败');
  }
}

async function handleRemoveUser(userId?: string) {
  if (!userId || !currentPosition.value) return;
  try {
    await apiDelete(`/position/${currentPosition.value.id}/users/${userId}`);
    MessagePlugin.success('移除成功');
    await loadPositionUsers(currentPosition.value.id);
    loadPositions();
    loadStats();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '移除失败');
  }
}

loadPositions();
loadStats();
</script>

<style scoped>
.stats-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.stat-card {
  background: var(--bg-container, #fff);
  border: 1px solid var(--border-color, #e4e4e7);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.2s;
}

.stat-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  transform: translateY(-2px);
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon svg {
  width: 24px;
  height: 24px;
}

.stat-icon.blue {
  background: rgba(59, 130, 246, 0.1);
  color: #3b82f6;
}

.stat-icon.green {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.stat-icon.purple {
  background: rgba(139, 92, 246, 0.1);
  color: #8b5cf6;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary, #18181b);
}

.stat-label {
  font-size: 13px;
  color: var(--text-secondary, #71717a);
  margin-top: 2px;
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

.name-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.tree-icon {
  width: 16px;
  height: 16px;
  color: #71717a;
  flex-shrink: 0;
}

.text-secondary {
  color: #a1a1aa;
  font-size: 13px;
}

/* 用户抽屉 */
.drawer-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.user-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.user-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;
}

.user-item :deep(.t-avatar) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  flex-shrink: 0;
}

.user-info {
  flex: 1;
  min-width: 0;
}

.user-name {
  font-size: 14px;
  font-weight: 500;
  color: #18181b;
  display: flex;
  align-items: center;
}

.user-meta {
  font-size: 12px;
  color: #71717a;
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-state {
  text-align: center;
  padding: 32px;
  color: #a1a1aa;
  font-size: 14px;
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

:deep(.t-dialog__header) {
  font-weight: 600;
}

:deep(.t-button--variant-text) {
  font-weight: 500;
}

:deep(.t-drawer__header) {
  font-weight: 600;
}
</style>
