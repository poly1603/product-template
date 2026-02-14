<template>
  <div class="hr-home">
    <!-- 顶部统计 -->
    <div class="hr-stats">
      <div class="stat-card stat-pending" @click="$router.push('/hr/pending')">
        <div class="stat-icon"><ClipboardCheckIcon /></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.pendingCount }}</div>
          <div class="stat-label">待审批</div>
        </div>
      </div>
      <div class="stat-card stat-leave" @click="$router.push('/hr/my-requests')">
        <div class="stat-icon"><ClipboardListIcon /></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.leaveCount }}</div>
          <div class="stat-label">今年已批假</div>
        </div>
      </div>
      <div class="stat-card stat-overtime" @click="$router.push('/hr/overtime/apply')">
        <div class="stat-icon"><ClockIcon /></div>
        <div class="stat-info">
          <div class="stat-value">{{ stats.overtimeCount }}</div>
          <div class="stat-label">今年加班</div>
        </div>
      </div>
    </div>

    <!-- 功能模块 -->
    <div v-for="group in moduleGroups" :key="group.title" class="hr-group">
      <div class="group-title">{{ group.title }}</div>
      <div class="group-grid">
        <div
          v-for="item in group.items"
          :key="item.path"
          class="portal-card"
          @click="$router.push(item.path)"
        >
          <div class="portal-icon" :style="{ background: item.bg, color: item.color }">
            <component :is="item.icon" :size="28" />
          </div>
          <div class="portal-label">{{ item.label }}</div>
          <div v-if="item.desc" class="portal-desc">{{ item.desc }}</div>
        </div>
      </div>
    </div>

    <!-- 假期余额 -->
    <div class="hr-group">
      <div class="group-title">我的假期余额</div>
      <t-loading :loading="balanceLoading">
        <div v-if="balances.length === 0" class="empty-hint">暂无余额数据</div>
        <div v-else class="balance-grid">
          <div v-for="b in balances" :key="b.id" class="balance-item">
            <div class="balance-name">{{ b.type?.name || '未知' }}</div>
            <div class="balance-bar">
              <div class="bar-used" :style="{ width: usedPercent(b) + '%' }"></div>
              <div class="bar-frozen" :style="{ width: frozenPercent(b) + '%' }"></div>
            </div>
            <div class="balance-detail">
              <span>总额 {{ formatHours(b.totalHours, b.type) }}</span>
              <span>已用 {{ formatHours(b.usedHours, b.type) }}</span>
              <span v-if="b.frozenHours > 0">冻结 {{ formatHours(b.frozenHours, b.type) }}</span>
              <span class="balance-remain">剩余 {{ formatHours(b.totalHours - b.usedHours - b.frozenHours, b.type) }}</span>
            </div>
          </div>
        </div>
      </t-loading>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import {
  ClipboardCheck, ClipboardList, CalendarOff, CalendarClock, Clock,
  MapPin, Plane, UserCheck, LogOut, Settings, Wallet, BarChart3,
} from 'lucide-vue-next';

const ClipboardCheckIcon = ClipboardCheck;
const ClipboardListIcon = ClipboardList;
const ClockIcon = Clock;

const moduleGroups = [
  {
    title: '审批中心',
    items: [
      { label: '待我审批', desc: '审批下属申请', path: '/hr/pending', icon: ClipboardCheck, bg: '#fef3c7', color: '#d97706' },
      { label: '我的申请', desc: '查看申请进度', path: '/hr/my-requests', icon: ClipboardList, bg: '#e0e7ff', color: '#4f46e5' },
    ],
  },
  {
    title: '假勤申请',
    items: [
      { label: '请假申请', desc: '年假/事假/病假', path: '/hr/leave/apply', icon: CalendarOff, bg: '#dbeafe', color: '#2563eb' },
      { label: '调休申请', desc: '使用加班调休', path: '/hr/comp-leave/apply', icon: CalendarClock, bg: '#d1fae5', color: '#059669' },
      { label: '加班申请', desc: '申报加班时长', path: '/hr/overtime/apply', icon: Clock, bg: '#fce7f3', color: '#db2777' },
      { label: '外出申请', desc: '办公期间外出', path: '/hr/going-out/apply', icon: MapPin, bg: '#fef9c3', color: '#ca8a04' },
      { label: '出差申请', desc: '出差行程报备', path: '/hr/business-trip/apply', icon: Plane, bg: '#e0f2fe', color: '#0284c7' },
    ],
  },
  {
    title: '人事办理',
    items: [
      { label: '转正申请', desc: '试用期满转正', path: '/hr/confirmation/apply', icon: UserCheck, bg: '#dcfce7', color: '#16a34a' },
      { label: '离职申请', desc: '提交离职流程', path: '/hr/resignation/apply', icon: LogOut, bg: '#fee2e2', color: '#dc2626' },
    ],
  },
  {
    title: '管理配置',
    items: [
      { label: '假期类型', desc: '配置假期规则', path: '/hr/leave-types', icon: Settings, bg: '#f3f4f6', color: '#4b5563' },
      { label: '余额管理', desc: '发放/调整余额', path: '/hr/balance', icon: Wallet, bg: '#fdf4ff', color: '#a855f7' },
      { label: '人事总览', desc: '统计数据看板', path: '/hr/dashboard', icon: BarChart3, bg: '#f0fdfa', color: '#0d9488' },
    ],
  },
];

const stats = reactive({ pendingCount: 0, leaveCount: 0, overtimeCount: 0 });
const balances = ref<any[]>([]);
const balanceLoading = ref(false);

function usedPercent(b: any) {
  return b.totalHours > 0 ? Math.min((b.usedHours / b.totalHours) * 100, 100) : 0;
}
function frozenPercent(b: any) {
  return b.totalHours > 0 ? Math.min((b.frozenHours / b.totalHours) * 100, 100) : 0;
}
function formatHours(hours: number, type?: any) {
  if (type?.unit === 'DAY' && type?.hoursPerDay) {
    const days = hours / type.hoursPerDay;
    return days % 1 === 0 ? `${days}天` : `${days.toFixed(1)}天`;
  }
  return hours % 1 === 0 ? `${hours}小时` : `${hours.toFixed(1)}小时`;
}

async function loadStats() {
  try { Object.assign(stats, await apiGet<any>('/hr/approvals/stats')); } catch {}
}
async function loadBalances() {
  balanceLoading.value = true;
  try { balances.value = await apiGet<any[]>('/hr/balance'); } catch {}
  finally { balanceLoading.value = false; }
}

onMounted(() => { loadStats(); loadBalances(); });
</script>

<style scoped>
.hr-home {
  max-width: 1200px;
  margin: 0 auto;
}

/* ── 统计卡片 ── */
.hr-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 28px;
}
.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px 24px;
  border-radius: 14px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  border: 1px solid var(--td-component-border, #e4e4e7);
  background: var(--td-bg-color-container, #fff);
}
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}
.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.stat-pending .stat-icon { background: #fef3c7; color: #d97706; }
.stat-leave .stat-icon { background: #dbeafe; color: #2563eb; }
.stat-overtime .stat-icon { background: #d1fae5; color: #059669; }
.stat-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
}
.stat-pending .stat-value { color: #d97706; }
.stat-leave .stat-value { color: #2563eb; }
.stat-overtime .stat-value { color: #059669; }
.stat-label {
  font-size: 13px;
  color: var(--td-text-color-placeholder, #a1a1aa);
  margin-top: 2px;
}

/* ── 功能模块分组 ── */
.hr-group {
  margin-bottom: 28px;
}
.group-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--td-text-color-primary, #18181b);
  margin-bottom: 14px;
  padding-left: 2px;
}
.group-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 14px;
}

/* ── Portal 卡片 ── */
.portal-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 18px;
  border-radius: 14px;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  border: 1px solid var(--td-component-border, #e4e4e7);
  background: var(--td-bg-color-container, #fff);
  text-align: center;
}
.portal-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
}
.portal-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
  transition: transform 0.2s;
}
.portal-card:hover .portal-icon {
  transform: scale(1.08);
}
.portal-label {
  font-size: 14px;
  font-weight: 600;
  color: var(--td-text-color-primary, #18181b);
  margin-bottom: 4px;
}
.portal-desc {
  font-size: 12px;
  color: var(--td-text-color-placeholder, #a1a1aa);
  line-height: 1.4;
}

/* ── 余额 ── */
.balance-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
}
.balance-item {
  padding: 14px 16px;
  border: 1px solid var(--td-component-border, #e4e4e7);
  border-radius: 10px;
  background: var(--td-bg-color-container, #fff);
}
.balance-name { font-weight: 600; margin-bottom: 8px; color: var(--td-text-color-primary, #18181b); }
.balance-bar { height: 8px; background: var(--td-bg-color-secondarycontainer, #f4f4f5); border-radius: 4px; display: flex; overflow: hidden; }
.bar-used { background: #2563eb; transition: width 0.3s; }
.bar-frozen { background: #f59e0b; transition: width 0.3s; }
.balance-detail { display: flex; gap: 12px; font-size: 12px; color: var(--td-text-color-placeholder, #a1a1aa); margin-top: 6px; flex-wrap: wrap; }
.balance-remain { color: #059669; font-weight: 500; }
.empty-hint { text-align: center; color: var(--td-text-color-placeholder, #a1a1aa); padding: 32px; }

/* ── 响应式 ── */
@media (max-width: 768px) {
  .hr-stats { grid-template-columns: 1fr; }
  .group-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 480px) {
  .group-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
