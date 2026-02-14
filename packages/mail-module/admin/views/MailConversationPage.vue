<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/mail')"><ArrowLeft :size="18"/> 返回收件箱</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><MessageSquare :size="24"/></div><div><h2 class="header-title">{{conv.subject||'会话详情'}}</h2><p class="header-desc">{{conv.members?.length||0}} 位参与者</p></div></div></div>
    <div class="msg-card">
      <div v-if="!messages.length" style="text-align:center;padding:40px;color:var(--text-secondary,#6b7280)">暂无消息</div>
      <div class="msg-list">
        <div class="msg-item" v-for="m in messages" :key="m.id"><div class="msg-sender">{{m.senderName||m.senderId}}</div><div class="msg-content">{{m.content}}</div><div class="msg-time">{{new Date(m.createdAt).toLocaleString()}}</div></div>
      </div>
    </div>
    <div class="reply-bar"><t-textarea v-model="reply" placeholder="输入回复..." :autosize="{minRows:2,maxRows:4}"/><t-button theme="primary" :loading="sending" style="margin-top:8px" @click="send">发送</t-button></div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, MessageSquare } from 'lucide-vue-next';
const route=useRoute();const id=route.params.id as string;
const conv=ref<any>({});const messages=ref<any[]>([]);const reply=ref('');const sending=ref(false);
async function loadConv(){try{const r=await apiGet<any>('/mail/conversations',{params:{pageSize:100}});conv.value=r.items?.find((c:any)=>c.id===id)||{};}catch{}}
async function loadMsgs(){try{const r=await apiGet<any>(`/mail/conversations/${id}/messages`);messages.value=r.items||[];}catch{}}
async function send(){if(!reply.value.trim()){MessagePlugin.warning('请输入内容');return;}sending.value=true;try{await apiPost(`/mail/conversations/${id}/messages`,{senderId:'system',content:reply.value});reply.value='';loadMsgs();}catch(e:any){MessagePlugin.error(e?.message||'发送失败');}finally{sending.value=false;}}
onMounted(()=>{loadConv();loadMsgs();});
</script>
<style scoped>.hr-page{max-width:800px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.msg-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:18px;margin-bottom:16px;max-height:500px;overflow-y:auto}.msg-item{padding:10px 0;border-bottom:1px solid var(--border-color,#e5e7eb)}.msg-item:last-child{border-bottom:none}.msg-sender{font-weight:600;font-size:13px;color:var(--text-primary,#1f2937)}.msg-content{font-size:14px;color:var(--text-primary,#1f2937);line-height:1.6;margin:4px 0}.msg-time{font-size:12px;color:var(--text-secondary,#6b7280)}.reply-bar{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:18px}</style>
