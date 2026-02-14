<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/assets')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><ArrowLeftRight :size="24"/></div><div><h2 class="header-title">领用归还</h2><p class="header-desc">资产管理 · 资产领用与归还记录</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建领用</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #assetName="{row}">{{row.asset?.name||'-'}}</template>
        <template #type="{row}"><t-tag :theme="row.type==='ALLOCATE'?'primary':'success'" variant="light" size="small">{{row.type==='ALLOCATE'?'领用':'归还'}}</t-tag></template>
        <template #createdAt="{row}">{{new Date(row.createdAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-button v-if="row.type==='ALLOCATE'" theme="primary" variant="text" size="small" @click="returnAsset(row.id)">归还</t-button></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" header="新建领用" width="460px" :confirm-btn="{content:'确认领用',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="资产"><t-select v-model="form.assetId" placeholder="选择资产"><t-option v-for="a in assets" :key="a.id" :value="a.id" :label="`${a.name}(${a.code})`"/></t-select></t-form-item><t-form-item label="领用人ID"><t-input v-model="form.toUserId" placeholder="领用人用户ID"/></t-form-item><t-form-item label="备注"><t-input v-model="form.remark" placeholder="可选"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, ArrowLeftRight } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const assets=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const form=reactive({assetId:'',toUserId:'',remark:''});
const cols=[{colKey:'assetName',title:'资产名称',ellipsis:true},{colKey:'toUserId',title:'领用人',width:120},{colKey:'type',title:'类型',width:80},{colKey:'createdAt',title:'时间',width:120},{colKey:'actions',title:'操作',width:80}];
function openDlg(){Object.assign(form,{assetId:'',toUserId:'',remark:''});show.value=true;}
async function save(){if(!form.assetId||!form.toUserId){MessagePlugin.warning('请选择资产和填写领用人');return;}saving.value=true;try{await apiPost(`/assets/${form.assetId}/allocate`,{type:'ALLOCATE',toUserId:form.toUserId,remark:form.remark});MessagePlugin.success('领用成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function returnAsset(id:string){try{await apiPost(`/assets/allocations/${id}/return`);MessagePlugin.success('已归还');load();}catch(e:any){MessagePlugin.error(e?.message||'归还失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/assets/allocations',{params:{page:page.value,pageSize}});list.value=r.items||r;total.value=r.total||0;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{const r=await apiGet<any>('/assets',{params:{status:'IDLE',pageSize:200}});assets.value=r.items||[];}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
