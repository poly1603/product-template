<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/seals')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#f3f4f6;color:#4b5563"><Clock :size="24"/></div><div><h2 class="header-title">用章申请记录</h2><p class="header-desc">印章管理 · 查看用章申请记录</p></div></div></div>
    <div class="filter-bar"><t-select v-model="status" placeholder="状态筛选" clearable style="width:140px" @change="load"><t-option value="PENDING" label="待审批"/><t-option value="APPROVED" label="已通过"/><t-option value="REJECTED" label="已驳回"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #sealName="{row}">{{row.seal?.name||'-'}}</template>
        <template #status="{row}"><t-tag :theme="sTheme(row.status)" variant="light" size="small">{{sText(row.status)}}</t-tag></template>
        <template #createdAt="{row}">{{new Date(row.createdAt).toLocaleDateString()}}</template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { ArrowLeft, Clock } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const status=ref('');
const cols=[{colKey:'sealName',title:'印章',width:130},{colKey:'purpose',title:'用途',ellipsis:true},{colKey:'documentName',title:'文件',width:150},{colKey:'copies',title:'份数',width:60},{colKey:'status',title:'状态',width:90},{colKey:'createdAt',title:'申请时间',width:120}];
function sTheme(s:string){const m:any={PENDING:'warning',APPROVED:'success',REJECTED:'danger'};return m[s]||'default';}
function sText(s:string){const m:any={PENDING:'待审批',APPROVED:'已通过',REJECTED:'已驳回'};return m[s]||s;}
async function load(){loading.value=true;try{const r=await apiGet<any>('/seals/applications',{params:{all:'true',status:status.value||undefined,page:page.value,pageSize}});list.value=r.items||r;total.value=r.total||0;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
