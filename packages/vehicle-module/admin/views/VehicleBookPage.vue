<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/vehicles')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><Plus :size="24"/></div><div><h2 class="header-title">用车申请</h2><p class="header-desc">车辆管理 · 提交用车申请</p></div></div></div>
    <div class="form-card">
      <t-form :data="form" label-width="80px">
        <t-form-item label="车辆"><t-select v-model="form.vehicleId" placeholder="选择车辆"><t-option v-for="v in vehicles" :key="v.id" :value="v.id" :label="`${v.plateNumber} ${v.brand} ${v.modelName}`"/></t-select></t-form-item>
        <t-form-item label="用途"><t-input v-model="form.purpose" placeholder="用车事由" :maxlength="200"/></t-form-item>
        <t-form-item label="目的地"><t-input v-model="form.destination" placeholder="目的地"/></t-form-item>
        <t-form-item label="开始时间"><t-input v-model="form.startTime" placeholder="2026-02-12 09:00"/></t-form-item>
        <t-form-item label="结束时间"><t-input v-model="form.endTime" placeholder="2026-02-12 18:00"/></t-form-item>
        <t-form-item label="乘客数"><t-input-number v-model="form.passengers" :min="1" :max="60"/></t-form-item>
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
const router=useRouter();const saving=ref(false);const vehicles=ref<any[]>([]);
const form=reactive({vehicleId:'',purpose:'',destination:'',startTime:'',endTime:'',passengers:1,remark:''});
async function submit(){if(!form.vehicleId||!form.purpose||!form.startTime||!form.endTime){MessagePlugin.warning('请填写必要信息');return;}saving.value=true;try{await apiPost('/vehicles/book',{...form});MessagePlugin.success('申请已提交');router.push('/vehicles');}catch(e:any){MessagePlugin.error(e?.message||'提交失败');}finally{saving.value=false;}}
onMounted(async()=>{try{vehicles.value=await apiGet<any[]>('/vehicles');}catch{}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.form-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px}</style>
