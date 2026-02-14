<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/meeting')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><Plus :size="24"/></div><div><h2 class="header-title">预约会议</h2><p class="header-desc">会议管理 · 预约会议室</p></div></div></div>
    <div class="form-card">
      <t-form :data="form" label-width="80px">
        <t-form-item label="会议室"><t-select v-model="form.roomId" placeholder="选择会议室"><t-option v-for="r in rooms" :key="r.id" :value="r.id" :label="`${r.name}（容纳${r.capacity}人）`"/></t-select></t-form-item>
        <t-form-item label="会议主题"><t-input v-model="form.subject" placeholder="请输入会议主题" :maxlength="100"/></t-form-item>
        <t-form-item label="开始时间"><t-input v-model="form.startTime" placeholder="2026-02-12 09:00"/></t-form-item>
        <t-form-item label="结束时间"><t-input v-model="form.endTime" placeholder="2026-02-12 10:00"/></t-form-item>
        <t-form-item label="参会人"><t-input v-model="form.attendees" placeholder="参会人员，逗号分隔"/></t-form-item>
        <t-form-item label="备注"><t-textarea v-model="form.remark" placeholder="可选" :autosize="{minRows:2,maxRows:4}"/></t-form-item>
        <t-form-item><t-button theme="primary" :loading="saving" @click="submit">提交预约</t-button></t-form-item>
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
const router=useRouter();const saving=ref(false);const rooms=ref<any[]>([]);
const form=reactive({roomId:'',subject:'',startTime:'',endTime:'',attendees:'',remark:''});
async function submit(){if(!form.roomId||!form.subject||!form.startTime||!form.endTime){MessagePlugin.warning('请填写必要信息');return;}saving.value=true;try{await apiPost('/meeting/bookings',{roomId:form.roomId,subject:form.subject,startTime:form.startTime,endTime:form.endTime,attendees:form.attendees,remark:form.remark});MessagePlugin.success('预约成功');router.push('/meeting/list');}catch(e:any){MessagePlugin.error(e?.message||'预约失败');}finally{saving.value=false;}}
onMounted(async()=>{try{rooms.value=await apiGet<any[]>('/meeting/rooms');}catch{}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.form-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px}</style>
