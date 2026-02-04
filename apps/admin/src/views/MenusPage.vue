<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate">
          <template #icon><PlusIcon class="icon" /></template>
          新增菜单
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="menus"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
      >
        <template #label="{ row }">
          <span class="menu-label">{{ row.label }}</span>
        </template>
        <template #url="{ row }">
          <t-tag variant="outline" size="small">{{ row.url }}</t-tag>
        </template>
        <template #target="{ row }">
          <span class="target-text">{{ row.target || '_self' }}</span>
        </template>
        <template #sortOrder="{ row }">
          <span class="sort-order">{{ row.sortOrder }}</span>
        </template>
        <template #isEnabled="{ row }">
          <t-switch 
            :value="row.isEnabled" 
            size="small"
            @change="(val: boolean) => toggleEnabled(row, val)"
          />
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button theme="primary" variant="text" size="small" @click="openEdit(row)">编辑</t-button>
            <t-popconfirm content="确定删除该菜单？" @confirm="deleteMenu(row.id)">
              <t-button theme="danger" variant="text" size="small">删除</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </t-card>

    <!-- Create/Edit Dialog -->
    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingMenu ? '编辑菜单' : '新增菜单'"
      :confirm-btn="{ content: '保存', loading: saving }"
      width="500px"
      @confirm="saveMenu"
    >
      <t-form :data="form" label-width="80px">
        <t-form-item label="名称" name="label">
          <t-input v-model="form.label" placeholder="菜单名称" />
        </t-form-item>
        <t-form-item label="链接" name="url">
          <t-input v-model="form.url" placeholder="例如：/download 或 https://..." />
        </t-form-item>
        <t-form-item label="打开方式" name="target">
          <t-select v-model="form.target">
            <t-option value="_self" label="当前窗口" />
            <t-option value="_blank" label="新窗口" />
          </t-select>
        </t-form-item>
        <t-form-item label="排序" name="sortOrder">
          <t-input-number v-model="form.sortOrder" :min="0" style="width: 120px" />
        </t-form-item>
        <t-form-item label="启用" name="isEnabled">
          <t-switch v-model="form.isEnabled" />
        </t-form-item>
      </t-form>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Plus } from 'lucide-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '../api/http';

const PlusIcon = Plus;

interface NavMenu {
  id: number;
  label: string;
  url: string;
  target: string | null;
  sortOrder: number;
  isEnabled: boolean;
  createdAt: string;
}

const loading = ref(false);
const saving = ref(false);
const menus = ref<NavMenu[]>([]);

const dialogVisible = ref(false);
const editingMenu = ref<NavMenu | null>(null);
const form = reactive({
  label: '',
  url: '',
  target: '_self',
  sortOrder: 0,
  isEnabled: true
});

const columns = [
  { colKey: 'label', title: '名称', width: 140 },
  { colKey: 'url', title: '链接', ellipsis: true },
  { colKey: 'target', title: '打开方式', width: 100 },
  { colKey: 'sortOrder', title: '排序', width: 80 },
  { colKey: 'isEnabled', title: '启用', width: 80 },
  { colKey: 'actions', title: '操作', width: 120 }
];

async function loadMenus() {
  loading.value = true;
  try {
    const res = await apiGet<NavMenu[]>('/admin/config/menus');
    menus.value = res;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingMenu.value = null;
  form.label = '';
  form.url = '';
  form.target = '_self';
  form.sortOrder = (menus.value.length + 1) * 10;
  form.isEnabled = true;
  dialogVisible.value = true;
}

function openEdit(menu: NavMenu) {
  editingMenu.value = menu;
  form.label = menu.label;
  form.url = menu.url;
  form.target = menu.target || '_self';
  form.sortOrder = menu.sortOrder;
  form.isEnabled = menu.isEnabled;
  dialogVisible.value = true;
}

async function saveMenu() {
  if (!form.label || !form.url) {
    MessagePlugin.warning('请填写名称和链接');
    return;
  }
  saving.value = true;
  try {
    const data = {
      label: form.label,
      url: form.url,
      target: form.target,
      sortOrder: form.sortOrder,
      isEnabled: form.isEnabled
    };
    if (editingMenu.value) {
      await apiPut(`/admin/config/menus/${editingMenu.value.id}`, data);
      MessagePlugin.success('更新成功');
    } else {
      await apiPost('/admin/config/menus', data);
      MessagePlugin.success('创建成功');
    }
    dialogVisible.value = false;
    loadMenus();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function toggleEnabled(menu: NavMenu, enabled: boolean) {
  try {
    await apiPut(`/admin/config/menus/${menu.id}`, { isEnabled: enabled });
    menu.isEnabled = enabled;
    MessagePlugin.success('更新成功');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '更新失败');
  }
}

async function deleteMenu(id: number) {
  try {
    await apiDelete(`/admin/config/menus/${id}`);
    MessagePlugin.success('删除成功');
    loadMenus();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

loadMenus();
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

.menu-label {
  font-weight: 500;
}

.target-text {
  color: #71717a;
  font-size: 13px;
}

.sort-order {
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
