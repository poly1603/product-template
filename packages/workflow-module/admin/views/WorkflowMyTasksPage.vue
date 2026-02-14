<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/workflow')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #fef3c7; color: #d97706;"><ClipboardListIcon :size="24" /></div>
        <div><h2 class="header-title">我的待办</h2><p class="header-desc">待处理和已处理的审批任务</p></div>
      </div>
    </div>
    <div class="tab-bar">
      <button :class="['tab-btn', { active: tab === 'pending' }]" @click="tab = 'pending'; load()">待处理</button>
      <button :class="['tab-btn', { active: tab === 'handled' }]" @click="tab = 'handled'; loadHandled()">已处理</button>
    </div>
    <div class="table-card">
      <t-table :data="items" :columns="tab === 'pending' ? pendingCols : handledCols" :loading="loading" :pagination="pagination" row-key="id" hover @page-change="onPageChange">
        <template #defName="{ row }"><span>{{ row.instance?.definition?.name || '-' }}</span></template>
        <template #status="{ row }"><t-tag :theme="row.status === 'APPROVED' ? 'success' : row.status === 'REJECTED' ? 'danger' : 'warning'" variant="light" size="small">{{ row.status }}</t-tag></template>
        <template #pendingOp="{ row }">
          <t-popconfirm content="确认通过？" @confirm="approve(row.id)"><t-link theme="success" size="small">通过</t-link></t-popconfirm>
          <t-popconfirm content="确认驳回？" @confirm="reject(row.id)"><t-link theme="danger" size="small">驳回</t-link></t-popconfirm>
          <t-link theme="primary" size="small" @click="$router.push(`/workflow/instances/${row.instanceId}`)">详情</t-link>
        </template>
        <template #handledOp="{ row }">
          <t-link theme="primary" size="small" @click="$router.push(`/workflow/instances/${row.instanceId}`)">详情</t-link>
        </template>
      </t-table>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, ClipboardList } from 'lucide-vue-next';
const ArrowLeftIcon = ArrowLeft; const ClipboardListIcon = ClipboardList;
const tab = ref<'pending' | 'handled'>('pending');
const loading = ref(false); const items = ref<any[]>([]);
const pagination = reactive({ current: 1, pageSize: 20, total: 0 });
const pendingCols = [
  { colKey: 'defName', title: '流程', width: 160 },
  { colKey: 'nodeName', title: '节点', width: 120 },
  { colKey: 'createdAt', title: '收到时间', width: 170, cell: (_h: any, { row }: any) => new Date(row.createdAt).toLocaleString() },
  { colKey: 'pendingOp', title: '操作', width: 200 },
];
const handledCols = [
  { colKey: 'defName', title: '流程', width: 160 },
  { colKey: 'nodeName', title: '节点', width: 120 },
  { colKey: 'status', title: '结果', width: 90 },
  { colKey: 'handledAt', title: '处理时间', width: 170, cell: (_h: any, { row }: any) => row.handledAt ? new Date(row.handledAt).toLocaleString() : '-' },
  { colKey: 'handledOp', title: '操作', width: 80 },
];
async function load() {
  loading.value = true;
  try { const r = await apiGet<any>(`/workflow/tasks/pending?page=${pagination.current}&pageSize=${pagination.pageSize}`); items.value = r.items || []; pagination.total = r.total || 0; }
  catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); } finally { loading.value = false; }
}
async function loadHandled() {
  loading.value = true;
  try { const r = await apiGet<any>(`/workflow/tasks/handled?page=${pagination.current}&pageSize=${pagination.pageSize}`); items.value = r.items || []; pagination.total = r.total || 0; }
  catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); } finally { loading.value = false; }
}
function onPageChange(pi: any) { pagination.current = pi.current; tab.value === 'pending' ? load() : loadHandled(); }
async function approve(taskId: string) {
  try { await apiPost(`/workflow/tasks/${taskId}/approve`, {}); MessagePlugin.success('已通过'); load(); } catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); }
}
async function reject(taskId: string) {
  try { await apiPost(`/workflow/tasks/${taskId}/reject`, {}); MessagePlugin.success('已驳回'); load(); } catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); }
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
.tab-bar { display: flex; gap: 4px; margin-bottom: 16px; }
.tab-btn { padding: 8px 20px; border: 1px solid var(--border-color, #e5e7eb); background: var(--bg-container, #fff); border-radius: 8px; cursor: pointer; font-size: 13px; color: var(--text-secondary, #6b7280); transition: all 0.15s; }
.tab-btn.active { background: var(--admin-primary-color, #0052d9); color: #fff; border-color: var(--admin-primary-color, #0052d9); }
.table-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 4px; overflow: hidden; }
</style>
