<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索角色名称"
          clearable
          style="width: 240px"
          @enter="loadGroups"
          @clear="loadGroups"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate">
          <template #icon><PlusIcon class="icon" /></template>
          新增角色
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="groups"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
        :pagination="pagination"
        @page-change="onPageChange"
      >
        <template #status="{ row }">
          <t-tag :theme="row.status === 'ACTIVE' ? 'success' : 'default'" variant="light">
            {{ row.status === 'ACTIVE' ? '启用' : '禁用' }}
          </t-tag>
        </template>
        <template #isDefault="{ row }">
          <t-tag v-if="row.isDefault" theme="primary" variant="light">默认</t-tag>
          <span v-else>-</span>
        </template>
        <template #userCount="{ row }">
          <t-tag variant="outline">{{ row._count?.users || 0 }}</t-tag>
        </template>
        <template #createdAt="{ row }">
          {{ formatDate(row.createdAt) }}
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button theme="primary" variant="text" size="small" @click="openEdit(row)">编辑</t-button>
            <t-popconfirm content="确定删除该角色？" @confirm="deleteGroup(row.id)">
              <t-button theme="danger" variant="text" size="small" :disabled="row.isSystem">删除</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </t-card>

    <!-- Create/Edit Dialog -->
    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingGroup ? '编辑角色' : '新增角色'"
      :confirm-btn="{ content: '保存', loading: saving }"
      width="600px"
      @confirm="saveGroup"
    >
      <t-form :data="form" label-width="80px">
        <t-form-item label="角色名称" required>
          <t-input v-model="form.name" placeholder="如：超级管理员、管理员、普通用" />
        </t-form-item>
        <t-form-item label="角色编码" required>
          <t-input v-model="form.code" placeholder="如：SUPER_ADMIN, ADMIN, USER" :disabled="editingGroup !== null" />
        </t-form-item>
        <t-form-item label="描述">
          <t-textarea v-model="form.description" placeholder="角色说明" :maxlength="200" />
        </t-form-item>
        <t-form-item label="权限配置">
          <div class="permissions-panel">
            <div class="permission-group" v-for="group in permissionGroups" :key="group.name">
              <div class="permission-group-header">
                <t-checkbox
                  :checked="isGroupAllSelected(group)"
                  :indeterminate="isGroupPartialSelected(group)"
                  @change="toggleGroupAll(group, $event)"
                >
                  {{ group.name }}
                </t-checkbox>
              </div>
              <div class="permission-items">
                <t-checkbox
                  v-for="perm in group.permissions"
                  :key="perm.code"
                  :checked="selectedPermissions.includes(perm.code)"
                  @change="togglePermission(perm.code, $event)"
                >
                  {{ perm.name }}
                </t-checkbox>
              </div>
            </div>
          </div>
        </t-form-item>
        <t-form-item label="排序">
          <t-input-number v-model="form.sort" :min="0" />
        </t-form-item>
        <t-form-item label="默认角色">
          <t-switch v-model="form.isDefault" />
          <span class="form-tip">新用户注册时自动分配此角色</span>
        </t-form-item>
        <t-form-item label="状态">
          <t-select v-model="form.status">
            <t-option value="ACTIVE" label="启用" />
            <t-option value="INACTIVE" label="禁用" />
          </t-select>
        </t-form-item>
      </t-form>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search, Plus } from 'lucide-vue-next';
import { apiGet, apiPost, apiPatch, apiDelete } from '@product/admin-common';

const SearchIcon = Search;
const PlusIcon = Plus;

interface UserGroup {
  id: string;
  name: string;
  code: string;
  description: string | null;
  permissions: any;
  sort: number;
  isDefault: boolean;
  isSystem?: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  _count?: { users: number };
}

interface GroupListResponse {
  items: UserGroup[];
  total: number;
  page: number;
  pageSize: number;
}

const loading = ref(false);
const saving = ref(false);
const groups = ref<UserGroup[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const search = ref('');

const dialogVisible = ref(false);
const editingGroup = ref<UserGroup | null>(null);
const selectedPermissions = ref<string[]>([]);
const form = reactive({
  name: '',
  code: '',
  description: '',
  sort: 0,
  isDefault: false,
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE'
});

// 权限分组定义
const permissionGroups = [
  {
    name: '用户管理',
    permissions: [
      { code: 'user:view', name: '查看用户' },
      { code: 'user:create', name: '创建用户' },
      { code: 'user:edit', name: '编辑用户' },
      { code: 'user:delete', name: '删除用户' }
    ]
  },
  {
    name: '组织管理',
    permissions: [
      { code: 'org:view', name: '查看组织' },
      { code: 'org:create', name: '创建组织' },
      { code: 'org:edit', name: '编辑组织' },
      { code: 'org:delete', name: '删除组织' }
    ]
  },
  {
    name: '角色管理',
    permissions: [
      { code: 'role:view', name: '查看角色' },
      { code: 'role:create', name: '创建角色' },
      { code: 'role:edit', name: '编辑角色' },
      { code: 'role:delete', name: '删除角色' }
    ]
  },
  {
    name: '门户管理',
    permissions: [
      { code: 'portal:config', name: '门户配置' },
      { code: 'portal:menu', name: '菜单管理' },
      { code: 'portal:docs', name: '文档管理' }
    ]
  },
  {
    name: '应用管理',
    permissions: [
      { code: 'app:config', name: '应用配置' },
      { code: 'app:release', name: '版本管理' }
    ]
  },
  {
    name: '系统设置',
    permissions: [
      { code: 'system:site', name: '站点设置' },
      { code: 'system:security', name: '安全设置' }
    ]
  },
  {
    name: '安全管理',
    permissions: [
      { code: 'login-log:view-all', name: '查看所有登录日志' },
      { code: 'session:view-all', name: '查看所有会话' },
      { code: 'session:revoke', name: '踢出用户会话' }
    ]
  }
];

const columns = [
  { colKey: 'name', title: '角色名称', width: 150 },
  { colKey: 'code', title: '角色编码', width: 120 },
  { colKey: 'description', title: '描述', ellipsis: true },
  { colKey: 'isDefault', title: '默认', width: 80 },
  { colKey: 'userCount', title: '用户名', width: 100 },
  { colKey: 'status', title: '状态', width: 80 },
  { colKey: 'sort', title: '排序', width: 80 },
  { colKey: 'createdAt', title: '创建时间', width: 160 },
  { colKey: 'actions', title: '操作', width: 140 }
];

const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showJumper: true,
  showPageSize: true,
  pageSizeOptions: [10, 20, 50]
}));

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadGroups() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(page.value));
    params.set('pageSize', String(pageSize.value));
    if (search.value) params.set('search', search.value);

    const res = await apiGet<GroupListResponse>(`/user-group?${params.toString()}`);
    groups.value = res.items;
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
  loadGroups();
}

function openCreate() {
  editingGroup.value = null;
  form.name = '';
  form.code = '';
  form.description = '';
  form.sort = 0;
  form.isDefault = false;
  form.status = 'ACTIVE';
  selectedPermissions.value = [];
  dialogVisible.value = true;
}

function openEdit(group: UserGroup) {
  editingGroup.value = group;
  form.name = group.name;
  form.code = group.code;
  form.description = group.description || '';
  form.sort = group.sort ?? 0;
  form.isDefault = group.isDefault ?? false;
  form.status = group.status || 'ACTIVE';
  // 解析权限
  const perms = group.permissions;
  if (Array.isArray(perms)) {
    selectedPermissions.value = perms;
  } else if (typeof perms === 'string') {
    try {
      const parsed = JSON.parse(perms);
      selectedPermissions.value = Array.isArray(parsed) ? parsed : [];
    } catch {
      selectedPermissions.value = [];
    }
  } else {
    selectedPermissions.value = [];
  }
  dialogVisible.value = true;
}

async function saveGroup() {
  if (!form.name.trim()) {
    MessagePlugin.warning('请输入角色名称');
    return;
  }
  if (!form.code.trim()) {
    MessagePlugin.warning('请输入角色编码');
    return;
  }
  saving.value = true;
  try {
    const data = {
      name: form.name.trim(),
      code: form.code.trim(),
      description: form.description.trim() || null,
      permissions: selectedPermissions.value,
      sort: form.sort,
      isDefault: form.isDefault,
      status: form.status
    };
    if (editingGroup.value) {
      await apiPatch(`/user-group/${editingGroup.value.id}`, data);
      MessagePlugin.success('更新成功');
    } else {
      await apiPost('/user-group', data);
      MessagePlugin.success('创建成功');
    }
    dialogVisible.value = false;
    loadGroups();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function deleteGroup(id: string) {
  try {
    await apiDelete(`/user-group/${id}`);
    MessagePlugin.success('删除成功');
    loadGroups();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

// 权限选择辅助函数
function isGroupAllSelected(group: { permissions: { code: string }[] }) {
  return group.permissions.every(p => selectedPermissions.value.includes(p.code));
}

function isGroupPartialSelected(group: { permissions: { code: string }[] }) {
  const selected = group.permissions.filter(p => selectedPermissions.value.includes(p.code));
  return selected.length > 0 && selected.length < group.permissions.length;
}

function toggleGroupAll(group: { permissions: { code: string }[] }, checked: boolean) {
  const codes = group.permissions.map(p => p.code);
  if (checked) {
    // 添加所有?
    const newPerms = new Set([...selectedPermissions.value, ...codes]);
    selectedPermissions.value = Array.from(newPerms);
  } else {
    // 移除所有?
    selectedPermissions.value = selectedPermissions.value.filter(p => !codes.includes(p));
  }
}

function togglePermission(code: string, checked: boolean) {
  if (checked) {
    if (!selectedPermissions.value.includes(code)) {
      selectedPermissions.value = [...selectedPermissions.value, code];
    }
  } else {
    selectedPermissions.value = selectedPermissions.value.filter(p => p !== code);
  }
}

loadGroups();
</script>

<style scoped>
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

.permissions-panel {
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid #e4e4e7;
  border-radius: 8px;
  padding: 12px;
  background: #fafafa;
}

.permission-group {
  margin-bottom: 16px;
}

.permission-group:last-child {
  margin-bottom: 0;
}

.permission-group-header {
  font-weight: 500;
  font-size: 13px;
  color: #333;
  margin-bottom: 8px;
  padding-bottom: 6px;
  border-bottom: 1px solid #e4e4e7;
}

.permission-group-header :deep(.t-checkbox__label) {
  font-weight: 500;
}

.permission-items {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  padding-left: 24px;
}

.permission-items :deep(.t-checkbox) {
  margin-right: 0;
}

.form-tip {
  margin-left: 8px;
  font-size: 12px;
  color: #999;
}
</style>
