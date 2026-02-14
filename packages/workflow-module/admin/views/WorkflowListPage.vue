<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/workflow')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #eff6ff; color: #3b82f6;"><LayersIcon :size="24" /></div>
        <div><h2 class="header-title">流程定义</h2><p class="header-desc">管理所有工作流程模板</p></div>
      </div>
    </div>
    <div class="filter-bar">
      <t-input v-model="search" placeholder="搜索流程..." clearable size="small" style="width: 200px" @enter="load" @clear="load" />
      <div style="flex:1"></div>
      <t-button theme="primary" size="small" @click="showCreate = true"><PlusIcon :size="14" /> 新建流程</t-button>
    </div>
    <div class="table-card">
      <t-table :data="items" :columns="columns" :loading="loading" :pagination="pagination" row-key="id" hover @page-change="onPageChange">
        <template #isEnabled="{ row }"><t-tag :theme="row.isEnabled ? 'success' : 'default'" variant="light" size="small">{{ row.isEnabled ? '启用' : '禁用' }}</t-tag></template>
        <template #op="{ row }">
          <t-link theme="primary" size="small" @click="$router.push(`/workflow/definitions/${row.id}`)">设计</t-link>
          <t-link theme="primary" size="small" @click="toggleEnable(row)">{{ row.isEnabled ? '禁用' : '启用' }}</t-link>
          <t-popconfirm content="确认删除？" @confirm="remove(row.id)"><t-link theme="danger" size="small">删除</t-link></t-popconfirm>
        </template>
      </t-table>
    </div>
    <t-dialog v-model:visible="showCreate" header="新建流程定义" width="500px" :confirm-btn="{ content: '创建', theme: 'primary', loading: saving }" @confirm="doCreate">
      <t-form :data="form" label-width="80px">
        <t-form-item label="唯一标识"><t-input v-model="form.key" placeholder="如 leave-approval" /></t-form-item>
        <t-form-item label="流程名称"><t-input v-model="form.name" placeholder="如 请假审批" /></t-form-item>
        <t-form-item label="分类"><t-input v-model="form.category" placeholder="如 人事、财务" /></t-form-item>
        <t-form-item label="描述"><t-textarea v-model="form.description" placeholder="流程说明" :autosize="{ minRows: 2 }" /></t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Layers, Plus } from 'lucide-vue-next';
const ArrowLeftIcon = ArrowLeft; const LayersIcon = Layers; const PlusIcon = Plus;
const loading = ref(false); const items = ref<any[]>([]); const search = ref('');
const pagination = reactive({ current: 1, pageSize: 20, total: 0 });
const showCreate = ref(false); const saving = ref(false);
const form = reactive({ key: '', name: '', category: '', description: '' });
const columns = [
  { colKey: 'name', title: '流程名称', width: 180 },
  { colKey: 'key', title: '标识', width: 160, ellipsis: true },
  { colKey: 'category', title: '分类', width: 100 },
  { colKey: 'version', title: '版本', width: 60 },
  { colKey: 'isEnabled', title: '状态', width: 80 },
  { colKey: 'updatedAt', title: '更新时间', width: 170, cell: (_h: any, { row }: any) => new Date(row.updatedAt).toLocaleString() },
  { colKey: 'op', title: '操作', width: 180 },
];
async function load() {
  loading.value = true;
  try { const r = await apiGet<any>(`/workflow/definitions?page=${pagination.current}&pageSize=${pagination.pageSize}`); items.value = r.items || []; pagination.total = r.total || 0; }
  catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); } finally { loading.value = false; }
}
function onPageChange(pi: any) { pagination.current = pi.current; load(); }
async function doCreate() {
  if (!form.key || !form.name) { MessagePlugin.warning('请填写标识和名称'); return; }
  saving.value = true;
  try { await apiPost('/workflow/definitions', form); MessagePlugin.success('创建成功'); showCreate.value = false; Object.assign(form, { key: '', name: '', category: '', description: '' }); load(); }
  catch (e: any) { MessagePlugin.error(e?.message || '创建失败'); } finally { saving.value = false; }
}
async function toggleEnable(row: any) {
  try { await apiPut(`/workflow/definitions/${row.id}`, { isEnabled: !row.isEnabled }); MessagePlugin.success('操作成功'); load(); }
  catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); }
}
async function remove(id: string) {
  try { await apiDelete(`/workflow/definitions/${id}`); MessagePlugin.success('已删除'); load(); }
  catch (e: any) { MessagePlugin.error(e?.message || '删除失败'); }
}
onMounted(load);
</script>
<style scoped>
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.filter-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; padding: 14px 18px; background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); }
.table-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 4px; overflow: hidden; }
</style>
