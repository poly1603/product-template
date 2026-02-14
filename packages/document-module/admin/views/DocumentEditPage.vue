<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/documents/browse')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><FileEdit :size="24"/></div><div><h2 class="header-title">{{isNew?'新建文档':'编辑文档'}}</h2><p class="header-desc">文档管理 · {{isNew?'创建新文档':'编辑文档内容'}}</p></div></div></div>
    <div class="form-card">
      <t-form :data="form" label-width="80px">
        <t-form-item label="标题"><t-input v-model="form.title" placeholder="文档标题" :maxlength="200"/></t-form-item>
        <t-form-item label="文件夹"><t-select v-model="form.folderId" placeholder="选择文件夹（可选）" clearable><t-option v-for="f in folders" :key="f.id" :value="f.id" :label="f.name"/></t-select></t-form-item>
        <t-form-item label="内容"><t-textarea v-model="form.content" placeholder="输入文档内容..." :autosize="{minRows:12,maxRows:30}"/></t-form-item>
        <t-form-item><t-button theme="primary" :loading="saving" @click="save">保存</t-button></t-form-item>
      </t-form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut } from '@product/admin-common';
import { ArrowLeft, FileEdit } from 'lucide-vue-next';
const router=useRouter();const route=useRoute();const saving=ref(false);const folders=ref<any[]>([]);
const isNew=route.params.id==='new';
const form=reactive({title:'',content:'',folderId:''});
async function save(){if(!form.title){MessagePlugin.warning('请输入标题');return;}saving.value=true;try{if(isNew){await apiPost('/documents',{title:form.title,content:form.content,folderId:form.folderId||undefined});}else{await apiPut(`/documents/${route.params.id}`,{title:form.title,content:form.content,folderId:form.folderId||undefined});}MessagePlugin.success('已保存');router.push('/documents/browse');}catch(e:any){MessagePlugin.error(e?.message||'保存失败');}finally{saving.value=false;}}
onMounted(async()=>{try{folders.value=await apiGet<any[]>('/documents/folders');}catch{}if(!isNew){try{const d=await apiGet<any>(`/documents/${route.params.id}`);Object.assign(form,{title:d.title,content:d.content||'',folderId:d.folderId||''});}catch{}}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.form-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px}</style>
