<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/hr')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #f3f4f6; color: #4b5563;"><SettingsIcon :size="24" /></div>
        <div><h2 class="header-title">假期类型管理</h2><p class="header-desc">配置各类假期的规则与额度</p></div>
        <div style="flex:1"></div>
        <t-button theme="primary" @click="openDialog()">新增假期类型</t-button>
      </div>
    </div>
    <div class="table-card">
      <t-table :data="leaveTypes" :columns="columns" :loading="loading" row-key="id" stripe hover>
        <template #unit="{ row }"><t-tag variant="light" size="small">{{ row.unit === 'DAY' ? '按天' : '按小时' }}</t-tag></template>
        <template #isEnabled="{ row }"><t-switch :value="row.isEnabled" size="small" @change="toggleEnabled(row)" /></template>
        <template #needBalance="{ row }"><t-tag v-if="row.needBalance" theme="primary" variant="light" size="small">需要</t-tag><t-tag v-else theme="default" variant="light" size="small">不需要</t-tag></template>
        <template #isPaid="{ row }"><t-tag v-if="row.isPaid" theme="success" variant="light" size="small">带薪</t-tag><t-tag v-else theme="warning" variant="light" size="small">无薪</t-tag></template>
        <template #actions="{ row }">
          <t-space size="small">
            <t-button theme="primary" variant="text" size="small" @click="openDialog(row)">编辑</t-button>
            <t-popconfirm content="确定删除该假期类型？" @confirm="deleteType(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </div>
    <t-dialog v-model:visible="showDialog" :header="editing ? '编辑假期类型' : '新增假期类型'" width="560px" :confirm-btn="{ content: editing ? '保存' : '创建', theme: 'primary', loading: saving }" @confirm="saveType">
      <t-form :data="form" label-width="100px">
        <t-form-item label="名称"><t-input v-model="form.name" placeholder="如：年假、事假" :maxlength="50" /></t-form-item>
        <t-form-item label="编码"><t-input v-model="form.code" placeholder="如：ANNUAL、PERSONAL" :maxlength="30" :disabled="!!editing" /></t-form-item>
        <t-form-item label="描述"><t-textarea v-model="form.description" placeholder="类型说明（可选）" :maxlength="200" :autosize="{ minRows: 2, maxRows: 3 }" /></t-form-item>
        <t-form-item label="计量单位"><t-radio-group v-model="form.unit"><t-radio value="DAY">按天</t-radio><t-radio value="HOUR">按小时</t-radio></t-radio-group></t-form-item>
        <t-form-item label="每天工时"><t-input-number v-model="form.hoursPerDay" :min="1" :max="24" style="width: 120px" /></t-form-item>
        <t-form-item label="默认额度(h)"><t-input-number v-model="form.defaultHours" :min="0" style="width: 120px" /></t-form-item>
        <t-form-item label="上限(h)"><t-input-number v-model="form.maxHours" :min="0" style="width: 120px" /><span class="form-hint">0表示无上限</span></t-form-item>
        <t-form-item label="需要余额"><t-switch v-model="form.needBalance" /></t-form-item>
        <t-form-item label="带薪"><t-switch v-model="form.isPaid" /></t-form-item>
        <t-form-item label="影响考勤"><t-switch v-model="form.affectsAttendance" /></t-form-item>
        <t-form-item label="排序"><t-input-number v-model="form.sortOrder" :min="0" style="width: 120px" /></t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPatch, apiDelete } from '@product/admin-common';
import { Settings, ArrowLeft } from 'lucide-vue-next';
const SettingsIcon = Settings; const ArrowLeftIcon = ArrowLeft;
const loading = ref(false); const leaveTypes = ref<any[]>([]); const showDialog = ref(false); const saving = ref(false); const editing = ref<any>(null);
const defaultForm = () => ({ name: '', code: '', description: '', unit: 'DAY' as string, hoursPerDay: 8, defaultHours: 0, maxHours: 0, needBalance: true, isPaid: true, affectsAttendance: true, sortOrder: 0 });
const form = reactive(defaultForm());
const columns = [
  { colKey: 'name', title: '名称', width: 120 }, { colKey: 'code', title: '编码', width: 120 },
  { colKey: 'unit', title: '单位', width: 80 }, { colKey: 'needBalance', title: '需余额', width: 80 },
  { colKey: 'isPaid', title: '带薪', width: 80 }, { colKey: 'defaultHours', title: '默认额度(h)', width: 100 },
  { colKey: 'isEnabled', title: '启用', width: 80 }, { colKey: 'sortOrder', title: '排序', width: 60 },
  { colKey: 'actions', title: '操作', width: 130 },
];
function openDialog(row?: any) {
  editing.value = row || null;
  if (row) Object.assign(form, { name: row.name, code: row.code, description: row.description || '', unit: row.unit, hoursPerDay: row.hoursPerDay, defaultHours: row.defaultHours, maxHours: row.maxHours, needBalance: row.needBalance, isPaid: row.isPaid, affectsAttendance: row.affectsAttendance, sortOrder: row.sortOrder });
  else Object.assign(form, defaultForm());
  showDialog.value = true;
}
async function saveType() {
  if (!form.name || !form.code) { MessagePlugin.warning('名称和编码不能为空'); return; }
  saving.value = true;
  try {
    const data = { ...form, description: form.description || undefined };
    if (editing.value) { await apiPatch(`/hr/leave-types/${editing.value.id}`, data); MessagePlugin.success('已保存'); }
    else { await apiPost('/hr/leave-types', data); MessagePlugin.success('创建成功'); }
    showDialog.value = false; loadTypes();
  } catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); } finally { saving.value = false; }
}
async function toggleEnabled(row: any) { try { await apiPatch(`/hr/leave-types/${row.id}`, { isEnabled: !row.isEnabled }); row.isEnabled = !row.isEnabled; MessagePlugin.success(row.isEnabled ? '已启用' : '已禁用'); } catch (e: any) { MessagePlugin.error(e?.message || '操作失败'); } }
async function deleteType(id: string) { try { await apiDelete(`/hr/leave-types/${id}`); MessagePlugin.success('已删除'); loadTypes(); } catch (e: any) { MessagePlugin.error(e?.message || '删除失败'); } }
async function loadTypes() { loading.value = true; try { leaveTypes.value = await apiGet<any[]>('/hr/leave-types'); } catch {} finally { loading.value = false; } }
onMounted(() => loadTypes());
</script>
<style scoped>
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.table-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 4px; overflow: hidden; }
.form-hint { margin-left: 8px; font-size: 12px; color: var(--text-secondary, #6b7280); }
:deep(.t-tag) { border-radius: 6px; }
</style>
