<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#f0fdf4;color:#16a34a"><ListTodo :size="24"/></div><div><h2 class="header-title">任务协作</h2><p class="header-desc">任务看板与协作管理</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建看板</t-button></div></div>
    <div class="card-grid" style="margin-bottom:16px">
      <div class="action-card" @click="$router.push('/tasks/mine')"><div class="action-icon" style="background:#dbeafe;color:#2563eb"><User :size="20"/></div><div class="action-label">我的任务</div><div class="action-desc">查看分配给我的任务</div></div>
    </div>
    <div class="table-card">
      <div style="padding:14px 18px"><strong>任务看板</strong></div>
      <t-table :data="boards" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #name="{row}"><a href="javascript:void(0)" @click="$router.push(`/tasks/board/${row.id}`)">{{row.name}}</a></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑看板':'新建看板'" width="460px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name" placeholder="看板名称"/></t-form-item><t-form-item label="描述"><t-input v-model="form.description" placeholder="看板描述（可选）"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ListTodo, User } from 'lucide-vue-next';
const loading=ref(false);const boards=ref<any[]>([]);const show=ref(false);const saving=ref(false);const ed=ref<any>(null);
const form=reactive({name:'',description:''});
const cols=[{colKey:'name',title:'看板名称',ellipsis:true},{colKey:'description',title:'描述',ellipsis:true},{colKey:'actions',title:'操作',width:130}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,description:r.description||''});else Object.assign(form,{name:'',description:''});show.value=true;}
async function save(){if(!form.name){MessagePlugin.warning('名称必填');return;}saving.value=true;try{if(ed.value){await apiPut(`/tasks/boards/${ed.value.id}`,{...form});}else{await apiPost('/tasks/boards',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/tasks/boards/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{boards.value=await apiGet<any[]>('/tasks/boards');}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}.action-card{padding:18px;border-radius:14px;background:var(--bg-container,#fff);border:1px solid var(--border-color,#e5e7eb);cursor:pointer;transition:all .2s}.action-card:hover{box-shadow:0 4px 16px rgba(0,0,0,.06);transform:translateY(-2px)}.action-icon{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;margin-bottom:10px}.action-label{font-size:14px;font-weight:600;color:var(--text-primary,#1f2937)}.action-desc{font-size:12px;color:var(--text-secondary,#6b7280);margin-top:2px}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
