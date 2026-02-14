<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #dcfce7; color: #16a34a;"><UserCheckIcon :size="24" /></div>
        <div><h2 class="header-title">转正申请</h2><p class="header-desc">试用期满后提交转正申请</p></div>
      </div>
    </div>
    <div class="form-card">
      <t-form ref="formRef" :data="form" :rules="rules" label-width="120px" @submit="onSubmit">
        <t-form-item label="入职日期" name="hireDate"><t-date-picker v-model="form.hireDate" style="width: 300px" /></t-form-item>
        <t-form-item label="预计转正日期" name="expectedDate"><t-date-picker v-model="form.expectedDate" style="width: 300px" /></t-form-item>
        <t-form-item label="试用期(月)" name="probationMonths"><t-input-number v-model="form.probationMonths" :min="1" :max="12" style="width: 150px" /></t-form-item>
        <t-form-item label="自我评价" name="selfEvaluation"><t-textarea v-model="form.selfEvaluation" placeholder="请输入试用期工作自我评价" :maxlength="1000" :autosize="{ minRows: 4, maxRows: 8 }" style="width: 100%; max-width: 520px" /></t-form-item>
        <t-form-item label="主要成绩" name="achievements"><t-textarea v-model="form.achievements" placeholder="请输入试用期间取得的主要成绩（可选）" :maxlength="1000" :autosize="{ minRows: 3, maxRows: 6 }" style="width: 100%; max-width: 520px" /></t-form-item>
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
import { UserCheck, ArrowLeft } from 'lucide-vue-next';
const UserCheckIcon = UserCheck; const ArrowLeftIcon = ArrowLeft;
const router = useRouter(); const submitting = ref(false);
const form = ref({ hireDate: '', expectedDate: '', probationMonths: 3, selfEvaluation: '', achievements: '' });
const rules = { hireDate: [{ required: true, message: '请选择入职日期' }], expectedDate: [{ required: true, message: '请选择预计转正日期' }], selfEvaluation: [{ required: true, message: '请输入自我评价' }] };
async function onSubmit({ validateResult }: any) {
  if (validateResult !== true) return; submitting.value = true;
  try { await apiPost('/hr/confirmation', { ...form.value, achievements: form.value.achievements || undefined }); MessagePlugin.success('申请已提交'); router.push('/hr/my-requests'); }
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
