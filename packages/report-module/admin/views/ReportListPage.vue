<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/reports')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><List :size="24"/></div><div><h2 class="header-title">报表列表</h2><p class="header-desc">报表中心 · 查看所有报表</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建报表</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #name="{row}"><a href="javascript:void(0)" @click="$router.push(`/reports/${row.id}`)">{{row.name}}</a></template>
        <template #status="{row}"><t-tag :theme="row.status==='GENERATED'?'success':'warning'" variant="light" size="small">{{row.status==='GENERATED'?'已生成':'待生成'}}</t-tag></template>
        <template #createdAt="{row}">{{new Date(row.createdAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="generate(row.id)">生成</t-button><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑报表':'新建报表'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name" placeholder="报表名称"/></t-form-item><t-form-item label="类型"><t-input v-model="form.type" placeholder="如：月度、季度、年度"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" placeholder="报表描述" :autosize="{minRows:2,maxRows:4}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, List } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',type:'',description:''});
const cols=[{colKey:'name',title:'报表名称',ellipsis:true},{colKey:'type',title:'类型',width:100},{colKey:'status',title:'状态',width:90},{colKey:'createdAt',title:'创建时间',width:120},{colKey:'actions',title:'操作',width:180}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,type:r.type||'',description:r.description||''});else Object.assign(form,{name:'',type:'',description:''});show.value=true;}
async function save(){if(!form.name){MessagePlugin.warning('名称必填');return;}saving.value=true;try{if(ed.value){await apiPut(`/reports/${ed.value.id}`,{...form});}else{await apiPost('/reports',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function generate(id:string){try{await apiPost(`/reports/${id}/generate`);MessagePlugin.success('已生成');load();}catch(e:any){MessagePlugin.error(e?.message||'生成失败');}}
async function del(id:string){try{await apiDelete(`/reports/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/reports',{params:{page:page.value,pageSize}});list.value=r.items||r;total.value=r.total||0;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
