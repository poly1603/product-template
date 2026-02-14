<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/projects')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><FolderKanban :size="24"/></div><div><h2 class="header-title">{{project.name||'项目详情'}}</h2><p class="header-desc">{{project.description||'项目管理 · 查看项目信息'}}</p></div><div style="flex:1"></div><t-button theme="primary" @click="$router.push(`/projects/${id}/board`)">任务看板</t-button></div></div>
    <div class="info-cards">
      <div class="stat-card"><div class="stat-val">{{tasks.length}}</div><div class="stat-label">总任务</div></div>
      <div class="stat-card"><div class="stat-val">{{tasks.filter((t:any)=>t.status==='DONE').length}}</div><div class="stat-label">已完成</div></div>
      <div class="stat-card"><div class="stat-val">{{tasks.filter((t:any)=>t.status==='IN_PROGRESS').length}}</div><div class="stat-label">进行中</div></div>
    </div>
    <div class="table-card" style="margin-top:16px">
      <div style="padding:14px 18px;display:flex;align-items:center;justify-content:space-between"><strong>项目任务</strong><t-button theme="primary" size="small" @click="openDlg()">新增任务</t-button></div>
      <t-table :data="tasks" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #status="{row}"><t-tag :theme="row.status==='DONE'?'success':row.status==='IN_PROGRESS'?'primary':'default'" variant="light" size="small">{{sText(row.status)}}</t-tag></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑任务':'新增任务'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="标题"><t-input v-model="form.title" placeholder="任务标题"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" placeholder="任务描述" :autosize="{minRows:2,maxRows:4}"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="TODO" label="待办"/><t-option value="IN_PROGRESS" label="进行中"/><t-option value="DONE" label="已完成"/></t-select></t-form-item><t-form-item label="优先级"><t-select v-model="form.priority"><t-option value="LOW" label="低"/><t-option value="MEDIUM" label="中"/><t-option value="HIGH" label="高"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, FolderKanban } from 'lucide-vue-next';
const route=useRoute();const id=route.params.id as string;const loading=ref(false);
const project=ref<any>({});const tasks=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({title:'',description:'',status:'TODO',priority:'MEDIUM'});
const cols=[{colKey:'title',title:'任务标题',ellipsis:true},{colKey:'priority',title:'优先级',width:80},{colKey:'status',title:'状态',width:90},{colKey:'actions',title:'操作',width:130}];
function sText(s:string){const m:any={TODO:'待办',IN_PROGRESS:'进行中',DONE:'已完成'};return m[s]||s;}
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{title:r.title,description:r.description||'',status:r.status||'TODO',priority:r.priority||'MEDIUM'});else Object.assign(form,{title:'',description:'',status:'TODO',priority:'MEDIUM'});show.value=true;}
async function save(){if(!form.title){MessagePlugin.warning('请输入标题');return;}saving.value=true;try{if(ed.value){await apiPut(`/projects/${id}/tasks/${ed.value.id}`,{...form});}else{await apiPost(`/projects/${id}/tasks`,{...form});}MessagePlugin.success('操作成功');show.value=false;loadTasks();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(tid:string){try{await apiDelete(`/projects/${id}/tasks/${tid}`);MessagePlugin.success('已删除');loadTasks();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function loadTasks(){loading.value=true;try{tasks.value=await apiGet<any[]>(`/projects/${id}/tasks`);}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{project.value=await apiGet<any>(`/projects/${id}`);}catch{}loadTasks();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.info-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.stat-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:18px;text-align:center}.stat-val{font-size:28px;font-weight:700;color:var(--text-primary,#1f2937)}.stat-label{font-size:13px;color:var(--text-secondary,#6b7280);margin-top:4px}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
