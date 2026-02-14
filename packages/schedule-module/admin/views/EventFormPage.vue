<template>
  <div class="event-form-page">
    <!-- Header -->
    <div class="page-header">
      <div class="header-left">
        <t-button variant="text" @click="$router.push('/schedule')"><ArrowLeftIcon :size="16" /> 返回</t-button>
        <h3 class="page-title">{{ isEdit ? '编辑日程' : '新建日程' }}</h3>
      </div>
      <div class="header-right" v-if="isEdit">
        <t-button variant="outline" @click="duplicateEvent" :loading="duplicating"><CopyIcon :size="14" /> 复制</t-button>
        <t-popconfirm content="确定删除此日程？" @confirm="deleteEvent">
          <t-button variant="outline" theme="danger"><Trash2Icon :size="14" /> 删除</t-button>
        </t-popconfirm>
      </div>
    </div>

    <t-loading :loading="pageLoading" text="加载中...">
      <t-form ref="formRef" :data="form" :rules="formRules" label-width="0" @submit="onSubmit">
        <div class="form-grid">
          <!-- Left Column -->
          <div class="form-main">
            <!-- Title + Calendar -->
            <t-card class="form-card">
              <t-form-item name="title" label="">
                <t-input v-model="form.title" placeholder="日程标题" size="large" :maxlength="200" />
              </t-form-item>
              <div class="field-row">
                <div class="field-col">
                  <label class="field-label">日历</label>
                  <t-select v-model="form.calendarId" placeholder="选择日历">
                    <t-option v-for="cal in calendars" :key="cal.id" :value="cal.id">
                      <span class="cal-opt"><span class="cal-dot" :style="{background:cal.color}"></span>{{ cal.name }}</span>
                    </t-option>
                  </t-select>
                </div>
                <div class="field-col">
                  <label class="field-label">分类</label>
                  <t-select v-model="form.category">
                    <t-option v-for="c in categories" :key="c.value" :value="c.value" :label="c.label" />
                  </t-select>
                </div>
              </div>
              <div class="field-row">
                <div class="field-col">
                  <label class="field-label">优先级</label>
                  <t-radio-group v-model="form.priority" variant="default-filled" size="small">
                    <t-radio-button value="LOW">低</t-radio-button>
                    <t-radio-button value="NORMAL">普通</t-radio-button>
                    <t-radio-button value="HIGH">高</t-radio-button>
                    <t-radio-button value="URGENT">紧急</t-radio-button>
                  </t-radio-group>
                </div>
                <div class="field-col">
                  <label class="field-label">状态</label>
                  <t-radio-group v-model="form.status" variant="default-filled" size="small">
                    <t-radio-button value="CONFIRMED">确认</t-radio-button>
                    <t-radio-button value="TENTATIVE">暂定</t-radio-button>
                    <t-radio-button value="CANCELLED">取消</t-radio-button>
                  </t-radio-group>
                </div>
              </div>
            </t-card>

            <!-- Time -->
            <t-card class="form-card">
              <template #header>
                <div class="card-hdr">
                  <span><ClockIcon :size="14" style="margin-right:6px;vertical-align:-2px" />时间设置</span>
                  <t-switch v-model="form.isAllDay" size="small" /><span class="switch-label">全天</span>
                </div>
              </template>
              <div class="field-row">
                <div class="field-col">
                  <label class="field-label">开始时间</label>
                  <t-date-picker v-model="form.startTime" enable-time-picker value-type="YYYY-MM-DD HH:mm:ss" :format="form.isAllDay?'YYYY-MM-DD':'YYYY-MM-DD HH:mm'" style="width:100%" @change="onStartTimeChange" />
                </div>
                <div class="field-col">
                  <label class="field-label">结束时间</label>
                  <t-date-picker v-model="form.endTime" enable-time-picker value-type="YYYY-MM-DD HH:mm:ss" :format="form.isAllDay?'YYYY-MM-DD':'YYYY-MM-DD HH:mm'" style="width:100%" />
                </div>
              </div>
              <div v-if="timeError" class="time-error"><AlertCircleIcon :size="13" /> {{ timeError }}</div>
              <div v-else-if="durationText && !form.isAllDay" class="duration-hint"><ClockIcon :size="12" /> 时长：{{ durationText }}</div>
              <div v-if="!form.isAllDay" class="quick-row">
                <span class="field-label" style="margin-right:8px">快捷：</span>
                <t-button v-for="q in quickDurations" :key="q.label" variant="outline" size="small" :theme="selectedDuration===q.minutes?'primary':'default'" @click="setDuration(q.minutes)">{{ q.label }}</t-button>
              </div>

              <!-- Recurrence -->
              <t-divider style="margin:12px 0 8px" />
              <div class="field-row" style="align-items:center">
                <label class="field-label" style="flex-shrink:0;margin-bottom:0"><RepeatIcon :size="13" style="margin-right:4px;vertical-align:-2px" />重复</label>
                <t-select v-model="recurrence.type" style="width:140px" @change="onRecurrenceChange">
                  <t-option value="NONE" label="不重复" />
                  <t-option value="DAILY" label="每天" />
                  <t-option value="WEEKLY" label="每周" />
                  <t-option value="MONTHLY" label="每月" />
                  <t-option value="YEARLY" label="每年" />
                </t-select>
                <template v-if="recurrence.type!=='NONE'">
                  <span class="field-label" style="margin:0 8px 0 12px;flex-shrink:0">重复</span>
                  <t-input-number v-model="recurrence.count" :min="1" :max="365" style="width:80px" theme="normal" />
                  <span class="field-label" style="margin-left:4px;margin-bottom:0">次后结束</span>
                </template>
              </div>
            </t-card>

            <!-- Detail -->
            <t-card class="form-card">
              <template #header><span><FileTextIcon :size="14" style="margin-right:6px;vertical-align:-2px" />详细信息</span></template>
              <div class="field-col" style="margin-bottom:12px">
                <label class="field-label">地点</label>
                <t-input v-model="form.location" placeholder="地点（可选）" :maxlength="200">
                  <template #prefix-icon><MapPinIcon :size="14" /></template>
                </t-input>
              </div>
              <div class="field-col" style="margin-bottom:12px">
                <label class="field-label">描述</label>
                <t-textarea v-model="form.description" placeholder="日程描述（可选）" :maxlength="2000" :autosize="{minRows:3,maxRows:8}" />
              </div>
              <div class="field-col">
                <label class="field-label">自定义颜色</label>
                <div class="color-row">
                  <div v-for="c in eventColors" :key="c" class="color-opt" :class="{sel:form.color===c}" :style="{background:c}" @click="form.color=c"></div>
                  <t-button v-if="form.color" variant="text" size="small" @click="form.color=''">清除</t-button>
                </div>
              </div>
            </t-card>
          </div>

          <!-- Right Column -->
          <div class="form-side">
            <!-- Reminders -->
            <t-card class="form-card">
              <template #header>
                <div class="card-hdr"><span><BellIcon :size="14" style="margin-right:6px;vertical-align:-2px" />提醒</span><t-tag size="small" variant="light" theme="primary">{{ form.reminders.length }}</t-tag></div>
              </template>
              <div class="reminder-list">
                <div v-for="(r,i) in form.reminders" :key="i" class="reminder-item">
                  <t-select v-model="form.reminders[i].minutesBefore" style="flex:1">
                    <t-option v-for="p in reminderPresets" :key="p.value" :value="p.value" :label="p.label" />
                  </t-select>
                  <t-select v-model="form.reminders[i].type" style="width:80px">
                    <t-option value="NOTIFICATION" label="通知" /><t-option value="EMAIL" label="邮件" /><t-option value="PUSH" label="推送" />
                  </t-select>
                  <t-button variant="text" theme="danger" size="small" shape="circle" @click="form.reminders.splice(i,1)"><XIcon :size="13" /></t-button>
                </div>
                <t-button variant="dashed" size="small" block @click="addReminder" :disabled="form.reminders.length>=5"><PlusIcon :size="13" /> 添加提醒</t-button>
              </div>
            </t-card>

            <!-- Attendees -->
            <t-card class="form-card">
              <template #header>
                <div class="card-hdr"><span><UsersIcon :size="14" style="margin-right:6px;vertical-align:-2px" />参与人</span><t-tag size="small" variant="light" theme="primary">{{ form.attendees.length }}</t-tag></div>
              </template>
              <div class="attendee-list">
                <div v-for="(a,i) in form.attendees" :key="i" class="attendee-item">
                  <t-input v-model="form.attendees[i].userId" placeholder="用户ID" style="flex:1" />
                  <t-input v-model="form.attendees[i].displayName" placeholder="姓名" style="width:90px" />
                  <t-select v-model="form.attendees[i].role" style="width:72px">
                    <t-option value="REQUIRED" label="必选" /><t-option value="OPTIONAL" label="可选" />
                  </t-select>
                  <t-button variant="text" theme="danger" size="small" shape="circle" @click="form.attendees.splice(i,1)"><XIcon :size="13" /></t-button>
                </div>
                <t-button variant="dashed" size="small" block @click="addAttendee"><PlusIcon :size="13" /> 添加参与人</t-button>
              </div>
            </t-card>

            <!-- Conflicts -->
            <t-alert v-if="conflicts.length>0" theme="warning" :message="`检测到 ${conflicts.length} 个时间冲突`">
              <template #operation>
                <div class="conflict-list">
                  <span v-for="c in conflicts" :key="c.id" class="conflict-item">{{ c.title }} ({{ formatConflictTime(c) }})</span>
                </div>
              </template>
            </t-alert>
          </div>
        </div>

        <!-- Bottom Actions -->
        <div class="form-actions">
          <t-button variant="outline" size="large" @click="$router.push('/schedule')">取消</t-button>
          <t-button theme="primary" type="submit" size="large" :loading="saving">
            {{ isEdit ? '保存修改' : '创建日程' }}
          </t-button>
        </div>
      </t-form>
    </t-loading>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { ArrowLeft, Plus, X, MapPin, Trash2, Copy, AlertCircle, Clock, Bell, Users, FileText, Repeat } from 'lucide-vue-next';
import { apiGet, apiPost, apiPatch, apiDelete } from '@product/admin-common';

const ArrowLeftIcon = ArrowLeft; const PlusIcon = Plus; const XIcon = X; const MapPinIcon = MapPin;
const Trash2Icon = Trash2; const CopyIcon = Copy; const AlertCircleIcon = AlertCircle; const ClockIcon = Clock;
const BellIcon = Bell; const UsersIcon = Users; const FileTextIcon = FileText; const RepeatIcon = Repeat;

const route = useRoute(); const router = useRouter();
const eventId = computed(() => route.params.id as string);
const isEdit = computed(() => !!eventId.value && eventId.value !== 'create');

const pageLoading = ref(false); const saving = ref(false); const duplicating = ref(false);
const calendars = ref<any[]>([]); const conflicts = ref<any[]>([]);

const form = reactive({
  title: '', calendarId: '', description: '', location: '',
  startTime: '', endTime: '', isAllDay: false,
  color: '', category: 'WORK', status: 'CONFIRMED', priority: 'NORMAL',
  reminders: [] as Array<{ type: string; minutesBefore: number }>,
  attendees: [] as Array<{ userId: string; displayName: string; role: string }>,
});

const recurrence = reactive({ type: 'NONE' as string, count: 10 });

const categories = [
  { value:'WORK', label:'工作' }, { value:'PERSONAL', label:'个人' }, { value:'MEETING', label:'会议' },
  { value:'TRAVEL', label:'出行' }, { value:'BIRTHDAY', label:'生日' }, { value:'HOLIDAY', label:'假日' }, { value:'OTHER', label:'其他' },
];

const quickDurations = [
  { label: '30分', minutes: 30 }, { label: '1时', minutes: 60 }, { label: '2时', minutes: 120 },
  { label: '半天', minutes: 240 }, { label: '全天', minutes: 480 },
];
const selectedDuration = ref<number|null>(null);

const reminderPresets = [
  { label:'事件时', value:0 }, { label:'5分钟前', value:5 }, { label:'15分钟前', value:15 },
  { label:'30分钟前', value:30 }, { label:'1小时前', value:60 }, { label:'2小时前', value:120 },
  { label:'1天前', value:1440 }, { label:'2天前', value:2880 },
];

const eventColors = ['#3b82f6','#ef4444','#f59e0b','#10b981','#8b5cf6','#ec4899','#06b6d4','#f97316'];

const formRef = ref();
const formRules = {
  title: [{ required: true, message: '请输入标题' }],
};

const timeError = computed(() => {
  if (!form.startTime || !form.endTime) return '';
  if (new Date(form.endTime) <= new Date(form.startTime)) return '结束时间必须晚于开始时间';
  return '';
});

const durationText = computed(() => {
  if (!form.startTime || !form.endTime || timeError.value) return '';
  const ms = new Date(form.endTime).getTime() - new Date(form.startTime).getTime();
  if (ms <= 0) return '';
  const mins = Math.round(ms / 60000);
  if (mins < 60) return `${mins}分钟`;
  const h = Math.floor(mins / 60); const m = mins % 60;
  if (m === 0) return `${h}小时`;
  return `${h}小时${m}分钟`;
});

function onStartTimeChange(val: string) {
  if (!val) return;
  const st = new Date(val);
  if (!form.endTime) {
    form.endTime = fmtDateTime(new Date(st.getTime() + 3600000));
    selectedDuration.value = 60;
  } else {
    const dur = selectedDuration.value || 60;
    form.endTime = fmtDateTime(new Date(st.getTime() + dur * 60000));
  }
}

function setDuration(minutes: number) {
  selectedDuration.value = minutes;
  if (!form.startTime) return;
  form.endTime = fmtDateTime(new Date(new Date(form.startTime).getTime() + minutes * 60000));
}

function onRecurrenceChange() {
  if (recurrence.type === 'NONE') recurrence.count = 10;
}

function addReminder() { form.reminders.push({ type: 'NOTIFICATION', minutesBefore: 15 }); }
function addAttendee() { form.attendees.push({ userId: '', displayName: '', role: 'REQUIRED' }); }

async function loadCalendars() { try { calendars.value = await apiGet<any[]>('/schedules/calendars'); } catch {} }

async function loadEvent() {
  if (!isEdit.value) return;
  pageLoading.value = true;
  try {
    const ev = await apiGet<any>(`/schedules/events/${eventId.value}`);
    form.title = ev.title || ''; form.calendarId = ev.calendarId || '';
    form.description = ev.description || ''; form.location = ev.location || '';
    form.startTime = ev.startTime ? ev.startTime.slice(0,19).replace('T',' ') : '';
    form.endTime = ev.endTime ? ev.endTime.slice(0,19).replace('T',' ') : '';
    form.isAllDay = ev.isAllDay || false; form.color = ev.color || '';
    form.category = ev.category || 'WORK'; form.status = ev.status || 'CONFIRMED';
    form.priority = ev.priority || 'NORMAL';
    form.reminders = (ev.reminders||[]).map((r:any) => ({ type: r.type||'NOTIFICATION', minutesBefore: r.minutesBefore }));
    form.attendees = (ev.attendees||[]).filter((a:any)=>a.role!=='ORGANIZER').map((a:any) => ({ userId: a.userId, displayName: a.displayName||'', role: a.role||'REQUIRED' }));
    // Parse recurrence
    if (ev.recurrenceRule) {
      const rule = typeof ev.recurrenceRule==='string' ? JSON.parse(ev.recurrenceRule) : ev.recurrenceRule;
      recurrence.type = rule.type || 'NONE'; recurrence.count = rule.count || 10;
    }
  } catch (e:any) {
    MessagePlugin.error(e?.message||'加载失败'); router.push('/schedule');
  } finally { pageLoading.value = false; }
}

async function onSubmit({ validateResult }:any) {
  if (validateResult !== true) return;
  if (!form.calendarId) { MessagePlugin.warning('请选择日历'); return; }
  if (!form.startTime || !form.endTime) { MessagePlugin.warning('请选择时间'); return; }
  if (timeError.value) { MessagePlugin.warning(timeError.value); return; }
  saving.value = true;
  try {
    const payload: any = {
      title: form.title, calendarId: form.calendarId,
      description: form.description||undefined, location: form.location||undefined,
      startTime: new Date(form.startTime).toISOString(), endTime: new Date(form.endTime).toISOString(),
      isAllDay: form.isAllDay, color: form.color||undefined,
      category: form.category, status: form.status, priority: form.priority,
      recurrenceRule: recurrence.type!=='NONE' ? { type:recurrence.type, count:recurrence.count } : undefined,
    };
    let res: any;
    if (isEdit.value) {
      res = await apiPatch(`/schedules/events/${eventId.value}`, payload);
    } else {
      payload.reminders = form.reminders.filter(r => r.minutesBefore >= 0);
      payload.attendees = form.attendees.filter(a => a.userId.trim());
      res = await apiPost('/schedules/events', payload);
    }
    if (res?.conflicts?.length > 0) {
      conflicts.value = res.conflicts;
      MessagePlugin.warning(`日程已${isEdit.value?'更新':'创建'}，但存在 ${res.conflicts.length} 个时间冲突`);
    } else {
      conflicts.value = [];
      MessagePlugin.success(isEdit.value ? '已保存' : '创建成功');
    }
    router.push('/schedule');
  } catch (e:any) { MessagePlugin.error(e?.message||'操作失败'); } finally { saving.value = false; }
}

async function duplicateEvent() {
  duplicating.value = true;
  try {
    const res = await apiPost(`/schedules/events/${eventId.value}/duplicate`, {});
    MessagePlugin.success('已复制日程'); router.push(`/schedule/events/${res.id}`);
  } catch (e:any) { MessagePlugin.error(e?.message||'复制失败'); } finally { duplicating.value = false; }
}

async function deleteEvent() {
  try { await apiDelete(`/schedules/events/${eventId.value}`); MessagePlugin.success('已删除'); router.push('/schedule'); }
  catch (e:any) { MessagePlugin.error(e?.message||'删除失败'); }
}

function fmtDateTime(d:Date) {
  const y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), day=String(d.getDate()).padStart(2,'0');
  const h=String(d.getHours()).padStart(2,'0'), min=String(d.getMinutes()).padStart(2,'0');
  return `${y}-${m}-${day} ${h}:${min}:00`;
}

function formatConflictTime(ev:any) {
  const st=new Date(ev.startTime); const et=new Date(ev.endTime);
  const fmt=(d:Date) => d.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'});
  return `${fmt(st)}-${fmt(et)}`;
}

function initDateFromQuery() {
  const dateParam = route.query.date as string;
  if (dateParam && !isEdit.value) {
    const now = new Date(); let h = now.getHours()+1;
    if (h>=24) h=9;
    const st = new Date(`${dateParam}T${String(h).padStart(2,'0')}:00:00`);
    form.startTime = fmtDateTime(st);
    form.endTime = fmtDateTime(new Date(st.getTime()+3600000));
    selectedDuration.value = 60;
  }
}

watch(() => form.isAllDay, (val) => {
  if (val && form.startTime) {
    const sd = form.startTime.split(' ')[0];
    form.startTime = `${sd} 00:00:00`; form.endTime = `${sd} 23:59:59`;
  }
});

onMounted(async () => {
  await loadCalendars();
  if (isEdit.value) { await loadEvent(); }
  else {
    initDateFromQuery();
    const def = calendars.value.find(c => c.isDefault);
    if (def) form.calendarId = def.id;
    else if (calendars.value.length) form.calendarId = calendars.value[0].id;
    form.reminders.push({ type: 'NOTIFICATION', minutesBefore: 15 });
  }
});
</script>

<style scoped>
.event-form-page { max-width: 1100px; }

.page-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.header-left { display: flex; align-items: center; gap: 12px; }
.header-right { display: flex; gap: 8px; }
.page-title { margin: 0; font-size: 20px; font-weight: 700; }

.form-grid { display: grid; grid-template-columns: 1fr 340px; gap: 16px; align-items: start; }
.form-main { display: flex; flex-direction: column; gap: 16px; }
.form-side { display: flex; flex-direction: column; gap: 16px; }
.form-card :deep(.t-card__body) { padding: 16px; }
.form-card :deep(.t-card__header) { padding: 14px 16px 6px; font-weight: 600; font-size: 13px; }

.card-hdr { display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 8px; }
.switch-label { font-size: 12px; color: #71717a; margin-left: 4px; }

.field-row { display: flex; gap: 12px; margin-bottom: 12px; }
.field-col { flex: 1; display: flex; flex-direction: column; gap: 4px; }
.field-label { font-size: 12px; font-weight: 600; color: #52525b; margin-bottom: 2px; }

.quick-row { display: flex; align-items: center; gap: 6px; margin-top: 8px; flex-wrap: wrap; }

.time-error { display: flex; align-items: center; gap: 6px; color: #ef4444; font-size: 12px; margin-top: 4px; }
.duration-hint { display: flex; align-items: center; gap: 5px; color: #3b82f6; font-size: 12px; margin-top: 4px; font-weight: 500; }

.cal-opt { display: flex; align-items: center; gap: 8px; }
.cal-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }

.color-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.color-opt { width: 26px; height: 26px; border-radius: 50%; cursor: pointer; border: 3px solid transparent; transition: all .12s; }
.color-opt:hover { transform: scale(1.15); border-color: #d4d4d8; }
.color-opt.sel { border-color: #18181b; transform: scale(1.15); box-shadow: 0 0 0 2px #fff, 0 0 0 4px #18181b; }

.reminder-list, .attendee-list { display: flex; flex-direction: column; gap: 8px; }
.reminder-item, .attendee-item { display: flex; gap: 6px; align-items: center; }

.conflict-list { display: flex; flex-direction: column; gap: 4px; margin-top: 4px; }
.conflict-item { font-size: 12px; color: #92400e; }

.form-actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 20px; padding-bottom: 24px; }

:deep(.t-card) { border-radius: 12px; border: 1px solid #e4e4e7; box-shadow: none; }
:deep(.t-tag) { border-radius: 6px; }
:deep(.t-input--large) { font-size: 16px; font-weight: 600; }
:deep(.t-input--large .t-input__inner) { font-size: 16px; font-weight: 600; }
</style>
