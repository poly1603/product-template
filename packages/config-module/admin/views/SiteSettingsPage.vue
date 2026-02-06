<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索配置项"
          clearable
          style="width: 240px"
          @enter="filter"
          @clear="filter"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate">
          <template #icon><PlusIcon class="icon" /></template>
          新增配置
        </t-button>
      </div>
    </t-card>

    <t-card title="站点配置" :loading="loading">
      <t-table :data="filteredConfigs" :columns="columns" row-key="key" stripe hover>
        <template #value="{ row }">
          <t-tooltip :content="row.value" placement="top">
            <span class="value-cell">{{ row.value }}</span>
          </t-tooltip>
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button theme="primary" variant="text" size="small" @click="openEdit(row)">编辑</t-button>
            <t-popconfirm content="确定删除该配置？" @confirm="deleteConfig(row.key)">
              <t-button theme="danger" variant="text" size="small">删除</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </t-card>

    <t-dialog
      v-model:visible="dialogVisible"
      :header="editing ? '编辑配置' : '新增配置'"
      :confirm-btn="{ content: '保存', loading: saving }"
      @confirm="saveConfig"
    >
      <t-form :data="form" label-width="80px">
        <t-form-item label="配置键" name="key">
          <t-input v-model="form.key" :disabled="!!editing" placeholder="如：site.name" />
        </t-form-item>
        <t-form-item label="配置值" name="value">
          <t-textarea v-model="form.value" placeholder="配置值" :autosize="{ minRows: 2 }" />
        </t-form-item>
        <t-form-item label="描述" name="description">
          <t-input v-model="form.description" placeholder="配置描述（可选）" />
        </t-form-item>
      </t-form>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search, Plus } from 'lucide-vue-next';
import { apiGet, apiPut, apiDelete } from '@product/admin-common';

const SearchIcon = Search;
const PlusIcon = Plus;

interface SiteConfig {
  key: string;
  value: string;
  description: string | null;
}

const loading = ref(false);
const saving = ref(false);
const search = ref('');
const configs = ref<SiteConfig[]>([]);

const dialogVisible = ref(false);
const editing = ref<SiteConfig | null>(null);
const form = reactive({
  key: '',
  value: '',
  description: ''
});

const columns = [
  { colKey: 'key', title: '配置键', width: 200 },
  { colKey: 'value', title: '配置值', ellipsis: true },
  { colKey: 'description', title: '描述', width: 200, ellipsis: true },
  { colKey: 'actions', title: '操作', width: 140 }
];

const filteredConfigs = computed(() => {
  if (!search.value) return configs.value;
  const s = search.value.toLowerCase();
  return configs.value.filter(
    c => c.key.toLowerCase().includes(s) ||
      c.value.toLowerCase().includes(s) ||
      c.description?.toLowerCase().includes(s)
  );
});

function filter() {
  // computed handles filtering
}

async function loadConfigs() {
  loading.value = true;
  try {
    configs.value = await apiGet<SiteConfig[]>('/admin/config/site');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  form.key = '';
  form.value = '';
  form.description = '';
  dialogVisible.value = true;
}

function openEdit(config: SiteConfig) {
  editing.value = config;
  form.key = config.key;
  form.value = config.value;
  form.description = config.description || '';
  dialogVisible.value = true;
}

async function saveConfig() {
  if (!form.key || !form.value) {
    MessagePlugin.warning('请填写配置键和配置值');
    return;
  }

  saving.value = true;
  try {
    await apiPut('/admin/config/site', {
      key: form.key,
      value: form.value,
      description: form.description || null
    });
    MessagePlugin.success('保存成功');
    dialogVisible.value = false;
    loadConfigs();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function deleteConfig(key: string) {
  try {
    await apiDelete(`/admin/config/site/${key}`);
    MessagePlugin.success('删除成功');
    loadConfigs();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

onMounted(loadConfigs);
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.spacer {
  flex: 1;
}

.icon {
  width: 16px;
  height: 16px;
}

.value-cell {
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  display: block;
}

:deep(.t-card) {
  border-radius: 12px;
  border: 1px solid #e4e4e7;
  box-shadow: none;
}

:deep(.t-card__title) {
  font-weight: 600;
}

:deep(.t-table) {
  border-radius: 8px;
}

:deep(.t-table th) {
  background: #f9fafb;
  font-weight: 500;
}

:deep(.t-dialog) {
  border-radius: 12px;
}

:deep(.t-button--variant-text) {
  font-weight: 500;
}
</style>
