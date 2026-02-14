<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/knowledge')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><FileText :size="24"/></div><div><h2 class="header-title">文章管理</h2><p class="header-desc">知识库 · 文章创建与管理</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建文章</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索文章..." style="width:200px" @enter="load"/><t-select v-model="catId" placeholder="分类" clearable style="width:150px" @change="load"><t-option v-for="c in cats" :key="c.id" :value="c.id" :label="c.name"/></t-select><t-select v-model="status" placeholder="状态" clearable style="width:120px" @change="load"><t-option value="PUBLISHED" label="已发布"/><t-option value="DRAFT" label="草稿"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #categoryName="{row}">{{row.category?.name||'未分类'}}</template>
        <template #status="{row}"><t-tag :theme="row.status==='PUBLISHED'?'success':'default'" variant="light" size="small">{{row.status==='PUBLISHED'?'已发布':'草稿'}}</t-tag></template>
        <template #publishedAt="{row}">{{row.publishedAt?new Date(row.publishedAt).toLocaleDateString():'—'}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="$router.push(`/knowledge/articles/${row.id}`)">查看</t-button><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑文章':'新建文章'" width="600px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="标题"><t-input v-model="form.title" placeholder="文章标题"/></t-form-item><t-form-item label="分类"><t-select v-model="form.categoryId" placeholder="选择分类" clearable><t-option v-for="c in cats" :key="c.id" :value="c.id" :label="c.name"/></t-select></t-form-item><t-form-item label="标签"><t-input v-model="form.tags" placeholder="标签，逗号分隔"/></t-form-item><t-form-item label="摘要"><t-textarea v-model="form.summary" placeholder="文章摘要" :autosize="{minRows:2,maxRows:3}"/></t-form-item><t-form-item label="内容"><t-textarea v-model="form.content" placeholder="文章内容（Markdown）" :autosize="{minRows:6,maxRows:16}"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="DRAFT" label="草稿"/><t-option value="PUBLISHED" label="发布"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, FileText } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const catId=ref('');const status=ref('');const cats=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({title:'',categoryId:'',tags:'',summary:'',content:'',status:'DRAFT'});
const cols=[{colKey:'title',title:'标题',ellipsis:true},{colKey:'categoryName',title:'分类',width:110},{colKey:'viewCount',title:'浏览',width:70},{colKey:'status',title:'状态',width:80},{colKey:'publishedAt',title:'发布时间',width:120},{colKey:'actions',title:'操作',width:170}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{title:r.title,categoryId:r.categoryId||'',tags:r.tags||'',summary:r.summary||'',content:r.content||'',status:r.status});else Object.assign(form,{title:'',categoryId:'',tags:'',summary:'',content:'',status:'DRAFT'});show.value=true;}
async function save(){if(!form.title){MessagePlugin.warning('请填写标题');return;}saving.value=true;try{if(ed.value){await apiPut(`/knowledge/articles/${ed.value.id}`,{...form});}else{await apiPost('/knowledge/articles',{...form});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/knowledge/articles/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/knowledge/articles',{params:{keyword:kw.value||undefined,categoryId:catId.value||undefined,status:status.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{cats.value=await apiGet<any[]>('/knowledge/categories');}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
