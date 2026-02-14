<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/procurement')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><FileText :size="24"/></div><div><h2 class="header-title">采购申请</h2><p class="header-desc">采购管理 · 需求提交与审批</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建申请</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索申请..." style="width:200px" @enter="load"/><t-select v-model="statusF" placeholder="状态" clearable style="width:120px" @change="load"><t-option value="DRAFT" label="草稿"/><t-option value="PENDING" label="待审批"/><t-option value="APPROVED" label="已通过"/><t-option value="REJECTED" label="已拒绝"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #status="{row}"><t-tag :theme="stMap[row.status]?.theme||'default'" variant="light" size="small">{{stMap[row.status]?.label||row.status}}</t-tag></template>
        <template #totalAmount="{row}">{{row.totalAmount?`¥${Number(row.totalAmount).toLocaleString()}`:'-'}}</template>
        <template #createdAt="{row}">{{new Date(row.createdAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-button v-if="row.status==='PENDING'" theme="success" variant="text" size="small" @click="approve(row.id,true)">通过</t-button><t-button v-if="row.status==='PENDING'" theme="warning" variant="text" size="small" @click="approve(row.id,false)">拒绝</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑申请':'新建申请'" width="540px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="标题"><t-input v-model="form.title" placeholder="申请标题"/></t-form-item><t-form-item label="编码"><t-input v-model="form.code" placeholder="申请编号"/></t-form-item><t-form-item label="部门"><t-input v-model="form.department"/></t-form-item><t-form-item label="金额"><t-input-number v-model="form.totalAmount" :min="0" :decimal-places="2" style="width:100%"/></t-form-item><t-form-item label="原因"><t-textarea v-model="form.reason" placeholder="采购原因" :autosize="{minRows:2,maxRows:4}"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="DRAFT" label="草稿"/><t-option value="PENDING" label="提交审批"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, FileText } from 'lucide-vue-next';
const stMap:Record<string,{label:string;theme:string}>={DRAFT:{label:'草稿',theme:'default'},PENDING:{label:'待审批',theme:'warning'},APPROVED:{label:'已通过',theme:'success'},REJECTED:{label:'已拒绝',theme:'danger'},CANCELLED:{label:'已取消',theme:'default'}};
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const statusF=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({title:'',code:'',department:'',totalAmount:0,reason:'',status:'DRAFT'});
const cols=[{colKey:'code',title:'编号',width:120},{colKey:'title',title:'标题',ellipsis:true},{colKey:'department',title:'部门',width:100},{colKey:'totalAmount',title:'金额',width:110},{colKey:'status',title:'状态',width:90},{colKey:'createdAt',title:'创建时间',width:110},{colKey:'actions',title:'操作',width:220}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{title:r.title,code:r.code,department:r.department||'',totalAmount:Number(r.totalAmount)||0,reason:r.reason||'',status:r.status});else Object.assign(form,{title:'',code:'',department:'',totalAmount:0,reason:'',status:'DRAFT'});show.value=true;}
async function save(){if(!form.title||!form.code){MessagePlugin.warning('请填写标题和编码');return;}saving.value=true;try{if(ed.value){await apiPut(`/procurement/requests/${ed.value.id}`,{...form});}else{await apiPost('/procurement/requests',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function approve(id:string,approved:boolean){try{await apiPost(`/procurement/requests/${id}/approve`,{approved});MessagePlugin.success(approved?'已通过':'已拒绝');load();}catch(e:any){MessagePlugin.error(e?.message||'操作失败');}}
async function del(id:string){try{await apiDelete(`/procurement/requests/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/procurement/requests',{params:{keyword:kw.value||undefined,status:statusF.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
