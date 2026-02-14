<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #fee2e2; color: #dc2626;"><LogOutIcon :size="24" /></div>
        <div><h2 class="header-title">离职申请</h2><p class="header-desc">提交离职流程并安排交接</p></div>
      </div>
    </div>
    <div class="form-card">
      <t-form ref="formRef" :data="form" :rules="rules" label-width="120px" @submit="onSubmit">
        <t-form-item label="申请日期" name="applyDate"><t-date-picker v-model="form.applyDate" style="width: 300px" /></t-form-item>
        <t-form-item label="预计最后工作日" name="expectedLastDay"><t-date-picker v-model="form.expectedLastDay" style="width: 300px" /></t-form-item>
        <t-form-item label="离职原因" name="reason"><t-textarea v-model="form.reason" placeholder="请输入离职原因" :maxlength="1000" :autosize="{ minRows: 4, maxRows: 8 }" style="width: 100%; max-width: 520px" /></t-form-item>
        <t-form-item label="交接方案" name="handoverPlan"><t-textarea v-model="form.handoverPlan" placeholder="请简述工作交接方案（可选）" :maxlength="1000" :autosize="{ minRows: 3, maxRows: 6 }" style="width: 100%; max-width: 520px" /></t-form-item>
        <t-form-item><t-button theme="primary" type="submit" :loading="submitting">提交申请</t-button><t-button variant="outline" @click="$router.push('/hr')">取消</t-button></t-form-item>
      </t-form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiPost } from '@product/admin-common';
import { LogOut, ArrowLeft } from 'lucide-vue-next';
const LogOutIcon = LogOut; const ArrowLeftIcon = ArrowLeft;
const router = useRouter(); const submitting = ref(false);
const form = ref({ applyDate: '', expectedLastDay: '', reason: '', handoverPlan: '' });
const rules = { applyDate: [{ required: true, message: '请选择申请日期' }], expectedLastDay: [{ required: true, message: '请选择预计最后工作日' }], reason: [{ required: true, message: '请输入离职原因' }] };
async function onSubmit({ validateResult }: any) {
  if (validateResult !== true) return; submitting.value = true;
  try { await apiPost('/hr/resignation', { ...form.value, handoverPlan: form.value.handoverPlan || undefined }); MessagePlugin.success('申请已提交'); router.push('/hr/my-requests'); }
  catch (e: any) { MessagePlugin.error(e?.message || '提交失败'); } finally { submitting.value = false; }
}
</script>
<style scoped>
.hr-page { max-width: 720px; margin: 0 auto; }
.page-header { margin-bottom: 24px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.form-card { background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 16px; padding: 28px 24px; }
:deep(.t-form-item) { margin-bottom: 22px; }
</style>
