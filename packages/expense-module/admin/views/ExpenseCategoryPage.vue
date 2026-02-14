<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/expense')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#f3f4f6;color:#4b5563"><Settings :size="24"/></div><div><h2 class="header-title">费用类别</h2><p class="header-desc">报销管理 · 管理费用分类</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新增类别</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑类别':'新增类别'" width="460px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name" placeholder="如：交通费"/></t-form-item><t-form-item label="编码"><t-input v-model="form.code" placeholder="如：TRANSPORT" :disabled="!!ed"/></t-form-item><t-form-item label="描述"><t-input v-model="form.description" placeholder="可选"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Settings } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const show=ref(false);const saving=ref(false);const ed=ref<any>(null);
const form=reactive({name:'',code:'',description:''});
const cols=[{colKey:'name',title:'名称',width:150},{colKey:'code',title:'编码',width:150},{colKey:'description',title:'描述',ellipsis:true},{colKey:'actions',title:'操作',width:130}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,code:r.code,description:r.description||''});else Object.assign(form,{name:'',code:'',description:''});show.value=true;}
async function save(){if(!form.name||!form.code){MessagePlugin.warning('名称和编码必填');return;}saving.value=true;try{if(ed.value){await apiPut(`/expense/categories/${ed.value.id}`,{...form});}else{await apiPost('/expense/categories',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/expense/categories/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{list.value=await apiGet<any[]>('/expense/categories');}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
