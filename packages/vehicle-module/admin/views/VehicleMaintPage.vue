<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/vehicles')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><Wrench :size="24"/></div><div><h2 class="header-title">维保管理</h2><p class="header-desc">车辆管理 · 维修保养记录</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新增记录</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #vehiclePlate="{row}">{{row.vehicle?.plateNumber||'-'}}</template>
        <template #type="{row}"><t-tag :theme="row.type==='MAINTENANCE'?'warning':'primary'" variant="light" size="small">{{row.type==='MAINTENANCE'?'保养':'维修'}}</t-tag></template>
        <template #cost="{row}">¥{{row.cost?.toFixed(2)}}</template>
        <template #date="{row}">{{new Date(row.date).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑记录':'新增记录'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="车辆"><t-select v-model="form.vehicleId" placeholder="选择车辆"><t-option v-for="v in vehicles" :key="v.id" :value="v.id" :label="v.plateNumber"/></t-select></t-form-item><t-form-item label="类型"><t-select v-model="form.type"><t-option value="MAINTENANCE" label="保养"/><t-option value="REPAIR" label="维修"/></t-select></t-form-item><t-form-item label="日期"><t-input v-model="form.date" placeholder="2026-02-12"/></t-form-item><t-form-item label="费用"><t-input-number v-model="form.cost" :min="0" :decimal-places="2"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" placeholder="维保内容" :autosize="{minRows:2,maxRows:4}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Wrench } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const vehicles=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({vehicleId:'',type:'MAINTENANCE',date:'',cost:0,description:''});
const cols=[{colKey:'vehiclePlate',title:'车牌号',width:110},{colKey:'type',title:'类型',width:80},{colKey:'date',title:'日期',width:120},{colKey:'cost',title:'费用',width:100},{colKey:'description',title:'描述',ellipsis:true},{colKey:'actions',title:'操作',width:130}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{vehicleId:r.vehicleId||'',type:r.type||'MAINTENANCE',date:r.date?.slice(0,10)||'',cost:r.cost||0,description:r.description||''});else Object.assign(form,{vehicleId:'',type:'MAINTENANCE',date:'',cost:0,description:''});show.value=true;}
async function save(){if(!form.vehicleId||!form.date){MessagePlugin.warning('请选择车辆和日期');return;}saving.value=true;try{if(ed.value){await apiPut(`/vehicles/maintenance/${ed.value.id}`,{...form});}else{await apiPost('/vehicles/maintenance',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/vehicles/maintenance/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/vehicles/maintenance',{params:{page:page.value,pageSize}});list.value=r.items||r;total.value=r.total||0;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{vehicles.value=await apiGet<any[]>('/vehicles');}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
