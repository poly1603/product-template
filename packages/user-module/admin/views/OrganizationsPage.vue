<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索组织名称"
          clearable
          style="width: 240px"
          @enter="loadOrganizations"
          @clear="loadOrganizations"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate(null)">
          <template #icon><PlusIcon class="icon" /></template>
          新增组织
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="flatOrganizations"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
      >
        <template #name="{ row }">
          <span :style="{ paddingLeft: row.level * 20 + 'px' }">
            <FolderIcon v-if="row._children?.length" class="folder-icon" />
            <FileIcon v-else class="folder-icon" />
            {{ row.name }}
          </span>
        </template>
        <template #leader="{ row }">
          {{ row.leaderUser?.name || '-' }}
        </template>
        <template #status="{ row }">
          <t-tag :theme="row.status === 'ACTIVE' ? 'success' : 'default'" variant="light">
            {{ row.status === 'ACTIVE' ? '启用' : '禁用' }}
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

    <!-- Create/Edit Dialog -->
    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingOrg ? '编辑组织' : '新增组织'"
      :confirm-btn="{ content: '保存', loading: saving }"
      @confirm="saveOrganization"
    >
      <t-form :data="form" label-width="80px">
        <t-form-item label="上级组织">
          <t-tree-select
            v-model="form.parentId"
            :data="treeData"
            :tree-props="{ keys: { value: 'id', label: 'name', children: 'children' } }"
            placeholder="无(顶级组织)"
            clearable
            filterable
          />
        </t-form-item>
        <t-form-item label="名称" required>
          <t-input v-model="form.name" placeholder="请输入组织名称" />
        </t-form-item>
        <t-form-item v-if="editingOrg" label="编码">
          <t-input v-model="form.code" placeholder="请输入组织编码" />
        </t-form-item>
        <t-form-item label="负责人">
          <t-select v-model="form.leaderId" clearable filterable placeholder="选择负责人">
            <t-option v-for="u in allUsers" :key="u.id" :value="u.id" :label="u.name ? `${u.name} (${u.email})` : u.email" />
          </t-select>
        </t-form-item>
        <t-form-item label="描述">
          <t-textarea v-model="form.description" placeholder="请输入描述" :maxlength="200" />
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
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search, Plus, Folder, File } from 'lucide-vue-next';
import { DialogPlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPatch, apiDelete } from '@product/admin-common';

const SearchIcon = Search;
const PlusIcon = Plus;
const FolderIcon = Folder;
const FileIcon = File;

interface SimpleUser {
  id: string;
  name: string | null;
  email: string;
}

interface Organization {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  parentId: string | null;
  leaderId: string | null;
  leaderUser?: { id: string; name: string; email: string; avatar: string | null } | null;
  level: number;
  path: string;
  sort: number;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  children?: Organization[];
  _children?: Organization[];
}

const loading = ref(false);
const saving = ref(false);
const organizations = ref<Organization[]>([]);
const search = ref('');
const allUsers = ref<SimpleUser[]>([]);

const dialogVisible = ref(false);
const editingOrg = ref<Organization | null>(null);
const form = reactive({
  name: '',
  code: '',
  description: '',
  parentId: null as string | null,
  leaderId: null as string | null,
  sort: 0,
  status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE'
});

const columns = [
  { colKey: 'name', title: '组织名称', width: 280 },
  { colKey: 'code', title: '编码', width: 120 },
  { colKey: 'leader', title: '负责人', width: 120 },
  { colKey: 'status', title: '状态', width: 80 },
  { colKey: 'sort', title: '排序', width: 80 },
  { colKey: 'createdAt', title: '创建时间', width: 160 },
  { colKey: 'actions', title: '操作', width: 200 }
];

// Flatten tree for table display
const flatOrganizations = computed(() => {
  const result: Organization[] = [];
  const flatten = (items: Organization[]) => {
    for (const item of items) {
      result.push({ ...item, _children: item.children });
      if (item.children?.length) {
        flatten(item.children);
      }
    }
  };
  let filtered = organizations.value;
  if (search.value) {
    const searchLower = search.value.toLowerCase();
    const filterTree = (items: Organization[]): Organization[] => {
      return items.filter(item => {
        const match = item.name.toLowerCase().includes(searchLower);
        if (item.children?.length) {
          item.children = filterTree(item.children);
          return match || item.children.length > 0;
        }
        return match;
      });
    };
    filtered = filterTree(JSON.parse(JSON.stringify(organizations.value)));
  }
  flatten(filtered);
  return result;
});

// Tree data for select
const treeData = computed(() => {
  return organizations.value;
});

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadOrganizations() {
  loading.value = true;
  try {
    const res = await apiGet<Organization[]>('/organization/tree');
    organizations.value = res;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function loadUsers() {
  try {
    const res = await apiGet<{ items: SimpleUser[] }>('/users?pageSize=500');
    allUsers.value = res.items;
  } catch {}
}

function openCreate(parentId: string | null) {
  editingOrg.value = null;
  form.name = '';
  form.code = '';
  form.description = '';
  form.parentId = parentId;
  form.leaderId = null;
  form.sort = 0;
  form.status = 'ACTIVE';
  dialogVisible.value = true;
}

function openEdit(org: Organization) {
  editingOrg.value = org;
  form.name = org.name;
  form.code = org.code || '';
  form.description = org.description || '';
  form.parentId = org.parentId;
  form.leaderId = org.leaderUser?.id || null;
  form.sort = org.sort;
  form.status = org.status;
  dialogVisible.value = true;
}

async function saveOrganization() {
  if (!form.name.trim()) {
    MessagePlugin.warning('请输入组织名称');
    return;
  }
  saving.value = true;
  try {
    const data = {
      name: form.name.trim(),
      code: form.code.trim() || null,
      description: form.description.trim() || null,
      parentId: form.parentId,
      leaderId: form.leaderId,
      sort: form.sort,
      status: form.status
    };
    if (editingOrg.value) {
      await apiPatch(`/organization/${editingOrg.value.id}`, data);
      MessagePlugin.success('更新成功');
    } else {
      await apiPost('/organization', data);
      MessagePlugin.success('创建成功');
    }
    dialogVisible.value = false;
    loadOrganizations();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function confirmDelete(org: Organization) {
  try {
    // 获取删除信息
    const info = await apiGet<{ childrenCount: number; usersCount: number }>(`/organization/${org.id}/delete-info`);
    
    let content = `确定删除组织「${org.name}」吗？`;
    
    if (info.usersCount > 0) {
      MessagePlugin.error(`该组织及其子组织下共有 ${info.usersCount} 个用户，请先移除用户后再删除`);
      return;
    }
    
    if (info.childrenCount > 0) {
      content = `组织「${org.name}」下还有 ${info.childrenCount} 个子组织，删除后将一并删除所有子组织，确定继续吗？`;
    }
    
    const dialog = DialogPlugin.confirm({
      header: '删除确认',
      body: content,
      theme: 'danger',
      confirmBtn: { content: '确定删除', theme: 'danger' },
      cancelBtn: '取消',
      onConfirm: async () => {
        try {
          await apiDelete(`/organization/${org.id}`);
          MessagePlugin.success('删除成功');
          loadOrganizations();
        } catch (e: any) {
          MessagePlugin.error(e?.message || '删除失败');
        }
        dialog.destroy();
      }
    });
  } catch (e: any) {
    MessagePlugin.error(e?.message || '获取信息失败');
  }
}

loadOrganizations();
loadUsers();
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

.folder-icon {
  width: 16px;
  height: 16px;
  margin-right: 6px;
  vertical-align: middle;
  color: #666;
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
</style>
