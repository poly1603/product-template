<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/attendance')"><ArrowLeft :size="18"/> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background:#fdf4ff;color:#a855f7"><BarChart3 :size="24"/></div>
        <div><h2 class="header-title">考勤统计</h2><p class="header-desc">考勤管理 · 月度考勤汇总数据</p></div>
      </div>
    </div>
    <t-loading :loading="loading">
      <div class="stat-row">
        <div class="stat-card"><div class="stat-icon" style="background:#dcfce7;color:#16a34a"><CheckCircle :size="20"/></div><div class="stat-body"><div class="stat-value">{{stats.workDays}}</div><div class="stat-label">应出勤天数</div></div></div>
        <div class="stat-card"><div class="stat-icon" style="background:#dbeafe;color:#2563eb"><Calendar :size="20"/></div><div class="stat-body"><div class="stat-value">{{stats.actualDays}}</div><div class="stat-label">实际出勤</div></div></div>
        <div class="stat-card"><div class="stat-icon" style="background:#fef3c7;color:#d97706"><Clock :size="20"/></div><div class="stat-body"><div class="stat-value">{{stats.lateDays}}</div><div class="stat-label">迟到天数</div></div></div>
        <div class="stat-card"><div class="stat-icon" style="background:#fce7f3;color:#db2777"><ArrowLeftCircle :size="20"/></div><div class="stat-body"><div class="stat-value">{{stats.earlyDays}}</div><div class="stat-label">早退天数</div></div></div>
        <div class="stat-card"><div class="stat-icon" style="background:#fee2e2;color:#dc2626"><XCircle :size="20"/></div><div class="stat-body"><div class="stat-value">{{stats.absentDays}}</div><div class="stat-label">缺勤天数</div></div></div>
        <div class="stat-card"><div class="stat-icon" style="background:#e0f2fe;color:#0284c7"><Plane :size="20"/></div><div class="stat-body"><div class="stat-value">{{stats.leaveDays}}</div><div class="stat-label">请假天数</div></div></div>
        <div class="stat-card"><div class="stat-icon" style="background:#d1fae5;color:#059669"><Timer :size="20"/></div><div class="stat-body"><div class="stat-value">{{stats.overtimeHours}}h</div><div class="stat-label">加班时长</div></div></div>
      </div>
    </t-loading>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { ArrowLeft, BarChart3, CheckCircle, Calendar, Clock, ArrowLeftCircle, XCircle, Plane, Timer } from 'lucide-vue-next';
const loading = ref(false);
const stats = reactive({ workDays:0, actualDays:0, lateDays:0, earlyDays:0, absentDays:0, leaveDays:0, overtimeHours:0 });
onMounted(async()=>{ loading.value=true; try{ Object.assign(stats, await apiGet<any>('/attendance/stats')); }catch{}finally{loading.value=false;} });
</script>
<style scoped>
.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.stat-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;margin-bottom:24px}.stat-card{display:flex;align-items:center;gap:14px;padding:20px;border-radius:14px;background:var(--bg-container,#fff);border:1px solid var(--border-color,#e5e7eb)}.stat-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center}.stat-body{display:flex;flex-direction:column}.stat-value{font-size:24px;font-weight:700;color:var(--text-primary,#1f2937);line-height:1.1}.stat-label{font-size:12px;color:var(--text-secondary,#6b7280);margin-top:2px}
</style>
