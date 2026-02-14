<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #dbeafe; color: #2563eb;"><CalendarOffIcon :size="24" /></div>
        <div><h2 class="header-title">请假申请</h2><p class="header-desc">选择假期类型并填写请假信息</p></div>
      </div>
    </div>
    <div class="form-card">
      <t-form ref="formRef" :data="form" :rules="rules" label-width="100px" @submit="onSubmit">
        <t-form-item label="假期类型" name="typeId">
          <t-select v-model="form.typeId" placeholder="请选择假期类型" style="width: 300px" @change="onTypeChange">
            <t-option v-for="t in leaveTypes" :key="t.id" :value="t.id" :label="t.name" />
          </t-select>
          <span v-if="selectedType && selectedType.needBalance" class="balance-hint">剩余: {{ formatHours(availableHours, selectedType) }}</span>
        </t-form-item>
        <t-form-item label="开始时间" name="startTime"><t-date-picker v-model="form.startTime" enable-time-picker style="width: 300px" /></t-form-item>
        <t-form-item label="结束时间" name="endTime"><t-date-picker v-model="form.endTime" enable-time-picker style="width: 300px" /></t-form-item>
        <t-form-item label="时长(小时)" name="duration">
          <t-input-number v-model="form.duration" :min="0.5" :step="0.5" style="width: 150px" />
          <span class="form-hint">根据开始/结束时间自动计算，可手动调整</span>
        </t-form-item>
        <t-form-item label="请假事由" name="reason"><t-textarea v-model="form.reason" placeholder="请输入请假事由" :maxlength="500" :autosize="{ minRows: 3, maxRows: 6 }" style="width: 100%; max-width: 480px" /></t-form-item>
        <t-form-item label="附件" name="attachments"><t-input v-model="form.attachments" placeholder="附件链接（可选）" style="width: 100%; max-width: 480px" /></t-form-item>
        <t-form-item>
          <t-button theme="primary" type="submit" :loading="submitting">提交申请</t-button>
          <t-button variant="outline" @click="$router.push('/hr')">取消</t-button>
        </t-form-item>
      </t-form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { CalendarOff, ArrowLeft } from 'lucide-vue-next';
const CalendarOffIcon = CalendarOff; const ArrowLeftIcon = ArrowLeft;
const router = useRouter();
const formRef = ref<any>(null);
const submitting = ref(false);
const leaveTypes = ref<any[]>([]);
const balances = ref<any[]>([]);
const form = ref({ typeId: '', startTime: '', endTime: '', duration: 8, reason: '', attachments: '' });
const rules = { typeId: [{ required: true, message: '请选择假期类型' }], startTime: [{ required: true, message: '请选择开始时间' }], endTime: [{ required: true, message: '请选择结束时间' }], duration: [{ required: true, message: '请输入时长' }], reason: [{ required: true, message: '请输入请假事由' }] };
const selectedType = computed(() => leaveTypes.value.find(t => t.id === form.value.typeId));
const availableHours = computed(() => { const b = balances.value.find(bb => bb.typeId === form.value.typeId); return b ? b.totalHours - b.usedHours - b.frozenHours : 0; });
function formatHours(hours: number, type?: any) { if (type?.unit === 'DAY' && type?.hoursPerDay) { const d = hours / type.hoursPerDay; return d % 1 === 0 ? `${d}天` : `${d.toFixed(1)}天`; } return hours % 1 === 0 ? `${hours}小时` : `${hours.toFixed(1)}小时`; }
function onTypeChange() {}
watch([() => form.value.startTime, () => form.value.endTime], () => { if (form.value.startTime && form.value.endTime) { const diff = (new Date(form.value.endTime).getTime() - new Date(form.value.startTime).getTime()) / 3600000; if (diff > 0) form.value.duration = Math.round(diff * 2) / 2; } });
async function onSubmit({ validateResult }: any) {
  if (validateResult !== true) return;
  if (selectedType.value?.needBalance && form.value.duration > availableHours.value) { MessagePlugin.warning('请假时长超出可用余额'); return; }
  submitting.value = true;
  try { await apiPost('/hr/leave', { typeId: form.value.typeId, startTime: form.value.startTime, endTime: form.value.endTime, duration: form.value.duration, reason: form.value.reason, attachments: form.value.attachments || undefined }); MessagePlugin.success('申请已提交'); router.push('/hr/my-requests'); }
  catch (e: any) { MessagePlugin.error(e?.message || '提交失败'); } finally { submitting.value = false; }
}
onMounted(async () => { try { const [types, bal] = await Promise.all([apiGet<any[]>('/hr/leave-types/enabled'), apiGet<any[]>('/hr/balance')]); leaveTypes.value = types || []; balances.value = bal || []; } catch {} });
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
.balance-hint { margin-left: 12px; font-size: 13px; color: #059669; font-weight: 500; }
.form-hint { margin-left: 8px; font-size: 12px; color: var(--text-secondary, #6b7280); }
:deep(.t-form-item) { margin-bottom: 22px; }
</style>
