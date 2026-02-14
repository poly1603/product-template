<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/attendance')"><ArrowLeft :size="18"/> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background:#dbeafe;color:#2563eb"><List :size="24"/></div>
        <div><h2 class="header-title">打卡记录</h2><p class="header-desc">考勤管理 · 查看每日签到签退记录</p></div>
      </div>
    </div>
    <div class="filter-bar">
      <t-input v-model="month" placeholder="月份 如 2026-02" style="width:160px" @enter="load"/>
      <t-button theme="primary" @click="load">查询</t-button>
    </div>
    <div class="table-card">
      <t-table :data="list" :columns="columns" :loading="loading" row-key="id" stripe hover>
        <template #checkType="{row}"><t-tag :theme="row.checkType==='CHECK_IN'?'primary':'success'" variant="light" size="small">{{row.checkType==='CHECK_IN'?'签到':'签退'}}</t-tag></template>
        <template #status="{row}"><t-tag :theme="statusTheme(row.status)" variant="light" size="small">{{statusText(row.status)}}</t-tag></template>
        <template #checkTime="{row}">{{new Date(row.checkTime).toLocaleString()}}</template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { ArrowLeft, List } from 'lucide-vue-next';
const loading = ref(false); const list = ref<any[]>([]); const total = ref(0); const page = ref(1); const pageSize = 20;
const month = ref('');
const columns = [
  { colKey: 'date', title: '日期', width: 120, cell: (_h: any, {row}: any) => row.date?.slice(0,10) },
  { colKey: 'checkType', title: '类型', width: 80 },
  { colKey: 'checkTime', title: '打卡时间', width: 180 },
  { colKey: 'status', title: '状态', width: 80 },
  { colKey: 'location', title: '位置', ellipsis: true },
];
function statusTheme(s:string){ return s==='NORMAL'?'success':s==='LATE'?'warning':'danger'; }
function statusText(s:string){ const m:any={NORMAL:'正常',LATE:'迟到',EARLY:'早退',ABSENT:'缺勤',LEAVE:'请假',OVERTIME:'加班'}; return m[s]||s; }
async function load(){ loading.value=true; try{ const r=await apiGet<any>('/attendance/records',{params:{month:month.value||undefined,page:page.value,pageSize}}); list.value=r.items; total.value=r.total; }catch{}finally{loading.value=false;} }
onMounted(()=>load());
</script>
<style scoped>
.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}
</style>
