<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/knowledge')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><FolderTree :size="24"/></div><div><h2 class="header-title">分类管理</h2><p class="header-desc">知识库 · 分类体系维护</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建分类</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #icon="{row}"><span style="font-size:18px">{{row.icon||'📁'}}</span></template>
        <template #sortOrder="{row}"><t-tag theme="primary" variant="light" size="small">{{row.sortOrder}}</t-tag></template>
        <template #articleCount="{row}">{{row._count?.articles??0}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑分类':'新建分类'" width="460px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="名称"><t-input v-model="form.name" placeholder="分类名称"/></t-form-item><t-form-item label="图标"><t-input v-model="form.icon" placeholder="Emoji 图标"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" placeholder="分类描述" :autosize="{minRows:2,maxRows:4}"/></t-form-item><t-form-item label="父分类"><t-select v-model="form.parentId" placeholder="无（顶级分类）" clearable><t-option v-for="c in list.filter(i=>i.id!==ed?.id)" :key="c.id" :value="c.id" :label="c.name"/></t-select></t-form-item><t-form-item label="排序"><t-input-number v-model="form.sortOrder" :min="0" :max="999"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, FolderTree } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',icon:'',description:'',parentId:'',sortOrder:0});
const cols=[{colKey:'icon',title:'图标',width:60},{colKey:'name',title:'分类名称',ellipsis:true},{colKey:'description',title:'描述',ellipsis:true},{colKey:'sortOrder',title:'排序',width:70},{colKey:'articleCount',title:'文章数',width:80},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,icon:r.icon||'',description:r.description||'',parentId:r.parentId||'',sortOrder:r.sortOrder??0});else Object.assign(form,{name:'',icon:'',description:'',parentId:'',sortOrder:0});show.value=true;}
async function save(){if(!form.name){MessagePlugin.warning('请填写名称');return;}saving.value=true;try{const d={...form,parentId:form.parentId||null};if(ed.value){await apiPut(`/knowledge/categories/${ed.value.id}`,d);}else{await apiPost('/knowledge/categories',d);}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/knowledge/categories/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{list.value=await apiGet<any[]>('/knowledge/categories');}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:900px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
