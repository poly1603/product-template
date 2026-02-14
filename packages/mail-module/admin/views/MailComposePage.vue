<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/mail')"><ArrowLeft :size="18"/> 返回收件箱</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><Send :size="24"/></div><div><h2 class="header-title">发消息</h2><p class="header-desc">站内信 · 创建新会话</p></div></div></div>
    <div class="compose-card">
      <t-form :data="form" label-width="80px">
        <t-form-item label="主题"><t-input v-model="form.subject" placeholder="会话主题"/></t-form-item>
        <t-form-item label="收件人"><t-input v-model="form.memberIdsStr" placeholder="用户ID，逗号分隔"/></t-form-item>
        <t-form-item label="内容"><t-textarea v-model="form.content" placeholder="消息内容..." :autosize="{minRows:6,maxRows:12}"/></t-form-item>
      </t-form>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:16px"><t-button @click="$router.push('/mail')">取消</t-button><t-button theme="primary" :loading="sending" @click="send">发送</t-button></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiPost } from '@product/admin-common';
import { ArrowLeft, Send } from 'lucide-vue-next';
const router=useRouter();const sending=ref(false);const form=reactive({subject:'',memberIdsStr:'',content:''});
async function send(){if(!form.content){MessagePlugin.warning('请输入内容');return;}sending.value=true;try{const memberIds=[...new Set(form.memberIdsStr.split(',').map(s=>s.trim()).filter(Boolean))];if(!memberIds.length)memberIds.push('system');const conv=await apiPost<any>('/mail/conversations',{subject:form.subject,createdBy:'system',memberIds});await apiPost(`/mail/conversations/${conv.id}/messages`,{senderId:'system',content:form.content});MessagePlugin.success('发送成功');router.push('/mail');}catch(e:any){MessagePlugin.error(e?.message||'发送失败');}finally{sending.value=false;}}
</script>
<style scoped>.hr-page{max-width:700px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.compose-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px}</style>
