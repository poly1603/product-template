<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #eff6ff; color: #3b82f6;"><BarChart3Icon :size="24" /></div>
        <div><h2 class="header-title">数据看板</h2><p class="header-desc">人事模块数据概览与快捷入口</p></div>
      </div>
    </div>
    <div class="stat-row">
      <div class="stat-card pending"><div class="stat-icon"><ClipboardListIcon :size="22" /></div><div class="stat-body"><span class="stat-value">{{ stats.pending }}</span><span class="stat-label">待审批</span></div></div>
      <div class="stat-card leave"><div class="stat-icon"><CalendarOffIcon :size="22" /></div><div class="stat-body"><span class="stat-value">{{ stats.leaveToday }}</span><span class="stat-label">今日请假</span></div></div>
      <div class="stat-card overtime"><div class="stat-icon"><ClockIcon :size="22" /></div><div class="stat-body"><span class="stat-value">{{ stats.overtimeMonth }}</span><span class="stat-label">本月加班(h)</span></div></div>
      <div class="stat-card trip"><div class="stat-icon"><PlaneIcon :size="22" /></div><div class="stat-body"><span class="stat-value">{{ stats.tripMonth }}</span><span class="stat-label">本月出差</span></div></div>
    </div>
    <div class="section-title">快捷操作</div>
    <div class="quick-actions">
      <button class="action-btn" v-for="a in actions" :key="a.path" @click="$router.push(a.path)"><component :is="a.icon" :size="20" /><span>{{ a.label }}</span></button>
    </div>
    <div class="section-title">我的假期余额</div>
    <div class="balance-grid" v-if="balances.length">
      <div class="balance-item" v-for="b in balances" :key="b.id">
        <div class="balance-header"><span class="balance-name">{{ b.type?.name || '假期' }}</span><span class="balance-year">{{ b.year }}</span></div>
        <div class="balance-bar-wrap"><div class="balance-bar" :style="{ width: barPercent(b) + '%' }"></div></div>
        <div class="balance-nums"><span>已用 {{ b.usedHours }}h</span><span>总计 {{ b.totalHours }}h</span></div>
      </div>
    </div>
    <div v-else class="empty-hint">暂无假期余额数据</div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted, markRaw } from 'vue';
import { apiGet } from '@product/admin-common';
import { ArrowLeft, BarChart3, ClipboardList, CalendarOff, Clock, Plane, FilePlus, FileCheck, ListChecks, Settings } from 'lucide-vue-next';
const ArrowLeftIcon = ArrowLeft; const BarChart3Icon = BarChart3; const ClipboardListIcon = ClipboardList;
const CalendarOffIcon = CalendarOff; const ClockIcon = Clock; const PlaneIcon = Plane;
const stats = reactive({ pending: 0, leaveToday: 0, overtimeMonth: 0, tripMonth: 0 });
const balances = ref<any[]>([]);
const actions = [
  { label: '请假申请', path: '/hr/leave/apply', icon: markRaw(FilePlus) },
  { label: '加班申请', path: '/hr/overtime/apply', icon: markRaw(Clock) },
  { label: '出差申请', path: '/hr/trip/apply', icon: markRaw(Plane) },
  { label: '待审批', path: '/hr/approvals/pending', icon: markRaw(FileCheck) },
  { label: '我的申请', path: '/hr/approvals/mine', icon: markRaw(ListChecks) },
  { label: '假期类型', path: '/hr/leave-types', icon: markRaw(Settings) },
];
function barPercent(b: any) { return b.totalHours > 0 ? Math.min(100, (b.usedHours / b.totalHours) * 100) : 0; }
async function loadStats() {
  try { const s = await apiGet<any>('/hr/dashboard/stats'); Object.assign(stats, s); } catch {}
}
async function loadBalances() {
  try { balances.value = await apiGet<any[]>('/hr/balance/mine'); } catch {}
}
onMounted(() => { loadStats(); loadBalances(); });
</script>
<style scoped>
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 24px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 28px; }
.stat-card { display: flex; align-items: center; gap: 14px; padding: 20px; border-radius: 14px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); transition: box-shadow 0.2s; }
.stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-card.pending .stat-icon { background: #fef3c7; color: #d97706; }
.stat-card.leave .stat-icon { background: #dbeafe; color: #3b82f6; }
.stat-card.overtime .stat-icon { background: #fce7f3; color: #ec4899; }
.stat-card.trip .stat-icon { background: #d1fae5; color: #059669; }
.stat-body { display: flex; flex-direction: column; }
.stat-value { font-size: 26px; font-weight: 700; color: var(--text-primary, #1f2937); line-height: 1.1; }
.stat-label { font-size: 12px; color: var(--text-secondary, #6b7280); margin-top: 2px; }
.section-title { font-size: 15px; font-weight: 600; color: var(--text-primary, #1f2937); margin-bottom: 12px; }
.quick-actions { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 28px; }
.action-btn { display: flex; align-items: center; gap: 6px; padding: 10px 18px; border-radius: 10px; border: 1px solid var(--border-color, #e5e7eb); background: var(--bg-container, #fff); color: var(--text-primary, #1f2937); cursor: pointer; font-size: 13px; transition: all 0.15s; }
.action-btn:hover { border-color: var(--admin-primary-color, #0052d9); color: var(--admin-primary-color, #0052d9); box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
.balance-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }
.balance-item { padding: 16px; border-radius: 12px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); }
.balance-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
.balance-name { font-size: 14px; font-weight: 600; color: var(--text-primary, #1f2937); }
.balance-year { font-size: 12px; color: var(--text-secondary, #6b7280); }
.balance-bar-wrap { height: 8px; border-radius: 4px; background: var(--td-bg-color-secondarycontainer, #f3f4f6); overflow: hidden; margin-bottom: 8px; }
.balance-bar { height: 100%; border-radius: 4px; background: linear-gradient(90deg, #3b82f6, #6366f1); transition: width 0.4s ease; }
.balance-nums { display: flex; justify-content: space-between; font-size: 12px; color: var(--text-secondary, #6b7280); }
.empty-hint { text-align: center; padding: 40px; color: var(--text-secondary, #6b7280); font-size: 13px; }
@media (max-width: 768px) { .stat-row { grid-template-columns: repeat(2, 1fr); } }
</style>
