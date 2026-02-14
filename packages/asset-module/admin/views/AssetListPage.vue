<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/assets')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><List :size="24"/></div><div><h2 class="header-title">资产列表</h2><p class="header-desc">资产管理 · 查看所有固定资产</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新增资产</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索资产..." style="width:200px" @enter="load"/><t-select v-model="status" placeholder="状态" clearable style="width:130px" @change="load"><t-option value="IDLE" label="闲置"/><t-option value="IN_USE" label="使用中"/><t-option value="MAINTENANCE" label="维修中"/><t-option value="SCRAPPED" label="已报废"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #status="{row}"><t-tag :theme="sTheme(row.status)" variant="light" size="small">{{sText(row.status)}}</t-tag></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑资产':'新增资产'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name" placeholder="资产名称"/></t-form-item><t-form-item label="编号"><t-input v-model="form.code" placeholder="资产编号"/></t-form-item><t-form-item label="分类"><t-select v-model="form.categoryId" placeholder="选择分类"><t-option v-for="c in cats" :key="c.id" :value="c.id" :label="c.name"/></t-select></t-form-item><t-form-item label="位置"><t-input v-model="form.location" placeholder="存放位置"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="IDLE" label="闲置"/><t-option value="IN_USE" label="使用中"/><t-option value="MAINTENANCE" label="维修中"/><t-option value="SCRAPPED" label="已报废"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, List } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const status=ref('');const cats=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',code:'',categoryId:'',location:'',status:'IDLE'});
const cols=[{colKey:'name',title:'名称',ellipsis:true},{colKey:'code',title:'编号',width:120},{colKey:'categoryName',title:'分类',width:100},{colKey:'location',title:'位置',width:120},{colKey:'status',title:'状态',width:90},{colKey:'actions',title:'操作',width:130}];
function sTheme(s:string){const m:any={IDLE:'default',IN_USE:'primary',MAINTENANCE:'warning',SCRAPPED:'danger'};return m[s]||'default';}
function sText(s:string){const m:any={IDLE:'闲置',IN_USE:'使用中',MAINTENANCE:'维修中',SCRAPPED:'已报废'};return m[s]||s;}
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,code:r.code||'',categoryId:r.categoryId||'',location:r.location||'',status:r.status||'IDLE'});else Object.assign(form,{name:'',code:'',categoryId:'',location:'',status:'IDLE'});show.value=true;}
async function save(){if(!form.name||!form.code){MessagePlugin.warning('名称和编号必填');return;}saving.value=true;try{if(ed.value){await apiPut(`/assets/${ed.value.id}`,{...form});}else{await apiPost('/assets',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/assets/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/assets',{params:{keyword:kw.value||undefined,status:status.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{cats.value=await apiGet<any[]>('/assets/categories');}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
