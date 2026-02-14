<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/documents')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><FolderOpen :size="24"/></div><div><h2 class="header-title">文件浏览</h2><p class="header-desc">文档管理 · 浏览所有文档和文件夹</p></div><div style="flex:1"></div><t-button theme="primary" @click="openFolderDlg()">新建文件夹</t-button><t-button variant="outline" style="margin-left:8px" @click="$router.push('/documents/edit/new')">新建文档</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索文档..." style="width:240px" @enter="load"/><t-button theme="primary" @click="load">搜索</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #title="{row}"><a v-if="row.type==='FOLDER'" href="javascript:void(0)" @click="enterFolder(row.id)">📁 {{row.title}}</a><a v-else href="javascript:void(0)" @click="$router.push(`/documents/edit/${row.id}`)">📄 {{row.title}}</a></template>
        <template #updatedAt="{row}">{{new Date(row.updatedAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button v-if="row.type!=='FOLDER'" theme="primary" variant="text" size="small" @click="$router.push(`/documents/edit/${row.id}`)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="showFolder" header="新建文件夹" width="400px" :confirm-btn="{content:'创建',theme:'primary',loading:saving}" @confirm="createFolder">
      <t-form label-width="80px"><t-form-item label="名称"><t-input v-model="folderName" placeholder="文件夹名称"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiDelete } from '@product/admin-common';
import { ArrowLeft, FolderOpen } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const folderId=ref('');
const showFolder=ref(false);const saving=ref(false);const folderName=ref('');
const cols=[{colKey:'title',title:'名称',ellipsis:true},{colKey:'creatorName',title:'创建者',width:120},{colKey:'updatedAt',title:'更新时间',width:130},{colKey:'actions',title:'操作',width:130}];
function openFolderDlg(){folderName.value='';showFolder.value=true;}
function enterFolder(id:string){folderId.value=id;page.value=1;load();}
async function createFolder(){if(!folderName.value){MessagePlugin.warning('请输入名称');return;}saving.value=true;try{await apiPost('/documents/folders',{name:folderName.value,parentId:folderId.value||undefined});MessagePlugin.success('已创建');showFolder.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'创建失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/documents/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/documents',{params:{keyword:kw.value||undefined,folderId:folderId.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
