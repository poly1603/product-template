<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/training')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><Award :size="24"/></div><div><h2 class="header-title">证书管理</h2><p class="header-desc">培训管理 · 证书颁发与查询</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">颁发证书</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索姓名/课程/编号..." style="width:240px" @enter="load"/><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #issueDate="{row}">{{new Date(row.issueDate).toLocaleDateString()}}</template>
        <template #expiryDate="{row}">{{row.expiryDate?new Date(row.expiryDate).toLocaleDateString():'永久'}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑证书':'颁发证书'" width="500px" :confirm-btn="{content:ed?'保存':'颁发',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="姓名"><t-input v-model="form.userName"/></t-form-item><t-form-item label="课程"><t-input v-model="form.courseName"/></t-form-item><t-form-item label="证书编号"><t-input v-model="form.certNumber"/></t-form-item><t-form-item label="颁发日期"><t-date-picker v-model="form.issueDate" style="width:100%"/></t-form-item><t-form-item label="有效期至"><t-date-picker v-model="form.expiryDate" clearable style="width:100%"/></t-form-item><t-form-item label="备注"><t-textarea v-model="form.remark" :autosize="{minRows:2,maxRows:3}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Award } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({userName:'',courseName:'',certNumber:'',issueDate:'',expiryDate:'',remark:''});
const cols=[{colKey:'certNumber',title:'证书编号',width:140},{colKey:'userName',title:'姓名',width:100},{colKey:'courseName',title:'课程',ellipsis:true},{colKey:'issueDate',title:'颁发日期',width:110},{colKey:'expiryDate',title:'有效期至',width:110},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{userName:r.userName||'',courseName:r.courseName,certNumber:r.certNumber,issueDate:r.issueDate?.slice(0,10)||'',expiryDate:r.expiryDate?.slice(0,10)||'',remark:r.remark||''});else Object.assign(form,{userName:'',courseName:'',certNumber:'',issueDate:'',expiryDate:'',remark:''});show.value=true;}
async function save(){if(!form.userName||!form.certNumber){MessagePlugin.warning('请填写姓名和证书编号');return;}saving.value=true;try{const d={...form,userId:'system',expiryDate:form.expiryDate||null};if(ed.value){await apiPut(`/training/certificates/${ed.value.id}`,d);}else{await apiPost('/training/certificates',d);}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/training/certificates/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/training/certificates',{params:{keyword:kw.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
