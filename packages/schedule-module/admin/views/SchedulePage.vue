<template>
  <div class="schedule-page">
    <!-- Stats -->
    <div class="stats-row">
      <t-card v-for="s in statCards" :key="s.label" class="stat-card" hover-shadow>
        <div class="stat-icon-wrap" :class="s.bg"><component :is="s.icon" class="stat-icon" /></div>
        <div class="stat-body">
          <div class="stat-value" :style="{ color: s.color }">{{ s.value }}</div>
          <div class="stat-label">{{ s.label }}</div>
        </div>
      </t-card>
    </div>

    <!-- Main -->
    <div class="schedule-layout">
      <!-- Sidebar -->
      <div class="sidebar">
        <!-- Month Nav -->
        <t-card class="sidebar-card">
          <div class="month-nav">
            <t-button variant="text" size="small" shape="circle" @click="navigateMonth(-1)"><ChevronLeftIcon :size="16" /></t-button>
            <span class="month-title">{{ currentYear }}年{{ currentMonth + 1 }}月</span>
            <t-button variant="text" size="small" shape="circle" @click="navigateMonth(1)"><ChevronRightIcon :size="16" /></t-button>
          </div>
          <t-button variant="outline" size="small" block @click="goToday" style="margin-top:8px">回到今天</t-button>
        </t-card>

        <!-- My Calendars -->
        <t-card class="sidebar-card">
          <template #header>
            <div class="card-hdr"><span>我的日历</span>
              <t-button variant="text" size="small" shape="circle" @click="openCalendarDialog()"><PlusIcon :size="14" /></t-button>
            </div>
          </template>
          <div v-if="calendars.length === 0" class="empty-hint">
            <CalendarPlusIcon :size="28" style="color:#d4d4d8" />
            <span>暂无日历</span>
            <t-button size="small" variant="outline" @click="openCalendarDialog()">创建日历</t-button>
          </div>
          <div v-else class="calendar-list">
            <div v-for="cal in calendars" :key="cal.id" class="cal-item" :class="{ active: !selectedCalendarIds.length || selectedCalendarIds.includes(cal.id) }" @click="toggleCalendar(cal.id)">
              <t-checkbox :checked="!selectedCalendarIds.length || selectedCalendarIds.includes(cal.id)" @click.stop @change="toggleCalendar(cal.id)">
                <span class="cal-label"><span class="cal-dot" :style="{background:cal.color}"></span>{{ cal.name }}</span>
              </t-checkbox>
              <span class="cal-count">{{ cal._count?.events || 0 }}</span>
              <div class="cal-actions" @click.stop>
                <t-button variant="text" size="small" shape="circle" @click="openCalendarDialog(cal)"><PencilIcon :size="12" /></t-button>
                <t-popconfirm v-if="!cal.isDefault" content="删除日历及其所有日程？" @confirm="deleteCalendar(cal.id)">
                  <t-button variant="text" size="small" shape="circle" theme="danger"><Trash2Icon :size="12" /></t-button>
                </t-popconfirm>
              </div>
            </div>
          </div>
        </t-card>

        <!-- Today's Agenda -->
        <t-card class="sidebar-card">
          <template #header>
            <div class="card-hdr"><span>今日议程</span><t-tag size="small" variant="light" theme="primary">{{ todayEvents.length }}</t-tag></div>
          </template>
          <div v-if="todayEvents.length === 0" class="empty-hint"><span style="font-size:12px;color:#a1a1aa">今天没有日程安排</span></div>
          <div v-else class="today-list">
            <div v-for="ev in todayEvents" :key="ev.id" class="today-item" @click="$router.push(`/schedule/events/${ev.id}`)">
              <div class="today-time-col">
                <span v-if="ev.isAllDay" class="today-allday">全天</span>
                <template v-else>
                  <span class="today-time">{{ formatTime(ev.startTime) }}</span>
                  <span class="today-time-sep">|</span>
                  <span class="today-time end">{{ formatTime(ev.endTime) }}</span>
                </template>
              </div>
              <div class="today-bar" :style="{background: ev.calendar?.color || '#3b82f6'}"></div>
              <div class="today-info">
                <span class="today-title">{{ ev.title }}</span>
                <span v-if="ev.location" class="today-loc"><MapPinIcon :size="11" />{{ ev.location }}</span>
              </div>
            </div>
          </div>
        </t-card>

        <!-- Upcoming -->
        <t-card class="sidebar-card">
          <template #header>
            <div class="card-hdr"><span>即将到来</span><t-tag v-if="upcomingEvents.length" size="small" variant="light" theme="warning">{{ upcomingEvents.length }}</t-tag></div>
          </template>
          <div v-if="upcomingEvents.length === 0" class="empty-hint"><span style="font-size:12px;color:#a1a1aa">暂无即将到来的日程</span></div>
          <div v-else class="upcoming-list">
            <div v-for="ev in upcomingEvents" :key="ev.id" class="upcoming-item" @click="$router.push(`/schedule/events/${ev.id}`)">
              <span class="upcoming-dot" :style="{background: ev.calendar?.color || '#3b82f6'}"></span>
              <div class="upcoming-info">
                <span class="upcoming-title">{{ ev.title }}</span>
                <span class="upcoming-time">{{ formatUpcomingTime(ev) }}</span>
              </div>
            </div>
          </div>
        </t-card>

        <t-button theme="primary" block size="large" @click="$router.push('/schedule/events/create')">
          <template #icon><PlusIcon :size="16" /></template>
          新建日程
        </t-button>
      </div>

      <!-- Main Content -->
      <div class="main-content">
        <t-card class="main-card">
          <!-- Toolbar -->
          <div class="toolbar">
            <div class="toolbar-left">
              <t-button variant="outline" size="small" shape="circle" @click="navigateMonth(-1)"><ChevronLeftIcon :size="16" /></t-button>
              <h3 class="cal-title">{{ currentYear }}年{{ currentMonth + 1 }}月</h3>
              <t-button variant="outline" size="small" shape="circle" @click="navigateMonth(1)"><ChevronRightIcon :size="16" /></t-button>
              <t-button variant="text" size="small" @click="goToday">今天</t-button>
            </div>
            <div class="toolbar-right">
              <t-input v-model="search" placeholder="搜索日程..." clearable style="width:180px" @enter="loadMonthEvents" @clear="loadMonthEvents">
                <template #prefix-icon><SearchIcon :size="14" /></template>
              </t-input>
              <t-select v-model="filterCategory" placeholder="全部分类" clearable style="width:110px" @change="loadMonthEvents">
                <t-option v-for="c in categories" :key="c.value" :value="c.value" :label="c.label" />
              </t-select>
              <t-radio-group v-model="viewMode" variant="default-filled" size="small">
                <t-radio-button value="month"><LayoutGridIcon :size="14" /></t-radio-button>
                <t-radio-button value="list"><ListIcon :size="14" /></t-radio-button>
              </t-radio-group>
            </div>
          </div>

          <!-- Month View -->
          <t-loading :loading="eventsLoading" text="加载中..." v-show="viewMode==='month'">
            <div class="cal-grid">
              <div v-for="(d, i) in weekDays" :key="d" class="grid-hdr" :class="{weekend: i===0||i===6}">{{ d }}</div>
              <div v-for="(cell, idx) in calendarCells" :key="idx" class="grid-cell" :class="cellClass(cell)" @click="onDateClick(cell)">
                <div class="cell-top">
                  <span class="cell-day" :class="{'today-badge': cell.isToday}">{{ cell.day }}</span>
                  <span v-if="cell.events.length > 0 && cell.events.length <= 3" class="cell-count">{{ cell.events.length }}</span>
                </div>
                <div class="cell-body">
                  <div v-for="ev in cell.events.slice(0,3)" :key="ev.id" class="ev-chip" :class="{cancelled: ev.status==='CANCELLED'}" :style="{'--c': ev.calendar?.color || ev.color || '#3b82f6'}" :title="ev.title" @click.stop="$router.push(`/schedule/events/${ev.id}`)">
                    <span v-if="ev.isAllDay" class="ev-allday">全天</span>
                    <span v-else class="ev-time">{{ formatTime(ev.startTime) }}</span>
                    {{ ev.title }}
                  </div>
                  <div v-if="cell.events.length>3" class="ev-more">还有 {{ cell.events.length-3 }} 项</div>
                </div>
              </div>
            </div>
          </t-loading>

          <!-- List View -->
          <div v-show="viewMode==='list'">
            <t-table :data="listViewEvents" :columns="listColumns" :loading="eventsLoading" row-key="id" stripe hover max-height="600" @row-click="onRowClick">
              <template #title="{ row }">
                <div class="list-title">
                  <span class="list-dot" :style="{background: row.calendar?.color || '#3b82f6'}"></span>
                  <span :class="{cancelled: row.status==='CANCELLED'}">{{ row.title }}</span>
                </div>
              </template>
              <template #time="{ row }">
                <span v-if="row.isAllDay" class="badge-allday">全天</span>
                <span v-else class="list-time">{{ formatDateTime(row.startTime) }} ~ {{ formatTime(row.endTime) }}</span>
              </template>
              <template #category="{ row }">
                <t-tag :theme="categoryTheme(row.category)" variant="light" size="small">{{ categoryLabel(row.category) }}</t-tag>
              </template>
              <template #status="{ row }">
                <t-tag :theme="statusTheme(row.status)" variant="outline" size="small">{{ statusLabel(row.status) }}</t-tag>
              </template>
              <template #priority="{ row }">
                <t-tag v-if="row.priority!=='NORMAL'" :theme="priorityTheme(row.priority)" variant="light" size="small">{{ priorityLabel(row.priority) }}</t-tag>
                <span v-else class="text-muted">普通</span>
              </template>
              <template #actions="{ row }">
                <t-space size="small">
                  <t-button theme="primary" variant="text" size="small" @click.stop="$router.push(`/schedule/events/${row.id}`)">编辑</t-button>
                  <t-dropdown :options="statusOptions" @click="({value}: any) => quickStatus(row.id, value)">
                    <t-button variant="text" size="small" @click.stop>状态</t-button>
                  </t-dropdown>
                </t-space>
              </template>
            </t-table>
          </div>
        </t-card>
      </div>
    </div>

    <!-- Day Drawer -->
    <t-drawer v-model:visible="showDayDrawer" :header="selectedDateLabel" size="460px" :footer="false">
      <div v-if="sortedDayEvents.length===0" class="empty-day">
        <CalendarXIcon :size="48" style="color:#d4d4d8;margin-bottom:12px" />
        <p style="color:#a1a1aa">当天没有日程</p>
        <t-button theme="primary" variant="outline" @click="createEventOnDate"><template #icon><PlusIcon :size="16" /></template>创建日程</t-button>
      </div>
      <div v-else class="day-events">
        <div v-for="ev in sortedDayEvents" :key="ev.id" class="day-card" :class="{cancelled: ev.status==='CANCELLED'}" @click="$router.push(`/schedule/events/${ev.id}`)">
          <div class="day-color" :style="{background: ev.calendar?.color || '#3b82f6'}"></div>
          <div class="day-info">
            <div class="day-title-row">
              <span class="day-title">{{ ev.title }}</span>
              <t-tag v-if="ev.status==='CANCELLED'" theme="danger" variant="light" size="small">已取消</t-tag>
              <t-tag v-else-if="ev.status==='TENTATIVE'" theme="warning" variant="light" size="small">暂定</t-tag>
              <t-tag v-if="ev.priority==='HIGH'||ev.priority==='URGENT'" :theme="priorityTheme(ev.priority)" variant="outline" size="small">{{ priorityLabel(ev.priority) }}</t-tag>
            </div>
            <div class="day-meta">
              <span v-if="ev.isAllDay" class="badge-allday">全天</span>
              <span v-else class="meta-item"><ClockIcon :size="12" />{{ formatTime(ev.startTime) }} - {{ formatTime(ev.endTime) }}</span>
              <span v-if="ev.location" class="meta-item"><MapPinIcon :size="12" />{{ ev.location }}</span>
              <span v-if="ev._count?.attendees>1" class="meta-item"><UsersIcon :size="12" />{{ ev._count.attendees }}人</span>
            </div>
            <div class="day-tags">
              <t-tag :theme="categoryTheme(ev.category)" variant="light" size="small">{{ categoryLabel(ev.category) }}</t-tag>
              <span v-if="ev.calendar" class="day-cal"><span class="cal-dot-sm" :style="{background:ev.calendar.color}"></span>{{ ev.calendar.name }}</span>
            </div>
          </div>
        </div>
        <t-divider />
        <t-button theme="primary" variant="outline" block @click="createEventOnDate"><template #icon><PlusIcon :size="16" /></template>在此日期新建</t-button>
      </div>
    </t-drawer>

    <!-- Calendar Dialog -->
    <t-dialog v-model:visible="showCalendarDialog" :header="editingCalendar ? '编辑日历' : '创建日历'" :confirm-btn="{content: editingCalendar?'保存':'创建', theme:'primary', loading: calendarSaving}" @confirm="saveCalendar">
      <t-form :data="calendarForm" label-width="80px">
        <t-form-item label="名称"><t-input v-model="calendarForm.name" placeholder="日历名称" :maxlength="50" /></t-form-item>
        <t-form-item label="描述"><t-textarea v-model="calendarForm.description" placeholder="日历描述（可选）" :maxlength="200" :autosize="{minRows:2,maxRows:3}" /></t-form-item>
        <t-form-item label="颜色">
          <div class="color-picker">
            <div v-for="c in calendarColors" :key="c" class="color-opt" :class="{sel: calendarForm.color===c}" :style="{background:c}" @click="calendarForm.color=c"></div>
          </div>
        </t-form-item>
        <t-form-item label="类型">
          <t-radio-group v-model="calendarForm.type" variant="default-filled">
            <t-radio-button value="PERSONAL">个人</t-radio-button>
            <t-radio-button value="SHARED">共享</t-radio-button>
            <t-radio-button value="TEAM">团队</t-radio-button>
          </t-radio-group>
        </t-form-item>
        <t-form-item label="公开"><t-switch v-model="calendarForm.isPublic" /><span style="margin-left:8px;font-size:12px;color:#a1a1aa">其他用户可见此日历</span></t-form-item>
      </t-form>
    </t-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch, markRaw } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { Plus, Search, ChevronLeft, ChevronRight, Clock, MapPin, Users, CalendarX, CalendarDays, CalendarRange, Sun, Mail, Pencil, Trash2, CalendarPlus, LayoutGrid, List } from 'lucide-vue-next';
import { apiGet, apiPost, apiPatch, apiDelete } from '@product/admin-common';

const ChevronLeftIcon = ChevronLeft; const ChevronRightIcon = ChevronRight;
const PlusIcon = Plus; const SearchIcon = Search; const ClockIcon = Clock; const MapPinIcon = MapPin;
const UsersIcon = Users; const CalendarXIcon = CalendarX; const PencilIcon = Pencil; const Trash2Icon = Trash2;
const CalendarPlusIcon = CalendarPlus; const LayoutGridIcon = LayoutGrid; const ListIcon = List;

const router = useRouter();
const viewMode = ref<'month'|'list'>('month');

// Data
const stats = reactive({ totalCalendars:0, totalEvents:0, todayEvents:0, weekEvents:0, pendingRsvp:0, categoryBreakdown:{} as Record<string,number> });
const calendars = ref<any[]>([]); const selectedCalendarIds = ref<string[]>([]);
const monthEvents = ref<any[]>([]); const upcomingEvents = ref<any[]>([]); const todayEvents = ref<any[]>([]);
const search = ref(''); const filterCategory = ref(''); const eventsLoading = ref(false);
const now = new Date(); const currentYear = ref(now.getFullYear()); const currentMonth = ref(now.getMonth());

// Stat cards
const statCards = computed(() => [
  { label: '全部日程', value: stats.totalEvents, icon: markRaw(CalendarDays), bg: 'bg-blue', color: '#2563eb' },
  { label: '今日日程', value: stats.todayEvents, icon: markRaw(Sun), bg: 'bg-violet', color: '#7c3aed' },
  { label: '本周日程', value: stats.weekEvents, icon: markRaw(CalendarRange), bg: 'bg-emerald', color: '#059669' },
  { label: '待回复', value: stats.pendingRsvp, icon: markRaw(Mail), bg: 'bg-amber', color: '#d97706' },
]);

// Categories
const categories = [
  { value:'WORK', label:'工作' }, { value:'PERSONAL', label:'个人' }, { value:'MEETING', label:'会议' },
  { value:'TRAVEL', label:'出行' }, { value:'BIRTHDAY', label:'生日' }, { value:'HOLIDAY', label:'假日' }, { value:'OTHER', label:'其他' },
];

// Day drawer
const showDayDrawer = ref(false); const selectedDate = ref('');
const selectedDateLabel = computed(() => {
  if (!selectedDate.value) return '';
  const d = new Date(selectedDate.value);
  return `${selectedDate.value} ${'周日 周一 周二 周三 周四 周五 周六'.split(' ')[d.getDay()]}`;
});
const sortedDayEvents = computed(() => {
  if (!selectedDate.value) return [];
  const s0 = new Date(selectedDate.value); s0.setHours(0,0,0,0);
  const s1 = new Date(selectedDate.value); s1.setHours(23,59,59,999);
  return filterEvents(monthEvents.value).filter(e => new Date(e.startTime)<=s1 && new Date(e.endTime)>=s0)
    .sort((a,b) => { if (a.isAllDay!==b.isAllDay) return a.isAllDay?-1:1; return new Date(a.startTime).getTime()-new Date(b.startTime).getTime(); });
});

// Calendar dialog
const showCalendarDialog = ref(false); const calendarSaving = ref(false); const editingCalendar = ref<any>(null);
const calendarForm = reactive({ name:'', description:'', color:'#3b82f6', type:'PERSONAL' as string, isPublic:false });
const calendarColors = ['#3b82f6','#ef4444','#f59e0b','#10b981','#8b5cf6','#ec4899','#06b6d4','#f97316','#6366f1','#14b8a6','#64748b','#dc2626'];
const weekDays = ['日','一','二','三','四','五','六'];

// Status dropdown
const statusOptions = [
  { content: '已确认', value: 'CONFIRMED' },
  { content: '暂定', value: 'TENTATIVE' },
  { content: '已取消', value: 'CANCELLED' },
];

// List view columns
const listColumns = [
  { colKey:'title', title:'标题', ellipsis:true, width:220 },
  { colKey:'time', title:'时间', width:200 },
  { colKey:'category', title:'分类', width:80 },
  { colKey:'status', title:'状态', width:80 },
  { colKey:'priority', title:'优先级', width:80 },
  { colKey:'actions', title:'操作', width:120 },
];

// Filtered events for calendar
function filterEvents(evts: any[]) {
  return evts.filter(e => {
    if (selectedCalendarIds.value.length>0 && e.calendarId && !selectedCalendarIds.value.includes(e.calendarId)) return false;
    return true;
  });
}

// List view events
const listViewEvents = computed(() => {
  return filterEvents(monthEvents.value).sort((a,b) => new Date(a.startTime).getTime()-new Date(b.startTime).getTime());
});

// Calendar cells
interface Cell { day:number; dayOfWeek:number; dateStr:string; isCurrentMonth:boolean; isToday:boolean; events:any[]; }
const calendarCells = computed<Cell[]>(() => {
  const y = currentYear.value, m = currentMonth.value;
  const sd = new Date(y,m,1).getDay(), dim = new Date(y,m+1,0).getDate(), dpm = new Date(y,m,0).getDate();
  const today = fmtDate(new Date()); const cells: Cell[] = [];
  for (let i=sd-1;i>=0;i--) { const d=new Date(y,m-1,dpm-i); const ds=fmtDate(d); cells.push({day:dpm-i,dayOfWeek:d.getDay(),dateStr:ds,isCurrentMonth:false,isToday:ds===today,events:evtsFor(ds)}); }
  for (let day=1;day<=dim;day++) { const d=new Date(y,m,day); const ds=fmtDate(d); cells.push({day,dayOfWeek:d.getDay(),dateStr:ds,isCurrentMonth:true,isToday:ds===today,events:evtsFor(ds)}); }
  const rem=42-cells.length;
  for (let day=1;day<=rem;day++) { const d=new Date(y,m+1,day); const ds=fmtDate(d); cells.push({day,dayOfWeek:d.getDay(),dateStr:ds,isCurrentMonth:false,isToday:ds===today,events:evtsFor(ds)}); }
  return cells;
});
function evtsFor(ds:string) {
  const s0=new Date(ds); s0.setHours(0,0,0,0); const s1=new Date(ds); s1.setHours(23,59,59,999);
  return filterEvents(monthEvents.value).filter(e => new Date(e.startTime)<=s1 && new Date(e.endTime)>=s0);
}
function cellClass(c:Cell) {
  return { 'other-month':!c.isCurrentMonth, today:c.isToday, selected:c.dateStr===selectedDate.value, weekend:c.dayOfWeek===0||c.dayOfWeek===6, 'has-events':c.events.length>0 };
}

// Actions
function navigateMonth(d:number) { const dt=new Date(currentYear.value,currentMonth.value+d,1); currentYear.value=dt.getFullYear(); currentMonth.value=dt.getMonth(); }
function goToday() { const n=new Date(); currentYear.value=n.getFullYear(); currentMonth.value=n.getMonth(); }
function onDateClick(c:Cell) { selectedDate.value=c.dateStr; showDayDrawer.value=true; }
function onRowClick({row}:any) { router.push(`/schedule/events/${row.id}`); }
function createEventOnDate() { showDayDrawer.value=false; router.push(`/schedule/events/create?date=${selectedDate.value}`); }
function toggleCalendar(id:string) { const i=selectedCalendarIds.value.indexOf(id); if(i>=0) selectedCalendarIds.value.splice(i,1); else selectedCalendarIds.value.push(id); }

async function quickStatus(eventId:string, status:string) {
  try {
    await apiPatch(`/schedules/events/${eventId}/status`, { status });
    MessagePlugin.success('状态已更新'); loadMonthEvents(); loadStats();
  } catch(e:any) { MessagePlugin.error(e?.message||'操作失败'); }
}

// Calendar CRUD
function openCalendarDialog(cal?:any) {
  editingCalendar.value=cal||null;
  calendarForm.name=cal?.name||''; calendarForm.description=cal?.description||'';
  calendarForm.color=cal?.color||'#3b82f6'; calendarForm.type=cal?.type||'PERSONAL'; calendarForm.isPublic=cal?.isPublic||false;
  showCalendarDialog.value=true;
}
async function saveCalendar() {
  if (!calendarForm.name.trim()) { MessagePlugin.warning('请输入日历名称'); return; }
  calendarSaving.value=true;
  try {
    const p = { name:calendarForm.name, description:calendarForm.description||undefined, color:calendarForm.color, type:calendarForm.type, isPublic:calendarForm.isPublic };
    if (editingCalendar.value) { await apiPatch(`/schedules/calendars/${editingCalendar.value.id}`,p); MessagePlugin.success('已保存'); }
    else { await apiPost('/schedules/calendars',p); MessagePlugin.success('创建成功'); }
    showCalendarDialog.value=false; loadCalendars(); loadMonthEvents();
  } catch(e:any) { MessagePlugin.error(e?.message||'操作失败'); } finally { calendarSaving.value=false; }
}
async function deleteCalendar(id:string) {
  try { await apiDelete(`/schedules/calendars/${id}`); MessagePlugin.success('已删除'); loadCalendars(); loadMonthEvents(); loadStats(); }
  catch(e:any) { MessagePlugin.error(e?.message||'删除失败'); }
}

// Data loading
async function loadStats() { try { Object.assign(stats, await apiGet<any>('/admin/schedules/stats')); } catch{} }
async function loadCalendars() { try { calendars.value = await apiGet<any[]>('/schedules/calendars'); } catch{} }
async function loadUpcoming() { try { upcomingEvents.value = await apiGet<any[]>('/schedules/upcoming?limit=5'); } catch{} }
async function loadToday() { try { todayEvents.value = await apiGet<any[]>('/schedules/today'); } catch{} }
async function loadMonthEvents() {
  eventsLoading.value=true;
  try {
    const sd=new Date(currentYear.value,currentMonth.value,1); const ed=new Date(currentYear.value,currentMonth.value+1,0,23,59,59);
    sd.setDate(sd.getDate()-7); ed.setDate(ed.getDate()+7);
    const p=new URLSearchParams(); p.set('startDate',sd.toISOString()); p.set('endDate',ed.toISOString()); p.set('pageSize','500');
    if (search.value) p.set('search',search.value); if (filterCategory.value) p.set('category',filterCategory.value);
    const res = await apiGet<any>(`/admin/schedules/events?${p.toString()}`);
    monthEvents.value = res.items || [];
  } catch(e:any) { MessagePlugin.error(e?.message||'加载失败'); } finally { eventsLoading.value=false; }
}

// Formatters
function fmtDate(d:Date) { return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function formatTime(s:string) { return new Date(s).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}); }
function formatDateTime(s:string) { const d=new Date(s); return `${d.getMonth()+1}/${d.getDate()} ${formatTime(s)}`; }
function formatUpcomingTime(ev:any) {
  const d=new Date(ev.startTime); const t0=new Date(); t0.setHours(0,0,0,0);
  const t1=new Date(t0); t1.setDate(t1.getDate()+1); const ed=new Date(d); ed.setHours(0,0,0,0);
  const pf = ed.getTime()===t0.getTime()?'今天':ed.getTime()===t1.getTime()?'明天':`${d.getMonth()+1}/${d.getDate()}`;
  return ev.isAllDay?`${pf} 全天`:`${pf} ${formatTime(ev.startTime)}`;
}
function categoryLabel(c:string) { return ({WORK:'工作',PERSONAL:'个人',MEETING:'会议',TRAVEL:'出行',BIRTHDAY:'生日',HOLIDAY:'假日',OTHER:'其他'} as any)[c]||c; }
function categoryTheme(c:string) { return ({WORK:'primary',PERSONAL:'success',MEETING:'warning',TRAVEL:'danger',BIRTHDAY:'danger',HOLIDAY:'success',OTHER:'default'} as any)[c]||'default'; }
function statusLabel(s:string) { return ({CONFIRMED:'已确认',TENTATIVE:'暂定',CANCELLED:'已取消'} as any)[s]||s; }
function statusTheme(s:string) { return ({CONFIRMED:'success',TENTATIVE:'warning',CANCELLED:'danger'} as any)[s]||'default'; }
function priorityLabel(p:string) { return ({LOW:'低',NORMAL:'普通',HIGH:'高',URGENT:'紧急'} as any)[p]||p; }
function priorityTheme(p:string) { return ({LOW:'default',NORMAL:'primary',HIGH:'warning',URGENT:'danger'} as any)[p]||'default'; }

watch([currentYear, currentMonth], () => { loadMonthEvents(); });
onMounted(() => { loadStats(); loadCalendars(); loadMonthEvents(); loadUpcoming(); loadToday(); });
</script>

<style scoped>
.schedule-page { display: flex; flex-direction: column; gap: 16px; }

/* Stats */
.stats-row { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; }
.stat-card :deep(.t-card__body) { display: flex; align-items: center; gap: 14px; padding: 16px 20px; }
.stat-icon-wrap { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.stat-icon-wrap.bg-blue { background: linear-gradient(135deg,#dbeafe,#bfdbfe); color: #2563eb; }
.stat-icon-wrap.bg-violet { background: linear-gradient(135deg,#ede9fe,#ddd6fe); color: #7c3aed; }
.stat-icon-wrap.bg-emerald { background: linear-gradient(135deg,#d1fae5,#a7f3d0); color: #059669; }
.stat-icon-wrap.bg-amber { background: linear-gradient(135deg,#fef3c7,#fde68a); color: #d97706; }
.stat-icon { width: 22px; height: 22px; }
.stat-body { flex:1; }
.stat-value { font-size: 26px; font-weight: 800; line-height: 1.1; }
.stat-label { font-size: 12px; color: #71717a; margin-top: 2px; letter-spacing: 0.5px; }

/* Layout */
.schedule-layout { display: grid; grid-template-columns: 270px 1fr; gap: 16px; align-items: start; }
.sidebar { display: flex; flex-direction: column; gap: 12px; }
.sidebar-card :deep(.t-card__body) { padding: 12px; }
.sidebar-card :deep(.t-card__header) { padding: 12px 12px 4px; }

/* Month nav */
.month-nav { display: flex; align-items: center; justify-content: space-between; }
.month-title { font-weight: 700; font-size: 14px; }

/* Card header */
.card-hdr { display: flex; align-items: center; justify-content: space-between; width: 100%; font-weight: 600; font-size: 13px; }

/* Calendar list */
.calendar-list { display: flex; flex-direction: column; gap: 1px; }
.cal-item { display: flex; align-items: center; gap: 4px; padding: 4px 6px; border-radius: 6px; cursor: pointer; transition: background .15s; }
.cal-item:hover { background: #f4f4f5; }
.cal-item.active { background: #f0f9ff; }
.cal-label { display: flex; align-items: center; gap: 6px; font-size: 13px; }
.cal-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.cal-dot-sm { width: 7px; height: 7px; border-radius: 50%; display: inline-block; }
.cal-count { font-size: 11px; color: #a1a1aa; margin-left: auto; }
.cal-actions { display: flex; gap: 0; opacity: 0; transition: opacity .15s; margin-left: 4px; }
.cal-item:hover .cal-actions { opacity: 1; }
.cal-item:hover .cal-count { display: none; }

/* Empty */
.empty-hint { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 16px 0; color: #a1a1aa; font-size: 13px; }

/* Today agenda */
.today-list { display: flex; flex-direction: column; gap: 2px; }
.today-item { display: flex; align-items: stretch; gap: 8px; padding: 6px 4px; border-radius: 6px; cursor: pointer; transition: background .12s; }
.today-item:hover { background: #f4f4f5; }
.today-time-col { display: flex; flex-direction: column; align-items: center; justify-content: center; min-width: 38px; font-size: 11px; color: #71717a; font-variant-numeric: tabular-nums; }
.today-time { font-weight: 600; color: #3f3f46; }
.today-time.end { color: #a1a1aa; font-weight: 400; }
.today-time-sep { color: #e4e4e7; font-size: 10px; line-height: 1; }
.today-allday { font-size: 10px; color: #2563eb; font-weight: 600; background: #eff6ff; padding: 1px 6px; border-radius: 3px; }
.today-bar { width: 3px; border-radius: 2px; flex-shrink: 0; }
.today-info { flex: 1; min-width: 0; }
.today-title { font-size: 13px; font-weight: 500; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.today-loc { display: flex; align-items: center; gap: 3px; font-size: 11px; color: #a1a1aa; margin-top: 2px; }

/* Upcoming */
.upcoming-list { display: flex; flex-direction: column; gap: 2px; }
.upcoming-item { display: flex; align-items: flex-start; gap: 8px; padding: 5px 4px; border-radius: 6px; cursor: pointer; transition: background .12s; }
.upcoming-item:hover { background: #f4f4f5; }
.upcoming-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; }
.upcoming-info { flex: 1; min-width: 0; }
.upcoming-title { font-size: 13px; font-weight: 500; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.upcoming-time { font-size: 11px; color: #a1a1aa; }

/* Toolbar */
.toolbar { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.toolbar-left { display: flex; align-items: center; gap: 8px; }
.toolbar-right { display: flex; align-items: center; gap: 8px; }
.cal-title { font-size: 18px; font-weight: 700; margin: 0; min-width: 140px; text-align: center; }

/* Calendar grid */
.cal-grid { display: grid; grid-template-columns: repeat(7,1fr); border: 1px solid #e4e4e7; border-radius: 10px; overflow: hidden; }
.grid-hdr { padding: 8px; text-align: center; font-size: 12px; font-weight: 700; color: #71717a; background: #fafafa; border-bottom: 1px solid #e4e4e7; text-transform: uppercase; letter-spacing: 1px; }
.grid-hdr.weekend { color: #dc2626; background: #fff5f5; }
.grid-cell { min-height: 100px; padding: 4px 5px; border-right: 1px solid #f0f0f0; border-bottom: 1px solid #f0f0f0; cursor: pointer; transition: all .12s; background: #fff; }
.grid-cell:hover { background: #fafbfc; z-index: 1; box-shadow: inset 0 0 0 1px #d4d4d8; }
.grid-cell.other-month { background: #fafafa; opacity: .45; }
.grid-cell.today { background: #eff6ff; }
.grid-cell.selected { background: #dbeafe; box-shadow: inset 0 0 0 2px #3b82f6; }
.grid-cell.weekend:not(.today):not(.selected) { background: #fffbeb; }
.grid-cell:nth-child(7n+7) { border-right: none; }
.cell-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 2px; }
.cell-day { font-size: 13px; font-weight: 600; color: #3f3f46; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; }
.cell-day.today-badge { background: #2563eb; color: #fff; font-weight: 700; }
.cell-count { font-size: 10px; color: #a1a1aa; background: #f4f4f5; border-radius: 8px; padding: 0 5px; line-height: 16px; }
.cell-body { display: flex; flex-direction: column; gap: 1px; }
.ev-chip { font-size: 11px; color: #fff; padding: 1px 5px; border-radius: 3px; cursor: pointer; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; background: var(--c); opacity: .88; transition: opacity .12s; line-height: 1.4; }
.ev-chip:hover { opacity: 1; }
.ev-chip.cancelled { opacity: .4; text-decoration: line-through; }
.ev-time { font-weight: 600; margin-right: 3px; font-size: 10px; opacity: .85; }
.ev-allday { font-weight: 600; margin-right: 3px; font-size: 10px; }
.ev-more { font-size: 10px; color: #3b82f6; padding: 0 4px; font-weight: 500; cursor: pointer; }

/* List view */
.list-title { display: flex; align-items: center; gap: 8px; }
.list-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
.list-time { font-size: 12px; color: #52525b; font-variant-numeric: tabular-nums; }
.badge-allday { font-size: 11px; color: #2563eb; background: #eff6ff; padding: 1px 8px; border-radius: 4px; font-weight: 600; }
.text-muted { color: #a1a1aa; font-size: 12px; }
.cancelled { text-decoration: line-through; opacity: .5; }

/* Day drawer */
.empty-day { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 48px 0; }
.day-events { display: flex; flex-direction: column; gap: 10px; }
.day-card { display: flex; gap: 12px; padding: 12px; border-radius: 10px; border: 1px solid #e4e4e7; cursor: pointer; transition: all .15s; }
.day-card:hover { border-color: #93c5fd; box-shadow: 0 2px 12px rgba(59,130,246,.08); }
.day-card.cancelled { opacity: .5; }
.day-color { width: 4px; border-radius: 2px; flex-shrink: 0; }
.day-info { flex: 1; min-width: 0; }
.day-title-row { display: flex; align-items: center; gap: 6px; margin-bottom: 4px; flex-wrap: wrap; }
.day-title { font-weight: 600; font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.day-meta { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 6px; }
.meta-item { display: flex; align-items: center; gap: 3px; font-size: 12px; color: #71717a; }
.day-tags { display: flex; align-items: center; gap: 6px; }
.day-cal { display: flex; align-items: center; gap: 4px; font-size: 11px; color: #a1a1aa; }

/* Color picker */
.color-picker { display: flex; gap: 8px; flex-wrap: wrap; }
.color-opt { width: 28px; height: 28px; border-radius: 50%; cursor: pointer; border: 3px solid transparent; transition: all .12s; }
.color-opt:hover { transform: scale(1.15); border-color: #d4d4d8; }
.color-opt.sel { border-color: #18181b; transform: scale(1.15); box-shadow: 0 0 0 2px #fff, 0 0 0 4px #18181b; }

/* Global card overrides */
:deep(.t-card) { border-radius: 12px; border: 1px solid #e4e4e7; box-shadow: none; }
:deep(.t-card__header) { font-weight: 600; font-size: 13px; }
:deep(.t-tag) { border-radius: 6px; }
:deep(.t-checkbox__label) { font-size: 13px; }
</style>
