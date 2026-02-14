<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/visitor')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fce7f3;color:#db2777"><ShieldBan :size="24"/></div><div><h2 class="header-title">黑名单管理</h2><p class="header-desc">访客管理 · 禁止来访人员</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">添加黑名单</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索姓名/证件号..." style="width:220px" @enter="load"/><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #createdAt="{row}">{{new Date(row.createdAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定移除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">移除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑黑名单':'添加黑名单'" width="480px" :confirm-btn="{content:ed?'保存':'添加',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="姓名"><t-input v-model="form.name"/></t-form-item><t-form-item label="手机"><t-input v-model="form.phone"/></t-form-item><t-form-item label="身份证"><t-input v-model="form.idCard"/></t-form-item><t-form-item label="公司"><t-input v-model="form.company"/></t-form-item><t-form-item label="原因"><t-textarea v-model="form.reason" :autosize="{minRows:2,maxRows:4}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, ShieldBan } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',phone:'',idCard:'',company:'',reason:''});
const cols=[{colKey:'name',title:'姓名',width:100},{colKey:'phone',title:'手机',width:130},{colKey:'idCard',title:'身份证',width:170},{colKey:'company',title:'公司',ellipsis:true},{colKey:'reason',title:'原因',ellipsis:true},{colKey:'createdAt',title:'添加时间',width:110},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,phone:r.phone||'',idCard:r.idCard||'',company:r.company||'',reason:r.reason||''});else Object.assign(form,{name:'',phone:'',idCard:'',company:'',reason:''});show.value=true;}
async function save(){if(!form.name){MessagePlugin.warning('请填写姓名');return;}saving.value=true;try{const d={...form,addedBy:'system'};if(ed.value){await apiPut(`/visitor/blacklist/${ed.value.id}`,d);}else{await apiPost('/visitor/blacklist',d);}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/visitor/blacklist/${id}`);MessagePlugin.success('已移除');load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/visitor/blacklist',{params:{keyword:kw.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
