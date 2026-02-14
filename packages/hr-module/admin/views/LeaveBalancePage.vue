<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #fdf4ff; color: #a855f7;"><WalletIcon :size="24" /></div>
        <div><h2 class="header-title">余额管理</h2><p class="header-desc">查看和管理员工假期余额</p></div>
      </div>
    </div>
    <div class="filter-bar">
      <t-select v-model="filterYear" size="small" style="width: 100px" @change="loadBalances"><t-option v-for="y in years" :key="y" :value="y" :label="y + '年'" /></t-select>
      <t-select v-model="filterTypeId" placeholder="假期类型" clearable size="small" style="width: 140px" @change="loadBalances"><t-option v-for="t in leaveTypes" :key="t.id" :value="t.id" :label="t.name" /></t-select>
      <t-input v-model="search" placeholder="搜索员工..." clearable size="small" style="width: 180px" @enter="loadBalances" @clear="loadBalances" />
      <div style="flex:1"></div>
      <t-button variant="outline" size="small" @click="showInitDialog = true">单人初始化</t-button>
      <t-button theme="primary" size="small" @click="showBatchDialog = true">批量发放</t-button>
    </div>
    <div class="table-card">
      <t-table :data="balances" :columns="columns" :loading="loading" :pagination="pagination" row-key="id" stripe hover @page-change="onPageChange">
        <template #typeName="{ row }"><t-tag variant="light" size="small">{{ row.type?.name || '-' }}</t-tag></template>
        <template #available="{ row }"><span class="available">{{ (row.totalHours - row.usedHours - row.frozenHours).toFixed(1) }}h</span></template>
        <template #frozenHours="{ row }"><span :class="{ 'has-frozen': row.frozenHours > 0 }">{{ row.frozenHours }}h</span></template>
      </t-table>
    </div>
    <t-dialog v-model:visible="showInitDialog" header="初始化余额" width="480px" :confirm-btn="{ content: '确认', theme: 'primary', loading: initSaving }" @confirm="doInit">
      <t-form :data="initForm" label-width="100px">
        <t-form-item label="员工ID"><t-input v-model="initForm.userId" placeholder="输入员工用户ID" /></t-form-item>
        <t-form-item label="假期类型"><t-select v-model="initForm.typeId" placeholder="选择类型"><t-option v-for="t in leaveTypes" :key="t.id" :value="t.id" :label="t.name" /></t-select></t-form-item>
        <t-form-item label="年度"><t-input-number v-model="initForm.year" :min="2020" :max="2030" style="width: 120px" /></t-form-item>
        <t-form-item label="总额(小时)"><t-input-number v-model="initForm.totalHours" :min="0" style="width: 120px" /></t-form-item>
        <t-form-item label="备注"><t-input v-model="initForm.memo" placeholder="可选" /></t-form-item>
      </t-form>
    </t-dialog>
    <t-dialog v-model:visible="showBatchDialog" header="批量发放余额" width="480px" :confirm-btn="{ content: '发放', theme: 'primary', loading: batchSaving }" @confirm="doBatchGrant">
      <t-form :data="batchForm" label-width="100px">
        <t-form-item label="假期类型"><t-select v-model="batchForm.typeId" placeholder="选择类型"><t-option v-for="t in leaveTypes" :key="t.id" :value="t.id" :label="t.name" /></t-select></t-form-item>
        <t-form-item label="年度"><t-input-number v-model="batchForm.year" :min="2020" :max="2030" style="width: 120px" /></t-form-item>
        <t-form-item label="发放范围"><t-radio-group v-model="batchForm.scope"><t-radio value="ALL">全体员工</t-radio><t-radio value="ORG">按组织</t-radio></t-radio-group></t-form-item>
        <t-form-item v-if="batchForm.scope === 'ORG'" label="组织ID"><t-input v-model="batchForm.organizationId" placeholder="输入组织ID" /></t-form-item>
        <t-form-item label="额度(小时)"><t-input-number v-model="batchForm.hours" :min="0" style="width: 120px" /><span class="form-hint">留空则使用类型默认额度</span></t-form-item>
        <t-form-item label="备注"><t-input v-model="batchForm.memo" placeholder="可选" /></t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { Wallet, ArrowLeft } from 'lucide-vue-next';
const WalletIcon = Wallet; const ArrowLeftIcon = ArrowLeft;
const loading = ref(false); const balances = ref<any[]>([]); const leaveTypes = ref<any[]>([]);
const currentYear = new Date().getFullYear(); const filterYear = ref(currentYear); const filterTypeId = ref(''); const search = ref('');
const years = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
const pagination = reactive({ current: 1, pageSize: 20, total: 0, showPageSize: false });
const columns = [
  { colKey: 'userId', title: '员工ID', width: 200, ellipsis: true }, { colKey: 'typeName', title: '假期类型', width: 120 },
  { colKey: 'year', title: '年度', width: 70 }, { colKey: 'totalHours', title: '总额(h)', width: 90 },
  { colKey: 'usedHours', title: '已用(h)', width: 90 }, { colKey: 'frozenHours', title: '冻结(h)', width: 90 },
  { colKey: 'available', title: '可用(h)', width: 90 }, { colKey: 'memo', title: '备注', ellipsis: true },
];
const showInitDialog = ref(false); const initSaving = ref(false); const initForm = reactive({ userId: '', typeId: '', year: currentYear, totalHours: 0, memo: '' });
const showBatchDialog = ref(false); const batchSaving = ref(false); const batchForm = reactive({ typeId: '', year: currentYear, scope: 'ALL' as string, organizationId: '', hours: 0, memo: '' });
async function loadBalances() {
  loading.value = true;
  try { const p = new URLSearchParams(); p.set('year', String(filterYear.value)); p.set('page', String(pagination.current)); p.set('pageSize', String(pagination.pageSize)); if (filterTypeId.value) p.set('typeId', filterTypeId.value); if (search.value) p.set('search', search.value); const res = await apiGet<any>(`/hr/balance/all?${p.toString()}`); balances.value = res.items || []; pagination.total = res.total || 0; }
  catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); } finally { loading.value = false; }
}
function onPageChange(pi: any) { pagination.current = pi.current; pagination.pageSize = pi.pageSize; loadBalances(); }
async function doInit() {
  if (!initForm.userId || !initForm.typeId) { MessagePlugin.warning('请填写员工ID和假期类型'); return; }
  initSaving.value = true;
  try { await apiPost('/hr/balance/init', { userId: initForm.userId, typeId: initForm.typeId, year: initForm.year, totalHours: initForm.totalHours, memo: initForm.memo || undefined }); MessagePlugin.success('初始化成功'); showInitDialog.value = false; loadBalances(); }
  catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); } finally { initSaving.value = false; }
}
async function doBatchGrant() {
  if (!batchForm.typeId) { MessagePlugin.warning('请选择假期类型'); return; }
  batchSaving.value = true;
  try { await apiPost('/hr/balance/batch-grant', { typeId: batchForm.typeId, year: batchForm.year, scope: batchForm.scope, organizationId: batchForm.scope === 'ORG' ? batchForm.organizationId : undefined, hours: batchForm.hours || undefined, memo: batchForm.memo || undefined }); MessagePlugin.success('批量发放成功'); showBatchDialog.value = false; loadBalances(); }
  catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); } finally { batchSaving.value = false; }
}
async function loadLeaveTypes() { try { leaveTypes.value = await apiGet<any[]>('/hr/leave-types'); } catch {} }
onMounted(() => { loadLeaveTypes(); loadBalances(); });
</script>
<style scoped>
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.filter-bar { display: flex; align-items: center; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; padding: 14px 18px; background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); }
.table-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 4px; overflow: hidden; }
.available { color: #059669; font-weight: 600; }
.has-frozen { color: #f59e0b; }
.form-hint { margin-left: 8px; font-size: 12px; color: var(--text-secondary, #6b7280); }
:deep(.t-tag) { border-radius: 6px; }
</style>
