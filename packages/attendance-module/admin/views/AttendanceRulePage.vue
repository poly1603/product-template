<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/attendance')"><ArrowLeft :size="18"/> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background:#f3f4f6;color:#4b5563"><Settings :size="24"/></div>
        <div><h2 class="header-title">考勤规则</h2><p class="header-desc">考勤管理 · 配置打卡时间和规则</p></div>
        <div style="flex:1"></div>
        <t-button theme="primary" @click="openDialog()">新增规则</t-button>
      </div>
    </div>
    <div class="table-card">
      <t-table :data="list" :columns="columns" :loading="loading" row-key="id" stripe hover>
        <template #isDefault="{row}"><t-tag v-if="row.isDefault" theme="primary" variant="light" size="small">默认</t-tag></template>
        <template #isEnabled="{row}"><t-switch :value="row.isEnabled" size="small" @change="toggle(row)"/></template>
        <template #actions="{row}">
          <t-space size="small">
            <t-button theme="primary" variant="text" size="small" @click="openDialog(row)">编辑</t-button>
            <t-popconfirm content="确定删除？" @confirm="remove(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </div>
    <t-dialog v-model:visible="show" :header="editing?'编辑规则':'新增规则'" width="500px" :confirm-btn="{content:editing?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="100px">
        <t-form-item label="名称"><t-input v-model="form.name" placeholder="如：标准班制"/></t-form-item>
        <t-form-item label="签到时间"><t-input v-model="form.checkInTime" placeholder="09:00"/></t-form-item>
        <t-form-item label="签退时间"><t-input v-model="form.checkOutTime" placeholder="18:00"/></t-form-item>
        <t-form-item label="迟到阈值(分)"><t-input-number v-model="form.lateThreshold" :min="0" style="width:120px"/></t-form-item>
        <t-form-item label="早退阈值(分)"><t-input-number v-model="form.earlyThreshold" :min="0" style="width:120px"/></t-form-item>
        <t-form-item label="设为默认"><t-switch v-model="form.isDefault"/></t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Settings } from 'lucide-vue-next';
const loading=ref(false); const list=ref<any[]>([]); const show=ref(false); const saving=ref(false); const editing=ref<any>(null);
const defForm=()=>({name:'',checkInTime:'09:00',checkOutTime:'18:00',lateThreshold:15,earlyThreshold:15,isDefault:false});
const form=reactive(defForm());
const columns=[
  {colKey:'name',title:'名称',width:150},{colKey:'checkInTime',title:'签到时间',width:100},{colKey:'checkOutTime',title:'签退时间',width:100},
  {colKey:'lateThreshold',title:'迟到阈值(分)',width:110},{colKey:'isDefault',title:'默认',width:80},{colKey:'isEnabled',title:'启用',width:80},
  {colKey:'actions',title:'操作',width:130},
];
function openDialog(row?:any){ editing.value=row||null; if(row)Object.assign(form,{name:row.name,checkInTime:row.checkInTime,checkOutTime:row.checkOutTime,lateThreshold:row.lateThreshold,earlyThreshold:row.earlyThreshold,isDefault:row.isDefault}); else Object.assign(form,defForm()); show.value=true; }
async function save(){ if(!form.name){MessagePlugin.warning('名称不能为空');return;} saving.value=true; try{ if(editing.value){await apiPut(`/attendance/rules/${editing.value.id}`,{...form});MessagePlugin.success('已保存');}else{await apiPost('/attendance/rules',{...form});MessagePlugin.success('创建成功');} show.value=false;load(); }catch(e:any){MessagePlugin.error(e?.message||'操作失败');}finally{saving.value=false;} }
async function toggle(row:any){ try{await apiPut(`/attendance/rules/${row.id}`,{isEnabled:!row.isEnabled});row.isEnabled=!row.isEnabled;}catch(e:any){MessagePlugin.error(e?.message||'操作失败');} }
async function remove(id:string){ try{await apiDelete(`/attendance/rules/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');} }
async function load(){ loading.value=true; try{list.value=await apiGet<any[]>('/attendance/rules');}catch{}finally{loading.value=false;} }
onMounted(()=>load());
</script>
<style scoped>
.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}
</style>
