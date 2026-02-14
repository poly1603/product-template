<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#fdf4ff;color:#a855f7"><BarChart3 :size="24"/></div><div><h2 class="header-title">报表中心</h2><p class="header-desc">数据报表生成与查看</p></div></div></div>
    <div class="card-grid">
      <div class="action-card" @click="$router.push('/reports/list')"><div class="action-icon" style="background:#dbeafe;color:#2563eb"><List :size="20"/></div><div class="action-label">报表列表</div><div class="action-desc">查看所有报表</div></div>
    </div>
    <div class="stat-grid">
      <div class="stat-card"><div class="stat-val">{{stats.total||0}}</div><div class="stat-label">报表总数</div></div>
      <div class="stat-card"><div class="stat-val">{{stats.generated||0}}</div><div class="stat-label">已生成</div></div>
      <div class="stat-card"><div class="stat-val">{{stats.pending||0}}</div><div class="stat-label">待生成</div></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { BarChart3, List } from 'lucide-vue-next';
const stats=ref<any>({});
onMounted(async()=>{try{stats.value=await apiGet<any>('/reports/stats');}catch{stats.value={total:0,generated:0,pending:0};}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin-bottom:20px}.action-card{padding:18px;border-radius:14px;background:var(--bg-container,#fff);border:1px solid var(--border-color,#e5e7eb);cursor:pointer;transition:all .2s}.action-card:hover{box-shadow:0 4px 16px rgba(0,0,0,.06);transform:translateY(-2px)}.action-icon{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;margin-bottom:10px}.action-label{font-size:14px;font-weight:600;color:var(--text-primary,#1f2937)}.action-desc{font-size:12px;color:var(--text-secondary,#6b7280);margin-top:2px}.stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.stat-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:18px;text-align:center}.stat-val{font-size:28px;font-weight:700;color:var(--text-primary,#1f2937)}.stat-label{font-size:13px;color:var(--text-secondary,#6b7280);margin-top:4px}</style>
