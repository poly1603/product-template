<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/meeting')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><CalendarDays :size="24"/></div><div><h2 class="header-title">我的会议</h2><p class="header-desc">会议管理 · 查看会议安排</p></div></div></div>
    <div class="filter-bar"><t-select v-model="status" placeholder="状态筛选" clearable style="width:140px" @change="load"><t-option value="CONFIRMED" label="已确认"/><t-option value="PENDING" label="待确认"/><t-option value="CANCELLED" label="已取消"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #roomName="{row}">{{row.room?.name||'-'}}</template>
        <template #status="{row}"><t-tag :theme="sTheme(row.status)" variant="light" size="small">{{sText(row.status)}}</t-tag></template>
        <template #startTime="{row}">{{new Date(row.startTime).toLocaleString()}}</template>
        <template #actions="{row}"><t-popconfirm v-if="row.status!=='CANCELLED'" content="确定取消？" @confirm="cancel(row.id)"><t-button theme="danger" variant="text" size="small">取消</t-button></t-popconfirm></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, CalendarDays } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const status=ref('');
const cols=[{colKey:'title',title:'会议主题',ellipsis:true},{colKey:'roomName',title:'会议室',width:120},{colKey:'startTime',title:'开始时间',width:170},{colKey:'status',title:'状态',width:90},{colKey:'actions',title:'操作',width:80}];
function sTheme(s:string){const m:any={PENDING:'warning',CONFIRMED:'success',CANCELLED:'default'};return m[s]||'default';}
function sText(s:string){const m:any={PENDING:'待确认',CONFIRMED:'已确认',CANCELLED:'已取消'};return m[s]||s;}
async function cancel(id:string){try{await apiPost(`/meeting/bookings/${id}/cancel`);MessagePlugin.success('已取消');load();}catch(e:any){MessagePlugin.error(e?.message||'取消失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/meeting/bookings',{params:{status:status.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
