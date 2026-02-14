<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/seals')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><Plus :size="24"/></div><div><h2 class="header-title">用章申请</h2><p class="header-desc">印章管理 · 提交用章申请</p></div></div></div>
    <div class="form-card">
      <t-form :data="form" label-width="80px">
        <t-form-item label="印章"><t-select v-model="form.sealId" placeholder="选择印章"><t-option v-for="s in seals" :key="s.id" :value="s.id" :label="s.name"/></t-select></t-form-item>
        <t-form-item label="用途"><t-input v-model="form.purpose" placeholder="用章用途说明" :maxlength="200"/></t-form-item>
        <t-form-item label="文件名"><t-input v-model="form.documentName" placeholder="需盖章的文件名称"/></t-form-item>
        <t-form-item label="份数"><t-input-number v-model="form.copies" :min="1" :max="100"/></t-form-item>
        <t-form-item label="备注"><t-textarea v-model="form.remark" placeholder="可选" :autosize="{minRows:2,maxRows:4}"/></t-form-item>
        <t-form-item><t-button theme="primary" :loading="saving" @click="submit">提交申请</t-button></t-form-item>
      </t-form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, Plus } from 'lucide-vue-next';
const router=useRouter();const saving=ref(false);const seals=ref<any[]>([]);
const form=reactive({sealId:'',purpose:'',documentName:'',copies:1,remark:''});
async function submit(){if(!form.sealId||!form.purpose){MessagePlugin.warning('请选择印章和填写用途');return;}saving.value=true;try{await apiPost('/seals/apply',{sealId:form.sealId,purpose:form.purpose,documentName:form.documentName,copies:form.copies,remark:form.remark});MessagePlugin.success('申请已提交');router.push('/seals/logs');}catch(e:any){MessagePlugin.error(e?.message||'提交失败');}finally{saving.value=false;}}
onMounted(async()=>{try{seals.value=await apiGet<any[]>('/seals');}catch{}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.form-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px}</style>
