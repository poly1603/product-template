<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/documents')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#f3f4f6;color:#4b5563"><Trash2 :size="24"/></div><div><h2 class="header-title">回收站</h2><p class="header-desc">文档管理 · 已删除的文档</p></div></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #deletedAt="{row}">{{new Date(row.deletedAt).toLocaleDateString()}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="restore(row.id)">恢复</t-button><t-popconfirm content="彻底删除后不可恢复，确定？" @confirm="remove(row.id)"><t-button theme="danger" variant="text" size="small">彻底删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiDelete } from '@product/admin-common';
import { ArrowLeft, Trash2 } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;
const cols=[{colKey:'title',title:'文档名称',ellipsis:true},{colKey:'deletedAt',title:'删除时间',width:130},{colKey:'actions',title:'操作',width:160}];
async function restore(id:string){try{await apiPost(`/documents/${id}/restore`);MessagePlugin.success('已恢复');load();}catch(e:any){MessagePlugin.error(e?.message||'恢复失败');}}
async function remove(id:string){try{await apiDelete(`/documents/${id}/permanent`);MessagePlugin.success('已彻底删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/documents',{params:{deleted:true,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
