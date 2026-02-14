<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/procurement')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><Users :size="24"/></div><div><h2 class="header-title">供应商管理</h2><p class="header-desc">采购管理 · 供应商信息维护</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新增供应商</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索供应商..." style="width:200px" @enter="load"/><t-select v-model="statusF" placeholder="状态" clearable style="width:120px" @change="load"><t-option value="ACTIVE" label="正常"/><t-option value="DISABLED" label="停用"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #status="{row}"><t-tag :theme="row.status==='ACTIVE'?'success':'default'" variant="light" size="small">{{row.status==='ACTIVE'?'正常':'停用'}}</t-tag></template>
        <template #rating="{row}"><t-rate v-model="row.rating" :count="5" readonly size="small"/></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑供应商':'新增供应商'" width="540px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name" placeholder="供应商名称"/></t-form-item><t-form-item label="编码"><t-input v-model="form.code" placeholder="唯一编码"/></t-form-item><t-form-item label="联系人"><t-input v-model="form.contactName"/></t-form-item><t-form-item label="电话"><t-input v-model="form.phone"/></t-form-item><t-form-item label="邮箱"><t-input v-model="form.email"/></t-form-item><t-form-item label="地址"><t-input v-model="form.address"/></t-form-item><t-form-item label="银行账号"><t-input v-model="form.bankAccount"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="ACTIVE" label="正常"/><t-option value="DISABLED" label="停用"/></t-select></t-form-item><t-form-item label="备注"><t-textarea v-model="form.remark" :autosize="{minRows:2,maxRows:3}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Users } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const statusF=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',code:'',contactName:'',phone:'',email:'',address:'',bankAccount:'',status:'ACTIVE',remark:''});
const cols=[{colKey:'code',title:'编码',width:100},{colKey:'name',title:'名称',ellipsis:true},{colKey:'contactName',title:'联系人',width:100},{colKey:'phone',title:'电话',width:130},{colKey:'rating',title:'评分',width:130},{colKey:'status',title:'状态',width:80},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,code:r.code,contactName:r.contactName||'',phone:r.phone||'',email:r.email||'',address:r.address||'',bankAccount:r.bankAccount||'',status:r.status,remark:r.remark||''});else Object.assign(form,{name:'',code:'',contactName:'',phone:'',email:'',address:'',bankAccount:'',status:'ACTIVE',remark:''});show.value=true;}
async function save(){if(!form.name||!form.code){MessagePlugin.warning('请填写名称和编码');return;}saving.value=true;try{if(ed.value){await apiPut(`/procurement/suppliers/${ed.value.id}`,{...form});}else{await apiPost('/procurement/suppliers',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/procurement/suppliers/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/procurement/suppliers',{params:{keyword:kw.value||undefined,status:statusF.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
