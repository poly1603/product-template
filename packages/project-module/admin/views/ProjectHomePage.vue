<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><FolderKanban :size="24"/></div><div><h2 class="header-title">项目管理</h2><p class="header-desc">项目跟踪、任务管理和工时统计</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建项目</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索项目..." style="width:240px" @enter="load"/><t-select v-model="status" placeholder="状态" clearable style="width:130px" @change="load"><t-option value="ACTIVE" label="进行中"/><t-option value="COMPLETED" label="已完成"/><t-option value="ARCHIVED" label="已归档"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #name="{row}"><a href="javascript:void(0)" @click="$router.push(`/projects/${row.id}`)">{{row.name}}</a></template>
        <template #status="{row}"><t-tag :theme="row.status==='ACTIVE'?'primary':row.status==='COMPLETED'?'success':'default'" variant="light" size="small">{{sText(row.status)}}</t-tag></template>
        <template #createdAt="{row}">{{new Date(row.createdAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="$router.push(`/projects/${row.id}/board`)">看板</t-button><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑项目':'新建项目'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name" placeholder="项目名称"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" placeholder="项目描述" :autosize="{minRows:2,maxRows:4}"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="ACTIVE" label="进行中"/><t-option value="COMPLETED" label="已完成"/><t-option value="ARCHIVED" label="已归档"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { FolderKanban } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const status=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',description:'',status:'ACTIVE'});
const cols=[{colKey:'name',title:'项目名称',ellipsis:true},{colKey:'status',title:'状态',width:90},{colKey:'createdAt',title:'创建时间',width:120},{colKey:'actions',title:'操作',width:180}];
function sText(s:string){const m:any={ACTIVE:'进行中',COMPLETED:'已完成',ARCHIVED:'已归档'};return m[s]||s;}
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,description:r.description||'',status:r.status||'ACTIVE'});else Object.assign(form,{name:'',description:'',status:'ACTIVE'});show.value=true;}
async function save(){if(!form.name){MessagePlugin.warning('请输入名称');return;}saving.value=true;try{if(ed.value){await apiPut(`/projects/${ed.value.id}`,{...form});}else{await apiPost('/projects',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/projects/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/projects',{params:{keyword:kw.value||undefined,status:status.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
