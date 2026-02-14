<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/projects')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#f0fdf4;color:#16a34a"><Clock :size="24"/></div><div><h2 class="header-title">工时统计</h2><p class="header-desc">项目管理 · 工时记录与统计</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">记录工时</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #projectName="{row}">{{row.project?.name||'-'}}</template>
        <template #date="{row}">{{new Date(row.date).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑工时':'记录工时'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="项目"><t-select v-model="form.projectId" placeholder="选择项目"><t-option v-for="p in projects" :key="p.id" :value="p.id" :label="p.name"/></t-select></t-form-item><t-form-item label="日期"><t-input v-model="form.date" placeholder="2026-02-12"/></t-form-item><t-form-item label="工时(h)"><t-input-number v-model="form.hours" :min="0.5" :max="24" :step="0.5"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" placeholder="工作内容描述" :autosize="{minRows:2,maxRows:4}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Clock } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const projects=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({projectId:'',date:'',hours:8,description:''});
const cols=[{colKey:'projectName',title:'项目',width:150},{colKey:'date',title:'日期',width:120},{colKey:'hours',title:'工时(h)',width:90},{colKey:'description',title:'描述',ellipsis:true},{colKey:'actions',title:'操作',width:130}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{projectId:r.projectId||'',date:r.date?.slice(0,10)||'',hours:r.hours||8,description:r.description||''});else Object.assign(form,{projectId:'',date:'',hours:8,description:''});show.value=true;}
async function save(){if(!form.projectId||!form.date){MessagePlugin.warning('请选择项目和日期');return;}saving.value=true;try{if(ed.value){await apiPut(`/projects/work-logs/${ed.value.id}`,{date:form.date,hours:form.hours,description:form.description});}else{await apiPost(`/projects/${form.projectId}/work-logs`,{date:form.date,hours:form.hours,description:form.description});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/projects/work-logs/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/projects/work-logs',{params:{page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{const r=await apiGet<any>('/projects',{params:{pageSize:100}});projects.value=r.items||[];}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
