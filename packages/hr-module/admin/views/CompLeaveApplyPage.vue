<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #d1fae5; color: #059669;"><CalendarClockIcon :size="24" /></div>
        <div><h2 class="header-title">调休申请</h2><p class="header-desc">使用加班时长换取调休</p></div>
      </div>
    </div>
    <div v-if="overtimeBalance !== null" class="balance-banner">
      <span>可调休余额: <strong>{{ (overtimeBalance.totalHours - overtimeBalance.usedHours - overtimeBalance.frozenHours).toFixed(1) }}小时</strong></span>
      <span class="sub-info">（已用{{ overtimeBalance.usedHours }}h / 冻结{{ overtimeBalance.frozenHours }}h / 总{{ overtimeBalance.totalHours }}h）</span>
    </div>
    <div class="form-card">
      <t-form ref="formRef" :data="form" :rules="rules" label-width="100px" @submit="onSubmit">
        <t-form-item label="开始时间" name="startTime"><t-date-picker v-model="form.startTime" enable-time-picker style="width: 300px" /></t-form-item>
        <t-form-item label="结束时间" name="endTime"><t-date-picker v-model="form.endTime" enable-time-picker style="width: 300px" /></t-form-item>
        <t-form-item label="时长(小时)" name="duration"><t-input-number v-model="form.duration" :min="0.5" :step="0.5" style="width: 150px" /></t-form-item>
        <t-form-item label="调休事由" name="reason"><t-textarea v-model="form.reason" placeholder="请输入调休事由" :maxlength="500" :autosize="{ minRows: 3, maxRows: 6 }" style="width: 100%; max-width: 480px" /></t-form-item>
        <t-form-item><t-button theme="primary" type="submit" :loading="submitting">提交申请</t-button><t-button variant="outline" @click="$router.push('/hr')">取消</t-button></t-form-item>
      </t-form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { CalendarClock, ArrowLeft } from 'lucide-vue-next';
const CalendarClockIcon = CalendarClock; const ArrowLeftIcon = ArrowLeft;
const router = useRouter(); const submitting = ref(false); const overtimeBalance = ref<any>(null);
const form = ref({ startTime: '', endTime: '', duration: 8, reason: '' });
const rules = { startTime: [{ required: true, message: '请选择开始时间' }], endTime: [{ required: true, message: '请选择结束时间' }], duration: [{ required: true, message: '请输入时长' }], reason: [{ required: true, message: '请输入调休事由' }] };
watch([() => form.value.startTime, () => form.value.endTime], () => { if (form.value.startTime && form.value.endTime) { const diff = (new Date(form.value.endTime).getTime() - new Date(form.value.startTime).getTime()) / 3600000; if (diff > 0) form.value.duration = Math.round(diff * 2) / 2; } });
async function onSubmit({ validateResult }: any) {
  if (validateResult !== true) return;
  const avail = overtimeBalance.value ? overtimeBalance.value.totalHours - overtimeBalance.value.usedHours - overtimeBalance.value.frozenHours : 0;
  if (form.value.duration > avail) { MessagePlugin.warning('调休时长超出加班余额'); return; }
  submitting.value = true;
  try { await apiPost('/hr/comp-leave', form.value); MessagePlugin.success('申请已提交'); router.push('/hr/my-requests'); }
  catch (e: any) { MessagePlugin.error(e?.message || '提交失败'); } finally { submitting.value = false; }
}
onMounted(async () => { try { overtimeBalance.value = await apiGet<any>('/hr/balance/overtime'); } catch {} });
</script>
<style scoped>
.hr-page { max-width: 720px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.balance-banner { padding: 12px 18px; background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; font-size: 14px; margin-bottom: 16px; }
.balance-banner strong { color: #059669; }
.sub-info { font-size: 12px; color: var(--text-secondary, #6b7280); margin-left: 8px; }
.form-card { background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); border-radius: 16px; padding: 28px 24px; }
:deep(.t-form-item) { margin-bottom: 22px; }
</style>
