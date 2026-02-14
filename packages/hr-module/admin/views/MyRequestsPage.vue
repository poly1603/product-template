<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #e0e7ff; color: #4f46e5;"><ClipboardListIcon :size="24" /></div>
        <div><h2 class="header-title">我的申请</h2><p class="header-desc">查看所有已提交的申请及进度</p></div>
      </div>
    </div>

    <div class="filter-bar">
      <t-select v-model="filterType" placeholder="申请类型" clearable size="small" style="width: 130px" @change="loadAll">
        <t-option v-for="t in typeOptions" :key="t.value" :value="t.value" :label="t.label" />
      </t-select>
      <t-select v-model="filterStatus" placeholder="状态" clearable size="small" style="width: 110px" @change="loadAll">
        <t-option value="PENDING" label="审批中" /><t-option value="APPROVED" label="已通过" />
        <t-option value="REJECTED" label="已驳回" /><t-option value="CANCELLED" label="已取消" />
      </t-select>
      <div style="flex:1"></div>
      <t-button theme="primary" size="small" @click="$router.push('/hr')">新建申请</t-button>
    </div>

    <div class="table-card">
      <t-table :data="requests" :columns="columns" :loading="loading" row-key="_key" stripe hover>
        <template #type="{ row }">
          <t-tag :theme="typeTheme(row._type)" variant="light" size="small">{{ typeLabel(row._type) }}</t-tag>
        </template>
        <template #time="{ row }">
          <span v-if="row.startTime" class="time-text">{{ fmtDT(row.startTime) }} ~ {{ fmtDT(row.endTime) }}</span>
          <span v-else-if="row.hireDate" class="time-text">入职 {{ fmtDT(row.hireDate) }} → {{ fmtDT(row.expectedDate) }}</span>
          <span v-else-if="row.applyDate" class="time-text">{{ fmtDT(row.applyDate) }} → {{ fmtDT(row.expectedLastDay) }}</span>
          <span v-else class="time-text">-</span>
        </template>
        <template #duration="{ row }">
          <span v-if="row.duration != null">{{ row.duration }}h</span>
          <span v-else-if="row.probationMonths != null">{{ row.probationMonths }}月</span>
          <span v-else>-</span>
        </template>
        <template #status="{ row }">
          <t-tag :theme="statusTheme(row.status)" variant="outline" size="small">{{ statusLabel(row.status) }}</t-tag>
        </template>
        <template #createdAt="{ row }"><span class="time-text">{{ fmtDT(row.createdAt) }}</span></template>
        <template #actions="{ row }">
          <t-space size="small">
            <t-button theme="primary" variant="text" size="small" @click="viewDetail(row)">详情</t-button>
            <t-popconfirm v-if="row.status === 'PENDING'" content="确定取消该申请？" @confirm="cancelRequest(row)">
              <t-button theme="danger" variant="text" size="small">取消</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </div>

    <t-drawer v-model:visible="showDetail" :header="detailTitle" size="500px" :footer="false">
      <div v-if="detail" class="detail-content">
        <div class="detail-row"><span class="detail-label">状态</span><t-tag :theme="statusTheme(detail.status)" variant="outline" size="small">{{ statusLabel(detail.status) }}</t-tag></div>
        <div v-if="detail.startTime" class="detail-row"><span class="detail-label">开始时间</span><span>{{ fmtDT(detail.startTime) }}</span></div>
        <div v-if="detail.endTime" class="detail-row"><span class="detail-label">结束时间</span><span>{{ fmtDT(detail.endTime) }}</span></div>
        <div v-if="detail.duration != null" class="detail-row"><span class="detail-label">时长</span><span>{{ detail.duration }}小时</span></div>
        <div v-if="detail.hireDate" class="detail-row"><span class="detail-label">入职日期</span><span>{{ fmtDT(detail.hireDate) }}</span></div>
        <div v-if="detail.expectedDate" class="detail-row"><span class="detail-label">转正日期</span><span>{{ fmtDT(detail.expectedDate) }}</span></div>
        <div v-if="detail.probationMonths" class="detail-row"><span class="detail-label">试用期</span><span>{{ detail.probationMonths }}个月</span></div>
        <div v-if="detail.selfEvaluation" class="detail-row"><span class="detail-label">自我评价</span><span>{{ detail.selfEvaluation }}</span></div>
        <div v-if="detail.applyDate" class="detail-row"><span class="detail-label">申请日期</span><span>{{ fmtDT(detail.applyDate) }}</span></div>
        <div v-if="detail.expectedLastDay" class="detail-row"><span class="detail-label">最后工作日</span><span>{{ fmtDT(detail.expectedLastDay) }}</span></div>
        <div v-if="detail.handoverPlan" class="detail-row"><span class="detail-label">交接方案</span><span>{{ detail.handoverPlan }}</span></div>
        <div v-if="detail.reason" class="detail-row"><span class="detail-label">事由</span><span>{{ detail.reason }}</span></div>
        <div v-if="detail.purpose" class="detail-row"><span class="detail-label">目的</span><span>{{ detail.purpose }}</span></div>
        <div v-if="detail.destination" class="detail-row"><span class="detail-label">目的地</span><span>{{ detail.destination }}</span></div>
        <t-divider>审批记录</t-divider>
        <div v-if="!detail.approvals?.length" class="empty-hint">暂无审批记录</div>
        <div v-else class="approval-list">
          <div v-for="a in detail.approvals" :key="a.id" class="approval-item">
            <t-tag :theme="a.action === 'APPROVE' ? 'success' : 'danger'" variant="light" size="small">{{ a.action === 'APPROVE' ? '通过' : '驳回' }}</t-tag>
            <span class="approval-level">第{{ a.level }}级</span>
            <span v-if="a.comment" class="approval-comment">{{ a.comment }}</span>
          </div>
        </div>
      </div>
    </t-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ClipboardList, ArrowLeft } from 'lucide-vue-next';
const ClipboardListIcon = ClipboardList;
const ArrowLeftIcon = ArrowLeft;

const loading = ref(false);
const requests = ref<any[]>([]);
const filterType = ref('');
const filterStatus = ref('');
const showDetail = ref(false);
const detail = ref<any>(null);
const detailTitle = ref('');

const typeOptions = [
  { value: 'LEAVE', label: '请假' }, { value: 'OVERTIME', label: '加班' }, { value: 'COMP_LEAVE', label: '调休' },
  { value: 'BUSINESS_TRIP', label: '出差' }, { value: 'GOING_OUT', label: '外出' },
  { value: 'CONFIRMATION', label: '转正' }, { value: 'RESIGNATION', label: '离职' },
];
const columns = [
  { colKey: 'type', title: '类型', width: 90 }, { colKey: 'time', title: '时间', width: 260 },
  { colKey: 'duration', title: '时长', width: 80 }, { colKey: 'status', title: '状态', width: 90 },
  { colKey: 'createdAt', title: '提交时间', width: 150 }, { colKey: 'actions', title: '操作', width: 120 },
];
const apiMap: Record<string, string> = {
  LEAVE: '/hr/leave/mine', OVERTIME: '/hr/overtime/mine', COMP_LEAVE: '/hr/comp-leave/mine',
  BUSINESS_TRIP: '/hr/business-trip/mine', GOING_OUT: '/hr/going-out/mine',
  CONFIRMATION: '/hr/confirmation/mine', RESIGNATION: '/hr/resignation/mine',
};
const detailApiMap: Record<string, string> = {
  LEAVE: '/hr/leave', OVERTIME: '/hr/overtime', COMP_LEAVE: '/hr/comp-leave',
  BUSINESS_TRIP: '/hr/business-trip', GOING_OUT: '/hr/going-out',
  CONFIRMATION: '/hr/confirmation', RESIGNATION: '/hr/resignation',
};

async function loadAll() {
  loading.value = true;
  const all: any[] = [];
  const types = filterType.value ? [filterType.value] : Object.keys(apiMap);
  try {
    const results = await Promise.all(types.map(async (type) => {
      const params = new URLSearchParams(); params.set('pageSize', '50');
      if (filterStatus.value) params.set('status', filterStatus.value);
      const res = await apiGet<any>(`${apiMap[type]}?${params.toString()}`);
      return (res.items || []).map((item: any) => ({ ...item, _type: type, _key: `${type}-${item.id}` }));
    }));
    for (const items of results) all.push(...items);
    all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    requests.value = all;
  } catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); }
  finally { loading.value = false; }
}
async function viewDetail(row: any) {
  try { detail.value = await apiGet<any>(`${detailApiMap[row._type]}/${row.id}`); detailTitle.value = `${typeLabel(row._type)}详情`; showDetail.value = true; }
  catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); }
}
async function cancelRequest(row: any) {
  try { await apiPost(`${detailApiMap[row._type]}/${row.id}/cancel`); MessagePlugin.success('已取消'); loadAll(); }
  catch (e: any) { MessagePlugin.error(e?.message || '取消失败'); }
}
function typeLabel(t: string) { return ({ LEAVE: '请假', OVERTIME: '加班', COMP_LEAVE: '调休', BUSINESS_TRIP: '出差', GOING_OUT: '外出', CONFIRMATION: '转正', RESIGNATION: '离职' } as any)[t] || t; }
function typeTheme(t: string) { return ({ LEAVE: 'primary', OVERTIME: 'success', COMP_LEAVE: 'warning', BUSINESS_TRIP: 'danger', GOING_OUT: 'default', CONFIRMATION: 'primary', RESIGNATION: 'danger' } as any)[t] || 'default'; }
function statusLabel(s: string) { return ({ PENDING: '审批中', APPROVED: '已通过', REJECTED: '已驳回', CANCELLED: '已取消' } as any)[s] || s; }
function statusTheme(s: string) { return ({ PENDING: 'warning', APPROVED: 'success', REJECTED: 'danger', CANCELLED: 'default' } as any)[s] || 'default'; }
function fmtDT(s: string) { if (!s) return '-'; return new Date(s).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
onMounted(() => loadAll());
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
.time-text { font-size: 13px; color: var(--text-secondary, #6b7280); }
.detail-content { display: flex; flex-direction: column; gap: 12px; }
.detail-row { display: flex; align-items: flex-start; gap: 12px; font-size: 14px; }
.detail-label { min-width: 70px; color: var(--text-secondary, #6b7280); font-size: 13px; flex-shrink: 0; }
.approval-list { display: flex; flex-direction: column; gap: 8px; }
.approval-item { display: flex; align-items: center; gap: 8px; font-size: 13px; }
.approval-level { color: var(--text-secondary, #6b7280); }
.approval-comment { color: var(--text-primary, #1f2937); }
.empty-hint { text-align: center; color: var(--text-secondary, #6b7280); padding: 16px; font-size: 13px; }
:deep(.t-tag) { border-radius: 6px; }
</style>
