<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #e0f2fe; color: #0284c7;"><PlaneIcon :size="24" /></div>
        <div><h2 class="header-title">出差申请</h2><p class="header-desc">填写出差行程信息及预估费用</p></div>
      </div>
    </div>
    <div class="form-card">
      <t-form ref="formRef" :data="form" :rules="rules" label-width="100px" @submit="onSubmit">
        <t-form-item label="目的地" name="destination"><t-input v-model="form.destination" placeholder="请输入出差目的地" style="width: 300px" /></t-form-item>
        <t-form-item label="开始时间" name="startTime"><t-date-picker v-model="form.startTime" enable-time-picker style="width: 300px" /></t-form-item>
        <t-form-item label="结束时间" name="endTime"><t-date-picker v-model="form.endTime" enable-time-picker style="width: 300px" /></t-form-item>
        <t-form-item label="天数" name="duration"><t-input-number v-model="form.duration" :min="0.5" :step="0.5" style="width: 150px" /><span class="form-hint">按天计算</span></t-form-item>
        <t-form-item label="交通方式" name="transportation">
          <t-select v-model="form.transportation" placeholder="请选择" clearable style="width: 200px">
            <t-option value="飞机" label="飞机" /><t-option value="高铁" label="高铁" /><t-option value="火车" label="火车" />
            <t-option value="汽车" label="汽车" /><t-option value="自驾" label="自驾" /><t-option value="其他" label="其他" />
          </t-select>
        </t-form-item>
        <t-form-item label="预估费用" name="estimatedCost"><t-input-number v-model="form.estimatedCost" :min="0" :step="100" style="width: 150px" /><span class="form-hint">元（可选）</span></t-form-item>
        <t-form-item label="出差目的" name="purpose"><t-textarea v-model="form.purpose" placeholder="请输入出差目的" :maxlength="500" :autosize="{ minRows: 3, maxRows: 6 }" style="width: 100%; max-width: 480px" /></t-form-item>
        <t-form-item><t-button theme="primary" type="submit" :loading="submitting">提交申请</t-button><t-button variant="outline" @click="$router.push('/hr')">取消</t-button></t-form-item>
      </t-form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiPost } from '@product/admin-common';
import { Plane, ArrowLeft } from 'lucide-vue-next';
const PlaneIcon = Plane; const ArrowLeftIcon = ArrowLeft;
const router = useRouter(); const submitting = ref(false);
const form = ref({ destination: '', startTime: '', endTime: '', duration: 1, transportation: '', estimatedCost: 0, purpose: '' });
const rules = { destination: [{ required: true, message: '请输入目的地' }], startTime: [{ required: true, message: '请选择开始时间' }], endTime: [{ required: true, message: '请选择结束时间' }], duration: [{ required: true, message: '请输入天数' }], purpose: [{ required: true, message: '请输入出差目的' }] };
watch([() => form.value.startTime, () => form.value.endTime], () => { if (form.value.startTime && form.value.endTime) { const diff = (new Date(form.value.endTime).getTime() - new Date(form.value.startTime).getTime()) / 86400000; if (diff > 0) form.value.duration = Math.round(diff * 2) / 2; } });
async function onSubmit({ validateResult }: any) {
  if (validateResult !== true) return; submitting.value = true;
  try { await apiPost('/hr/business-trip', { ...form.value, transportation: form.value.transportation || undefined, estimatedCost: form.value.estimatedCost || undefined }); MessagePlugin.success('申请已提交'); router.push('/hr/my-requests'); }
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
.form-hint { margin-left: 8px; font-size: 12px; color: var(--text-secondary, #6b7280); }
:deep(.t-form-item) { margin-bottom: 22px; }
</style>
