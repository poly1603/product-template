<template>
  <div class="hr-page">
    <div class="page-header">
      <div class="header-info">
        <div class="header-icon" style="background:#dcfce7;color:#16a34a"><ClockIcon :size="24"/></div>
        <div><h2 class="header-title">考勤管理</h2><p class="header-desc">打卡签到、考勤记录、规则配置</p></div>
        <div style="flex:1"></div>
        <t-button theme="primary" size="large" @click="doCheckIn" :loading="checking">签到打卡</t-button>
        <t-button variant="outline" size="large" @click="doCheckOut" :loading="checking" style="margin-left:8px">签退</t-button>
      </div>
    </div>
    <div class="stat-row">
      <div class="stat-card" @click="$router.push('/attendance/records')"><div class="stat-icon" style="background:#dbeafe;color:#2563eb"><CalendarIcon :size="20"/></div><div class="stat-body"><div class="stat-value">{{ stats.actualDays }}</div><div class="stat-label">本月出勤</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:#fef3c7;color:#d97706"><AlertIcon :size="20"/></div><div class="stat-body"><div class="stat-value">{{ stats.lateDays }}</div><div class="stat-label">迟到</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:#fee2e2;color:#dc2626"><XIcon :size="20"/></div><div class="stat-body"><div class="stat-value">{{ stats.absentDays }}</div><div class="stat-label">缺勤</div></div></div>
      <div class="stat-card"><div class="stat-icon" style="background:#dcfce7;color:#16a34a"><CheckIcon :size="20"/></div><div class="stat-body"><div class="stat-value">{{ stats.workDays }}</div><div class="stat-label">应出勤</div></div></div>
    </div>
    <div class="section-title">功能入口</div>
    <div class="card-grid">
      <div class="action-card" @click="$router.push('/attendance/records')"><div class="action-icon" style="background:#dbeafe;color:#2563eb"><ListIcon :size="20"/></div><div class="action-label">打卡记录</div><div class="action-desc">查看每日签到签退</div></div>
      <div class="action-card" @click="$router.push('/attendance/stats')"><div class="action-icon" style="background:#fdf4ff;color:#a855f7"><BarChartIcon :size="20"/></div><div class="action-label">考勤统计</div><div class="action-desc">月度考勤汇总</div></div>
      <div class="action-card" @click="$router.push('/attendance/rules')"><div class="action-icon" style="background:#f3f4f6;color:#4b5563"><SettingsIcon :size="20"/></div><div class="action-label">考勤规则</div><div class="action-desc">配置打卡规则</div></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { Clock, Calendar, AlertTriangle, X, Check, List, BarChart3, Settings } from 'lucide-vue-next';
const ClockIcon = Clock; const CalendarIcon = Calendar; const AlertIcon = AlertTriangle; const XIcon = X; const CheckIcon = Check; const ListIcon = List; const BarChartIcon = BarChart3; const SettingsIcon = Settings;
const checking = ref(false);
const stats = reactive({ workDays: 0, actualDays: 0, lateDays: 0, absentDays: 0 });
async function doCheckIn() { checking.value = true; try { await apiPost('/attendance/check-in', {}); MessagePlugin.success('签到成功'); } catch(e:any) { MessagePlugin.error(e?.message||'签到失败'); } finally { checking.value = false; } }
async function doCheckOut() { checking.value = true; try { await apiPost('/attendance/check-out', {}); MessagePlugin.success('签退成功'); } catch(e:any) { MessagePlugin.error(e?.message||'签退失败'); } finally { checking.value = false; } }
onMounted(async () => { try { Object.assign(stats, await apiGet<any>('/attendance/stats')); } catch {} });
</script>
<style scoped>
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.stat-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 16px; margin-bottom: 24px; }
.stat-card { display: flex; align-items: center; gap: 14px; padding: 20px; border-radius: 14px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); cursor: pointer; transition: box-shadow 0.2s; }
.stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-body { display: flex; flex-direction: column; }
.stat-value { font-size: 24px; font-weight: 700; color: var(--text-primary, #1f2937); line-height: 1.1; }
.stat-label { font-size: 12px; color: var(--text-secondary, #6b7280); margin-top: 2px; }
.section-title { font-size: 15px; font-weight: 600; color: var(--text-primary, #1f2937); margin-bottom: 14px; }
.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 14px; }
.action-card { padding: 18px; border-radius: 14px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); cursor: pointer; transition: all 0.2s; }
.action-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); transform: translateY(-2px); }
.action-icon { width: 40px; height: 40px; border-radius: 10px; display: flex; align-items: center; justify-content: center; margin-bottom: 10px; }
.action-label { font-size: 14px; font-weight: 600; color: var(--text-primary, #1f2937); }
.action-desc { font-size: 12px; color: var(--text-secondary, #6b7280); margin-top: 2px; }
</style>
