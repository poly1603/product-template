<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #fef3c7; color: #d97706;"><ClipboardCheckIcon :size="24" /></div>
        <div><h2 class="header-title">待我审批</h2><p class="header-desc">审核下属提交的各类申请</p></div>
      </div>
    </div>

    <t-loading :loading="loading">
      <div v-if="items.length === 0" class="empty-state">
        <ClipboardCheckIcon :size="48" class="empty-icon" />
        <p>暂无待审批的申请</p>
      </div>
      <div v-else class="pending-list">
        <div v-for="item in items" :key="`${item.type}-${item.id}`" class="pending-card">
          <div class="card-top">
            <t-tag :theme="typeTheme(item.type)" variant="light" size="small">{{ typeLabel(item.type) }}</t-tag>
            <span class="card-time">{{ formatDateTime(item.createdAt) }}</span>
          </div>
          <div v-if="item.detail" class="card-body">
            <div class="card-info">
              <span v-if="item.detail.startTime" class="info-chip">{{ formatDateTime(item.detail.startTime) }} ~ {{ formatDateTime(item.detail.endTime) }}</span>
              <span v-if="item.detail.duration" class="info-chip">{{ item.detail.duration }}小时</span>
              <span v-if="item.detail.hireDate" class="info-chip">入职 {{ formatDateTime(item.detail.hireDate) }}</span>
              <span v-if="item.detail.applyDate" class="info-chip">离职 {{ formatDateTime(item.detail.expectedLastDay) }}</span>
              <span v-if="item.detail.destination" class="info-chip">{{ item.detail.destination }}</span>
            </div>
            <p v-if="item.detail.reason" class="card-reason">{{ item.detail.reason }}</p>
            <p v-if="item.detail.purpose" class="card-reason">{{ item.detail.purpose }}</p>
            <p v-if="item.detail.selfEvaluation" class="card-reason">{{ item.detail.selfEvaluation }}</p>
          </div>
          <div class="card-actions">
            <t-input v-model="item._comment" placeholder="审批意见（可选）" size="small" style="flex: 1; max-width: 280px" />
            <t-button theme="success" size="small" :loading="item._loading" @click="approve(item)">通过</t-button>
            <t-popconfirm content="确定驳回该申请？" @confirm="reject(item)">
              <t-button theme="danger" variant="outline" size="small" :loading="item._loading">驳回</t-button>
            </t-popconfirm>
          </div>
        </div>
      </div>
    </t-loading>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ClipboardCheck, ArrowLeft } from 'lucide-vue-next';
const ClipboardCheckIcon = ClipboardCheck;
const ArrowLeftIcon = ArrowLeft;

const loading = ref(false);
const items = ref<any[]>([]);
const detailApiMap: Record<string, string> = {
  LEAVE: '/hr/leave', OVERTIME: '/hr/overtime', COMP_LEAVE: '/hr/comp-leave',
  BUSINESS_TRIP: '/hr/business-trip', GOING_OUT: '/hr/going-out',
  CONFIRMATION: '/hr/confirmation', RESIGNATION: '/hr/resignation',
};

async function loadPending() {
  loading.value = true;
  try {
    const list = await apiGet<any[]>('/hr/approvals/pending');
    const enriched = await Promise.all((list || []).map(async (item: any) => {
      let detail = null;
      try { const api = detailApiMap[item.type]; if (api) detail = await apiGet<any>(`${api}/${item.id}`); } catch {}
      return { ...item, detail, _comment: '', _loading: false };
    }));
    items.value = enriched;
  } catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); }
  finally { loading.value = false; }
}
async function approve(item: any) {
  item._loading = true;
  try { await apiPost(`/hr/approvals/${item.type}/${item.id}/approve`, { comment: item._comment || undefined }); MessagePlugin.success('已通过'); items.value = items.value.filter(i => !(i.type === item.type && i.id === item.id)); }
  catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); } finally { item._loading = false; }
}
async function reject(item: any) {
  item._loading = true;
  try { await apiPost(`/hr/approvals/${item.type}/${item.id}/reject`, { comment: item._comment || undefined }); MessagePlugin.success('已驳回'); items.value = items.value.filter(i => !(i.type === item.type && i.id === item.id)); }
  catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); } finally { item._loading = false; }
}
function typeLabel(t: string) { return ({ LEAVE: '请假', OVERTIME: '加班', COMP_LEAVE: '调休', BUSINESS_TRIP: '出差', GOING_OUT: '外出', CONFIRMATION: '转正', RESIGNATION: '离职' } as any)[t] || t; }
function typeTheme(t: string) { return ({ LEAVE: 'primary', OVERTIME: 'success', COMP_LEAVE: 'warning', BUSINESS_TRIP: 'danger', GOING_OUT: 'default', CONFIRMATION: 'primary', RESIGNATION: 'danger' } as any)[t] || 'default'; }
function formatDateTime(s: string) { if (!s) return '-'; return new Date(s).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
onMounted(() => loadPending());
</script>

<style scoped>
.hr-page { max-width: 960px; margin: 0 auto; }
.page-header { margin-bottom: 24px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.empty-state { text-align: center; padding: 64px 24px; background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); }
.empty-icon { color: var(--text-secondary, #6b7280); opacity: 0.25; margin-bottom: 12px; }
.empty-state p { color: var(--text-secondary, #6b7280); font-size: 14px; margin: 0; }
.pending-list { display: flex; flex-direction: column; gap: 14px; }
.pending-card { background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 14px; padding: 18px 20px; transition: border-color 0.2s, box-shadow 0.2s; }
.pending-card:hover { border-color: var(--admin-primary-color, #0052d9); box-shadow: 0 2px 12px rgba(0,0,0,0.05); }
.card-top { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
.card-time { font-size: 12px; color: var(--text-secondary, #6b7280); margin-left: auto; }
.card-body { margin-bottom: 14px; }
.card-info { display: flex; flex-wrap: wrap; gap: 8px; }
.info-chip { display: inline-block; font-size: 13px; padding: 2px 10px; background: var(--td-bg-color-secondarycontainer, #f4f4f5); border-radius: 6px; color: var(--text-primary, #1f2937); }
.card-reason { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 8px 0 0; line-height: 1.5; }
.card-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
:deep(.t-tag) { border-radius: 6px; }
</style>
