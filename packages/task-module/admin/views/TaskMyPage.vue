<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/tasks')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><User :size="24"/></div><div><h2 class="header-title">我的任务</h2><p class="header-desc">任务协作 · 分配给我的任务</p></div></div></div>
    <div class="filter-bar"><t-select v-model="state" placeholder="状态" clearable style="width:130px" @change="load"><t-option value="TODO" label="待办"/><t-option value="IN_PROGRESS" label="进行中"/><t-option value="DONE" label="已完成"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #state="{row}"><t-tag :theme="row.state==='DONE'?'success':row.state==='IN_PROGRESS'?'primary':'default'" variant="light" size="small">{{sText(row.state)}}</t-tag></template>
        <template #priority="{row}"><t-tag :theme="row.priority==='HIGH'?'danger':row.priority==='MEDIUM'?'warning':'default'" variant="light" size="small">{{row.priority}}</t-tag></template>
        <template #boardName="{row}">{{row.list?.board?.name||'-'}}</template>
        <template #actions="{row}"><t-button v-if="row.state!=='DONE'" theme="primary" variant="text" size="small" @click="complete(row.id)">完成</t-button></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPut } from '@product/admin-common';
import { ArrowLeft, User } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const state=ref('');
const cols=[{colKey:'title',title:'任务标题',ellipsis:true},{colKey:'boardName',title:'看板',width:120},{colKey:'priority',title:'优先级',width:80},{colKey:'state',title:'状态',width:90},{colKey:'actions',title:'操作',width:80}];
function sText(s:string){const m:any={TODO:'待办',IN_PROGRESS:'进行中',DONE:'已完成'};return m[s]||s;}
async function complete(id:string){try{await apiPut(`/tasks/items/${id}`,{state:'DONE'});MessagePlugin.success('已完成');load();}catch(e:any){MessagePlugin.error(e?.message||'操作失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/tasks/mine',{params:{state:state.value||undefined,page:page.value,pageSize}});list.value=r.items||r;total.value=r.total||0;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
