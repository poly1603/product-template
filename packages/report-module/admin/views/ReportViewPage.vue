<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/reports/list')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fdf4ff;color:#a855f7"><BarChart3 :size="24"/></div><div><h2 class="header-title">{{report.name||'报表详情'}}</h2><p class="header-desc">报表中心 · {{report.type||'查看报表'}}</p></div><div style="flex:1"></div><t-button theme="primary" :loading="generating" @click="generate">重新生成</t-button></div></div>
    <div class="info-cards">
      <div class="stat-card"><div class="stat-label">状态</div><div class="stat-val" style="font-size:16px"><t-tag :theme="report.status==='GENERATED'?'success':'warning'" variant="light">{{report.status==='GENERATED'?'已生成':'待生成'}}</t-tag></div></div>
      <div class="stat-card"><div class="stat-label">类型</div><div class="stat-val" style="font-size:16px">{{report.type||'—'}}</div></div>
      <div class="stat-card"><div class="stat-label">创建时间</div><div class="stat-val" style="font-size:16px">{{report.createdAt?new Date(report.createdAt).toLocaleDateString():'—'}}</div></div>
    </div>
    <div class="content-card" v-if="report.content">
      <h3>报表内容</h3>
      <pre style="white-space:pre-wrap;font-size:13px;color:var(--text-primary,#1f2937)">{{report.content}}</pre>
    </div>
    <div class="content-card" v-if="report.description">
      <h3>描述</h3>
      <p>{{report.description}}</p>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, BarChart3 } from 'lucide-vue-next';
const route=useRoute();const id=route.params.id as string;const report=ref<any>({});const generating=ref(false);
async function generate(){generating.value=true;try{await apiPost(`/reports/${id}/generate`);MessagePlugin.success('已生成');loadReport();}catch(e:any){MessagePlugin.error(e?.message||'生成失败');}finally{generating.value=false;}}
async function loadReport(){try{report.value=await apiGet<any>(`/reports/${id}`);}catch{}}
onMounted(()=>loadReport());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.info-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px}.stat-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:18px;text-align:center}.stat-val{font-size:28px;font-weight:700;color:var(--text-primary,#1f2937)}.stat-label{font-size:13px;color:var(--text-secondary,#6b7280);margin-bottom:8px}.content-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:20px;margin-bottom:16px}.content-card h3{font-size:15px;font-weight:600;margin:0 0 12px;color:var(--text-primary,#1f2937)}.content-card p{font-size:13px;color:var(--text-secondary,#6b7280);margin:0}</style>
