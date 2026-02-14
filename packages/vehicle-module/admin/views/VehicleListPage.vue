<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/vehicles')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><List :size="24"/></div><div><h2 class="header-title">车辆列表</h2><p class="header-desc">车辆管理 · 查看所有车辆</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新增车辆</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #status="{row}"><t-tag :theme="sTheme(row.status)" variant="light" size="small">{{sText(row.status)}}</t-tag></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑车辆':'新增车辆'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="车牌号"><t-input v-model="form.plateNumber" placeholder="如：京A12345"/></t-form-item><t-form-item label="品牌"><t-input v-model="form.brand" placeholder="如：丰田"/></t-form-item><t-form-item label="型号"><t-input v-model="form.modelName" placeholder="如：凯美瑞"/></t-form-item><t-form-item label="座位数"><t-input-number v-model="form.seats" :min="2" :max="60"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="AVAILABLE" label="可用"/><t-option value="IN_USE" label="使用中"/><t-option value="MAINTENANCE" label="维修中"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, List } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const show=ref(false);const saving=ref(false);const ed=ref<any>(null);
const form=reactive({plateNumber:'',brand:'',modelName:'',seats:5,status:'AVAILABLE'});
const cols=[{colKey:'plateNumber',title:'车牌号',width:120},{colKey:'brand',title:'品牌',width:100},{colKey:'modelName',title:'型号',width:100},{colKey:'seats',title:'座位',width:60},{colKey:'status',title:'状态',width:90},{colKey:'actions',title:'操作',width:130}];
function sTheme(s:string){const m:any={AVAILABLE:'success',IN_USE:'primary',MAINTENANCE:'warning'};return m[s]||'default';}
function sText(s:string){const m:any={AVAILABLE:'可用',IN_USE:'使用中',MAINTENANCE:'维修中'};return m[s]||s;}
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{plateNumber:r.plateNumber,brand:r.brand||'',modelName:r.modelName||'',seats:r.seats||5,status:r.status||'AVAILABLE'});else Object.assign(form,{plateNumber:'',brand:'',modelName:'',seats:5,status:'AVAILABLE'});show.value=true;}
async function save(){if(!form.plateNumber){MessagePlugin.warning('车牌号必填');return;}saving.value=true;try{if(ed.value){await apiPut(`/vehicles/${ed.value.id}`,{...form});}else{await apiPost('/vehicles',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/vehicles/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{list.value=await apiGet<any[]>('/vehicles');}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
