<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/contracts')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><Plus :size="24"/></div><div><h2 class="header-title">新建合同</h2><p class="header-desc">合同管理 · 创建新合同</p></div></div></div>
    <div class="form-card">
      <t-form :data="form" label-width="100px">
        <t-form-item label="合同编号"><t-input v-model="form.code" placeholder="合同编号（唯一）"/></t-form-item>
        <t-form-item label="合同标题"><t-input v-model="form.title" placeholder="合同标题" :maxlength="200"/></t-form-item>
        <t-form-item label="甲方"><t-input v-model="form.partyA" placeholder="甲方名称"/></t-form-item>
        <t-form-item label="乙方"><t-input v-model="form.partyB" placeholder="乙方名称"/></t-form-item>
        <t-form-item label="合同金额"><t-input-number v-model="form.amount" :min="0" :decimal-places="2" placeholder="金额" style="width:240px"/></t-form-item>
        <t-form-item label="开始日期"><t-input v-model="form.startDate" placeholder="2026-01-01" style="width:200px"/></t-form-item>
        <t-form-item label="结束日期"><t-input v-model="form.endDate" placeholder="2026-12-31" style="width:200px"/></t-form-item>
        <t-form-item label="使用模板"><t-select v-model="form.templateId" placeholder="选择模板（可选）" clearable><t-option v-for="t in templates" :key="t.id" :value="t.id" :label="t.name"/></t-select></t-form-item>
        <t-form-item label="合同内容"><t-textarea v-model="form.content" placeholder="合同条款内容..." :autosize="{minRows:6,maxRows:16}"/></t-form-item>
        <t-form-item><t-button theme="primary" :loading="saving" @click="submit">提交</t-button><t-button variant="outline" :loading="saving" @click="saveDraft" style="margin-left:8px">保存草稿</t-button></t-form-item>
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
const router=useRouter();const saving=ref(false);const templates=ref<any[]>([]);
const form=reactive({code:'',title:'',partyA:'',partyB:'',amount:0,startDate:'',endDate:'',templateId:'',content:''});
async function saveDraft(){if(!form.title||!form.code){MessagePlugin.warning('请填写编号和标题');return;}saving.value=true;try{await apiPost('/contracts',{...form,status:'DRAFT'});MessagePlugin.success('已保存草稿');router.push('/contracts/list');}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function submit(){if(!form.title||!form.code||!form.partyA){MessagePlugin.warning('请填写编号、标题和甲方');return;}saving.value=true;try{await apiPost('/contracts',{...form,status:'PENDING'});MessagePlugin.success('已提交审批');router.push('/contracts/list');}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
onMounted(async()=>{try{templates.value=await apiGet<any[]>('/contracts/templates');}catch{}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.form-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px}</style>
