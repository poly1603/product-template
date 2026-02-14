<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><Mail :size="24"/></div><div><h2 class="header-title">收件箱</h2><p class="header-desc">站内信 · 会话列表</p></div><div style="flex:1"></div><t-button theme="primary" @click="$router.push('/mail/compose')">发消息</t-button></div></div>
    <div class="table-card">
      <div v-if="loading" style="text-align:center;padding:40px">加载中...</div>
      <div v-else-if="!list.length" style="text-align:center;padding:40px;color:var(--text-secondary,#6b7280)">暂无消息</div>
      <div v-else class="conv-list">
        <div class="conv-item" v-for="c in list" :key="c.id" @click="$router.push(`/mail/conversations/${c.id}`)">
          <div class="conv-avatar"><Mail :size="18"/></div>
          <div class="conv-info"><div class="conv-subject">{{c.subject||'无主题'}}</div><div class="conv-preview">{{c.messages?.[0]?.content?.slice(0,50)||'暂无消息'}}</div></div>
          <div class="conv-meta"><div class="conv-time">{{c.updatedAt?new Date(c.updatedAt).toLocaleDateString():''}}</div><div class="conv-members">{{c.members?.length||0}}人</div></div>
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { Mail } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;
async function load(){loading.value=true;try{const r=await apiGet<any>('/mail/conversations',{params:{page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:800px;margin:0 auto}.page-header{margin-bottom:20px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:22px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);overflow:hidden}.conv-list{}.conv-item{display:flex;align-items:center;gap:14px;padding:14px 18px;border-bottom:1px solid var(--border-color,#e5e7eb);cursor:pointer;transition:background .15s}.conv-item:hover{background:#f8fafc}.conv-item:last-child{border-bottom:none}.conv-avatar{width:40px;height:40px;border-radius:50%;background:#dbeafe;color:#2563eb;display:flex;align-items:center;justify-content:center;flex-shrink:0}.conv-info{flex:1;min-width:0}.conv-subject{font-size:14px;font-weight:600;color:var(--text-primary,#1f2937);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.conv-preview{font-size:13px;color:var(--text-secondary,#6b7280);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}.conv-meta{text-align:right;flex-shrink:0}.conv-time{font-size:12px;color:var(--text-secondary,#6b7280)}.conv-members{font-size:11px;color:var(--text-secondary,#6b7280);margin-top:2px}</style>
