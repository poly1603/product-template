<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/addressbook')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><Building :size="24"/></div><div><h2 class="header-title">联系人总览</h2><p class="header-desc">通讯录 · 按分组查看联系人</p></div></div></div>
    <div class="filter-bar"><t-select v-model="groupId" placeholder="选择分组" clearable style="width:200px" @change="load"><t-option v-for="g in groups" :key="g.id" :value="g.id" :label="g.name"/></t-select><t-input v-model="kw" placeholder="搜索姓名/公司..." style="width:200px" @enter="load"/><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #actions="{row}"><t-button theme="primary" variant="text" size="small" @click="detail(row)">详情</t-button></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" header="联系人详情" width="400px" :footer="false">
      <div v-if="cur"><p><strong>姓名：</strong>{{cur.name}}</p><p><strong>公司：</strong>{{cur.company||'—'}}</p><p><strong>电话：</strong>{{cur.phone||'—'}}</p><p><strong>邮箱：</strong>{{cur.email||'—'}}</p><p><strong>地址：</strong>{{cur.address||'—'}}</p><p v-if="cur.remark"><strong>备注：</strong>{{cur.remark}}</p></div>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { ArrowLeft, Building } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const groupId=ref('');const groups=ref<any[]>([]);
const show=ref(false);const cur=ref<any>(null);
const cols=[{colKey:'name',title:'姓名',width:120},{colKey:'company',title:'公司',width:150},{colKey:'phone',title:'电话',width:140},{colKey:'email',title:'邮箱',ellipsis:true},{colKey:'actions',title:'操作',width:80}];
function detail(r:any){cur.value=r;show.value=true;}
async function load(){loading.value=true;try{const r=await apiGet<any>('/addressbook/contacts',{params:{keyword:kw.value||undefined,groupId:groupId.value||undefined,page:page.value,pageSize}});list.value=r.items||r;total.value=r.total||0;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{groups.value=await apiGet<any[]>('/addressbook/groups');}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
