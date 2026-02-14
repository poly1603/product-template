<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/performance')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><BarChart3 :size="24"/></div><div><h2 class="header-title">KPI模板</h2><p class="header-desc">绩效考核 · 指标定义与权重</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建KPI</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索KPI..." style="width:200px" @enter="load"/><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #isActive="{row}"><t-tag :theme="row.isActive?'success':'default'" variant="light" size="small">{{row.isActive?'启用':'停用'}}</t-tag></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑KPI':'新建KPI'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name"/></t-form-item><t-form-item label="分类"><t-input v-model="form.category"/></t-form-item><t-form-item label="权重"><t-input-number v-model="form.weight" :min="0" :max="100" style="width:100%"/></t-form-item><t-form-item label="满分"><t-input-number v-model="form.maxScore" :min="0" style="width:100%"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" :autosize="{minRows:2,maxRows:3}"/></t-form-item><t-form-item label="评分标准"><t-textarea v-model="form.criteria" :autosize="{minRows:2,maxRows:4}"/></t-form-item><t-form-item label="启用"><t-switch v-model="form.isActive"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, BarChart3 } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',category:'',weight:100,maxScore:100,description:'',criteria:'',isActive:true});
const cols=[{colKey:'name',title:'名称',ellipsis:true},{colKey:'category',title:'分类',width:100},{colKey:'weight',title:'权重',width:70},{colKey:'maxScore',title:'满分',width:70},{colKey:'isActive',title:'状态',width:70},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,category:r.category||'',weight:r.weight,maxScore:r.maxScore,description:r.description||'',criteria:r.criteria||'',isActive:r.isActive});else Object.assign(form,{name:'',category:'',weight:100,maxScore:100,description:'',criteria:'',isActive:true});show.value=true;}
async function save(){if(!form.name){MessagePlugin.warning('请填写名称');return;}saving.value=true;try{if(ed.value){await apiPut(`/performance/kpis/${ed.value.id}`,{...form});}else{await apiPost('/performance/kpis',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/performance/kpis/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/performance/kpis',{params:{keyword:kw.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
