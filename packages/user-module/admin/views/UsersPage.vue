<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索邮箱或姓名"
          clearable
          style="width: 240px"
          @enter="loadUsers"
          @clear="loadUsers"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <t-select v-model="statusFilter" placeholder="状态" clearable style="width: 120px" @change="loadUsers">
          <t-option value="ACTIVE" label="正常" />
          <t-option value="INACTIVE" label="未激" />
          <t-option value="BANNED" label="已禁" />
        </t-select>
        <t-select v-model="organizationFilter" placeholder="组织" clearable style="width: 150px" @change="loadUsers">
          <t-option v-for="org in flatOrganizations" :key="org.id" :value="org.id" :label="'　'.repeat(org.level) + org.name" />
        </t-select>
        <t-select v-model="groupFilter" placeholder="角色" clearable style="width: 120px" @change="loadUsers">
          <t-option v-for="g in userGroups" :key="g.id" :value="g.id" :label="g.name" />
        </t-select>
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate">
          <template #icon><UserPlusIcon class="icon" /></template>
          新增用户
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="users"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
        :pagination="pagination"
        @page-change="onPageChange"
      >
        <template #avatar="{ row }">
          <t-avatar size="small">{{ row.name?.[0] || row.email[0] }}</t-avatar>
        </template>
        <template #employeeNo="{ row }">
          {{ row.employeeNo || '-' }}
        </template>
        <template #username="{ row }">
          {{ row.username || '-' }}
        </template>
        <template #organization="{ row }">
          {{ row.organization?.name || '-' }}
        </template>
        <template #group="{ row }">
          {{ row.group?.name || '-' }}
        </template>
        <template #manager="{ row }">
          {{ row.manager?.name || '-' }}
        </template>
        <template #positions="{ row }">
          <template v-if="row.positions?.length">
            <t-tag v-for="up in row.positions" :key="up.position.id" size="small" variant="light" :theme="up.isPrimary ? 'primary' : 'default'" style="margin-right: 4px">
              {{ up.position.name }}
            </t-tag>
          </template>
          <span v-else style="color: #a1a1aa">-</span>
        </template>
        <template #status="{ row }">
          <t-tag :theme="statusTheme(row.status)" variant="light">{{ statusLabel(row.status) }}</t-tag>
        </template>
        <template #createdAt="{ row }">
          {{ formatDate(row.createdAt) }}
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button theme="primary" variant="text" size="small" @click="openEdit(row)">编辑</t-button>
            <t-popconfirm content="确定删除该用户？" @confirm="deleteUser(row.id)">
              <t-button theme="danger" variant="text" size="small">删除</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </t-card>

    <!-- Create/Edit Dialog -->
    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingUser ? '编辑用户' : '新增用户'"
      :confirm-btn="{ content: '保存', loading: saving }"
      @confirm="saveUser"
    >
      <t-form :data="form" label-width="80px">
        <t-form-item label="邮箱" name="email">
          <t-input v-model="form.email" placeholder="请输入邮箱" />
        </t-form-item>
        <t-form-item label="用户名" name="username">
          <t-input v-model="form.username" placeholder="用于登录，可留空" />
        </t-form-item>
        <t-form-item label="姓名" name="name">
          <t-input v-model="form.name" placeholder="请输入姓名" />
        </t-form-item>
        <t-form-item v-if="!editingUser" label="密码" name="password">
          <t-input v-model="form.password" type="password" placeholder="请输入密码" />
        </t-form-item>
        <t-form-item v-if="editingUser" label="新密码" name="password">
          <t-input v-model="form.password" type="password" placeholder="留空则不修改" />
        </t-form-item>
        <t-form-item label="状态" name="status">
          <t-select v-model="form.status">
            <t-option value="ACTIVE" label="正常" />
            <t-option value="INACTIVE" label="未激" />
            <t-option value="BANNED" label="已禁" />
          </t-select>
        </t-form-item>
        <t-form-item label="组织" name="organizationId">
          <t-select v-model="form.organizationId" clearable placeholder="选择组织">
            <t-option v-for="org in flatOrganizations" :key="org.id" :value="org.id" :label="'　'.repeat(org.level) + org.name" />
          </t-select>
        </t-form-item>
        <t-form-item label="角色" name="groupId">
          <t-select v-model="form.groupId" clearable placeholder="选择角色">
            <t-option v-for="g in userGroups" :key="g.id" :value="g.id" :label="g.name" />
          </t-select>
        </t-form-item>
        <t-form-item label="工号" name="employeeNo">
          <t-input v-model="form.employeeNo" placeholder="请输入工号" />
        </t-form-item>
        <t-form-item label="上级" name="managerId">
          <t-select v-model="form.managerId" clearable filterable placeholder="选择直属上级">
            <t-option v-for="u in managerOptions" :key="u.id" :value="u.id" :label="u.name ? `${u.name} (${u.email})` : u.email" />
          </t-select>
        </t-form-item>
        <t-form-item label="岗位" name="positionIds">
          <t-select v-model="form.positionIds" multiple clearable placeholder="选择岗位（可多选）">
            <t-option v-for="p in flatPositions" :key="p.id" :value="p.id" :label="'　'.repeat(p.level - 1) + p.name" />
          </t-select>
        </t-form-item>
      </t-form>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search, UserPlus } from 'lucide-vue-next';
import { apiGet, apiPost, apiPatch, apiDelete } from '@product/admin-common';

interface PositionItem {
  id: string;
  name: string;
  code: string;
  level: number;
  children?: PositionItem[];
}

const SearchIcon = Search;
const UserPlusIcon = UserPlus;

interface User {
  id: string;
  email: string;
  username: string | null;
  name: string | null;
  avatar: string | null;
  employeeNo: string | null;
  role: 'ADMIN' | 'USER';
  status: 'ACTIVE' | 'INACTIVE' | 'BANNED';
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  organization?: { id: string; name: string } | null;
  group?: { id: string; name: string } | null;
  manager?: { id: string; name: string; email: string } | null;
  positions?: { isPrimary: boolean; position: { id: string; name: string; code: string } }[];
}

interface Organization {
  id: string;
  name: string;
  level: number;
  children?: Organization[];
}

interface UserGroup {
  id: string;
  name: string;
  code: string;
}

interface UserListResponse {
  items: User[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const loading = ref(false);
const saving = ref(false);
const users = ref<User[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = ref(10);
const search = ref('');
const statusFilter = ref<string>('');
const organizationFilter = ref<string>('');
const groupFilter = ref<string>('');

// Organization, group, and position options
const organizations = ref<Organization[]>([]);
const userGroups = ref<UserGroup[]>([]);
const allPositions = ref<PositionItem[]>([]);

// Flatten organization tree for select
const flatOrganizations = computed(() => {
  const result: Organization[] = [];
  const flatten = (items: Organization[]) => {
    for (const item of items) {
      result.push(item);
      if (item.children?.length) {
        flatten(item.children);
      }
    }
  };
  flatten(organizations.value);
  return result;
});

const dialogVisible = ref(false);
const editingUser = ref<User | null>(null);
const form = reactive({
  email: '',
  username: '',
  name: '',
  password: '',
  employeeNo: '',
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE' | 'BANNED',
  organizationId: null as string | null,
  groupId: null as string | null,
  managerId: null as string | null,
  positionIds: [] as string[],
});

const managerOptions = computed(() => {
  // Exclude the editing user from manager options to prevent self-reference
  const excludeId = editingUser.value?.id;
  return users.value.filter(u => u.id !== excludeId).map(u => ({ id: u.id, name: u.name, email: u.email }));
});

const flatPositions = computed(() => {
  const result: PositionItem[] = [];
  const flatten = (items: PositionItem[]) => {
    for (const item of items) {
      result.push(item);
      if (item.children?.length) flatten(item.children);
    }
  };
  flatten(allPositions.value);
  return result;
});

const columns = [
  { colKey: 'avatar', title: '', width: 60 },
  { colKey: 'employeeNo', title: '工号', width: 100 },
  { colKey: 'email', title: '邮箱', ellipsis: true },
  { colKey: 'username', title: '用户名', width: 120 },
  { colKey: 'name', title: '姓名', width: 100 },
  { colKey: 'organization', title: '组织', width: 120 },
  { colKey: 'group', title: '角色', width: 100 },
  { colKey: 'positions', title: '岗位', width: 160 },
  { colKey: 'manager', title: '直属上级', width: 120 },
  { colKey: 'status', title: '状态', width: 80 },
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

function statusTheme(status: string) {
  if (status === 'ACTIVE') return 'success';
  if (status === 'BANNED') return 'danger';
  return 'warning';
}

function statusLabel(status: string) {
  if (status === 'ACTIVE') return '正常';
  if (status === 'INACTIVE') return '未激活';
  if (status === 'BANNED') return '已禁用';
  return status;
}

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadUsers() {
  loading.value = true;
  try {
    const params = new URLSearchParams();
    params.set('page', String(page.value));
    params.set('pageSize', String(pageSize.value));
    if (search.value) params.set('search', search.value);
    if (statusFilter.value) params.set('status', statusFilter.value);
    if (organizationFilter.value) params.set('organizationId', organizationFilter.value);
    if (groupFilter.value) params.set('groupId', groupFilter.value);

    const res = await apiGet<UserListResponse>(`/users?${params.toString()}`);
    users.value = res.items;
    total.value = res.total;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function loadOrganizations() {
  try {
    const res = await apiGet<Organization[]>('/organization/tree');
    organizations.value = res;
  } catch {}
}

async function loadUserGroups() {
  try {
    const res = await apiGet<{ items: UserGroup[] }>('/user-group?pageSize=100');
    userGroups.value = res.items;
  } catch {}
}

async function loadPositions() {
  try {
    allPositions.value = await apiGet<PositionItem[]>('/position/tree');
  } catch {}
}

function onPageChange(pageInfo: { current: number; pageSize: number }) {
  page.value = pageInfo.current;
  pageSize.value = pageInfo.pageSize;
  loadUsers();
}

function openCreate() {
  editingUser.value = null;
  form.email = '';
  form.username = '';
  form.name = '';
  form.password = '';
  form.employeeNo = '';
  form.status = 'ACTIVE';
  form.organizationId = null;
  form.groupId = null;
  form.managerId = null;
  form.positionIds = [];
  dialogVisible.value = true;
}

function openEdit(user: User) {
  editingUser.value = user;
  form.email = user.email;
  form.username = user.username || '';
  form.name = user.name || '';
  form.password = '';
  form.employeeNo = user.employeeNo || '';
  form.status = user.status;
  form.organizationId = user.organization?.id || null;
  form.groupId = user.group?.id || null;
  form.managerId = user.manager?.id || null;
  form.positionIds = user.positions?.map((p) => p.position.id) || [];
  dialogVisible.value = true;
}

async function saveUser() {
  saving.value = true;
  try {
    if (editingUser.value) {
      const data: any = {
        email: form.email,
        username: form.username || null,
        name: form.name || null,
        employeeNo: form.employeeNo || null,
        status: form.status,
        organizationId: form.organizationId,
        groupId: form.groupId,
        managerId: form.managerId,
        positionIds: form.positionIds,
      };
      if (form.password) data.password = form.password;
      await apiPatch(`/users/${editingUser.value.id}`, data);
      MessagePlugin.success('更新成功');
    } else {
      await apiPost('/users', {
        email: form.email,
        username: form.username || null,
        name: form.name || null,
        password: form.password,
        employeeNo: form.employeeNo || null,
        status: form.status,
        organizationId: form.organizationId,
        groupId: form.groupId,
        managerId: form.managerId,
        positionIds: form.positionIds,
      });
      MessagePlugin.success('创建成功');
    }
    dialogVisible.value = false;
    loadUsers();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function deleteUser(id: string) {
  try {
    await apiDelete(`/users/${id}`);
    MessagePlugin.success('删除成功');
    loadUsers();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

loadUsers();
loadOrganizations();
loadUserGroups();
loadPositions();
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

:deep(.t-avatar) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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
</style>
