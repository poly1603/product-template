<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/visitor')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><LogIn :size="24"/></div><div><h2 class="header-title">到访记录</h2><p class="header-desc">访客管理 · 签到签退历史</p></div></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #visitorName="{row}">{{row.registration?.visitorName||'-'}}</template>
        <template #visitorCompany="{row}">{{row.registration?.visitorCompany||'-'}}</template>
        <template #checkInAt="{row}">{{row.checkInAt?new Date(row.checkInAt).toLocaleString():'—'}}</template>
        <template #checkOutAt="{row}">{{row.checkOutAt?new Date(row.checkOutAt).toLocaleString():'—'}}</template>
        <template #actions="{row}"><t-button v-if="row.checkInAt&&!row.checkOutAt" theme="warning" variant="text" size="small" @click="checkOut(row.id)">签退</t-button><span v-else style="color:var(--text-secondary,#6b7280);font-size:12px">已完成</span></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, LogIn } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;
const cols=[{colKey:'visitorName',title:'访客',width:100},{colKey:'visitorCompany',title:'公司',ellipsis:true},{colKey:'badge',title:'访客证',width:90},{colKey:'actualGate',title:'通道',width:80},{colKey:'checkInAt',title:'签到时间',width:160},{colKey:'checkOutAt',title:'签退时间',width:160},{colKey:'actions',title:'操作',width:80}];
async function checkOut(id:string){try{await apiPost(`/visitor/records/${id}/checkout`,{});MessagePlugin.success('签退成功');load();}catch(e:any){MessagePlugin.error(e?.message||'签退失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/visitor/records',{params:{page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
