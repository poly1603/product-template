<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/contracts')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><List :size="24"/></div><div><h2 class="header-title">合同列表</h2><p class="header-desc">合同管理 · 查看所有合同</p></div></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索合同..." style="width:200px" @enter="load"/><t-select v-model="status" placeholder="状态" clearable style="width:130px" @change="load"><t-option value="DRAFT" label="草稿"/><t-option value="PENDING" label="待审批"/><t-option value="ACTIVE" label="生效中"/><t-option value="EXPIRED" label="已过期"/><t-option value="TERMINATED" label="已终止"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #status="{row}"><t-tag :theme="sTheme(row.status)" variant="light" size="small">{{sText(row.status)}}</t-tag></template>
        <template #amount="{row}">¥{{row.amount?.toFixed(2)}}</template>
        <template #startDate="{row}">{{row.startDate?new Date(row.startDate).toLocaleDateString():'—'}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" header="编辑合同" width="500px" :confirm-btn="{content:'保存',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="标题"><t-input v-model="form.title"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="DRAFT" label="草稿"/><t-option value="PENDING" label="待审批"/><t-option value="ACTIVE" label="生效中"/><t-option value="EXPIRED" label="已过期"/><t-option value="TERMINATED" label="已终止"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, List } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const status=ref('');
const show=ref(false);const saving=ref(false);const form=reactive({id:'',title:'',status:''});
const cols=[{colKey:'code',title:'编号',width:120},{colKey:'title',title:'合同标题',ellipsis:true},{colKey:'partyA',title:'甲方',width:140},{colKey:'partyB',title:'乙方',width:140},{colKey:'amount',title:'金额',width:120},{colKey:'status',title:'状态',width:90},{colKey:'startDate',title:'开始日期',width:120},{colKey:'actions',title:'操作',width:130}];
function sTheme(s:string){const m:any={DRAFT:'default',PENDING:'warning',ACTIVE:'success',EXPIRED:'default',TERMINATED:'danger'};return m[s]||'default';}
function sText(s:string){const m:any={DRAFT:'草稿',PENDING:'待审批',ACTIVE:'生效中',EXPIRED:'已过期',TERMINATED:'已终止'};return m[s]||s;}
function openDlg(r:any){Object.assign(form,{id:r.id,title:r.title,status:r.status});show.value=true;}
async function save(){saving.value=true;try{await apiPut(`/contracts/${form.id}`,{title:form.title,status:form.status});MessagePlugin.success('已保存');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/contracts/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/contracts',{params:{keyword:kw.value||undefined,status:status.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
