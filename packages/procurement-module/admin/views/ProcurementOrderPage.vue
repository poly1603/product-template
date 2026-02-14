<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/procurement')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><Package :size="24"/></div><div><h2 class="header-title">采购订单</h2><p class="header-desc">采购管理 · 订单管理与跟踪</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建订单</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索订单编号..." style="width:200px" @enter="load"/><t-select v-model="statusF" placeholder="状态" clearable style="width:120px" @change="load"><t-option value="DRAFT" label="草稿"/><t-option value="CONFIRMED" label="已确认"/><t-option value="SHIPPED" label="已发货"/><t-option value="DELIVERED" label="已送达"/><t-option value="CLOSED" label="已关闭"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #supplierName="{row}">{{row.supplier?.name||'-'}}</template>
        <template #totalAmount="{row}">¥{{Number(row.totalAmount).toLocaleString()}}</template>
        <template #status="{row}"><t-tag :theme="osMap[row.status]?.theme||'default'" variant="light" size="small">{{osMap[row.status]?.label||row.status}}</t-tag></template>
        <template #createdAt="{row}">{{new Date(row.createdAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑订单':'新建订单'" width="600px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="编号"><t-input v-model="form.code" placeholder="订单编号"/></t-form-item><t-form-item label="供应商"><t-select v-model="form.supplierId" placeholder="选择供应商"><t-option v-for="s in suppliers" :key="s.id" :value="s.id" :label="s.name"/></t-select></t-form-item><t-form-item label="总金额"><t-input-number v-model="form.totalAmount" :min="0" :decimal-places="2" style="width:100%"/></t-form-item><t-form-item label="交货日期"><t-date-picker v-model="form.deliveryDate" style="width:100%"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="DRAFT" label="草稿"/><t-option value="CONFIRMED" label="确认"/><t-option value="SHIPPED" label="已发货"/><t-option value="DELIVERED" label="已送达"/><t-option value="CLOSED" label="关闭"/></t-select></t-form-item><t-form-item label="备注"><t-textarea v-model="form.remark" :autosize="{minRows:2,maxRows:3}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, Package } from 'lucide-vue-next';
const osMap:Record<string,{label:string;theme:string}>={DRAFT:{label:'草稿',theme:'default'},CONFIRMED:{label:'已确认',theme:'primary'},SHIPPED:{label:'已发货',theme:'warning'},DELIVERED:{label:'已送达',theme:'success'},CLOSED:{label:'已关闭',theme:'default'},CANCELLED:{label:'已取消',theme:'danger'}};
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const statusF=ref('');const suppliers=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({code:'',supplierId:'',totalAmount:0,deliveryDate:'',status:'DRAFT',remark:''});
const cols=[{colKey:'code',title:'编号',width:120},{colKey:'supplierName',title:'供应商',ellipsis:true},{colKey:'totalAmount',title:'总金额',width:110},{colKey:'status',title:'状态',width:90},{colKey:'createdAt',title:'创建时间',width:110},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{code:r.code,supplierId:r.supplierId,totalAmount:Number(r.totalAmount)||0,deliveryDate:r.deliveryDate||'',status:r.status,remark:r.remark||''});else Object.assign(form,{code:'',supplierId:'',totalAmount:0,deliveryDate:'',status:'DRAFT',remark:''});show.value=true;}
async function save(){if(!form.code||!form.supplierId){MessagePlugin.warning('请填写编号和供应商');return;}saving.value=true;try{if(ed.value){await apiPut(`/procurement/orders/${ed.value.id}`,{...form});}else{await apiPost('/procurement/orders',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/procurement/orders/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/procurement/orders',{params:{keyword:kw.value||undefined,status:statusF.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{const r=await apiGet<any>('/procurement/suppliers',{params:{pageSize:200}});suppliers.value=r.items||[];}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
