<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><UserCheck :size="24"/></div><div><h2 class="header-title">访客管理</h2><p class="header-desc">预约登记 · 到访签到 · 黑名单管理</p></div></div></div>
    <div class="stat-grid">
      <div class="stat-card" v-for="s in stats" :key="s.label"><div class="stat-icon" :style="{background:s.bg,color:s.color}"><component :is="s.icon" :size="20"/></div><div><div class="stat-val">{{s.value}}</div><div class="stat-label">{{s.label}}</div></div></div>
    </div>
    <div class="nav-grid">
      <div class="nav-card" v-for="n in navs" :key="n.path" @click="$router.push(n.path)"><div class="nav-icon" :style="{background:n.bg,color:n.color}"><component :is="n.icon" :size="22"/></div><div class="nav-name">{{n.name}}</div><div class="nav-desc">{{n.desc}}</div></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { UserCheck, ClipboardList, LogIn, ShieldBan } from 'lucide-vue-next';
const stats=ref([
  {label:'待审批预约',value:0,icon:ClipboardList,bg:'#fef3c7',color:'#d97706'},
  {label:'今日到访',value:0,icon:LogIn,bg:'#dcfce7',color:'#16a34a'},
  {label:'在访中',value:0,icon:UserCheck,bg:'#dbeafe',color:'#2563eb'},
  {label:'黑名单',value:0,icon:ShieldBan,bg:'#fce7f3',color:'#db2777'},
]);
const navs=[
  {name:'预约管理',desc:'访客预约登记与审批',path:'/visitor/registrations',icon:ClipboardList,bg:'#fef3c7',color:'#d97706'},
  {name:'到访记录',desc:'签到签退与历史记录',path:'/visitor/records',icon:LogIn,bg:'#dcfce7',color:'#16a34a'},
  {name:'黑名单',desc:'禁止来访人员管理',path:'/visitor/blacklist',icon:ShieldBan,bg:'#fce7f3',color:'#db2777'},
];
onMounted(async()=>{
  try{const r=await apiGet<any>('/visitor/registrations',{params:{status:'PENDING',pageSize:1}});stats.value[0].value=r.total||0;}catch{}
  try{const r=await apiGet<any>('/visitor/records',{params:{pageSize:1}});stats.value[1].value=r.total||0;}catch{}
  try{const r=await apiGet<any>('/visitor/registrations',{params:{status:'CHECKED_IN',pageSize:1}});stats.value[2].value=r.total||0;}catch{}
  try{const r=await apiGet<any>('/visitor/blacklist',{params:{pageSize:1}});stats.value[3].value=r.total||0;}catch{}
});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:24px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:22px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.stat-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px}.stat-card{display:flex;align-items:center;gap:14px;padding:18px 20px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.stat-icon{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.stat-val{font-size:22px;font-weight:700;color:var(--text-primary,#1f2937)}.stat-label{font-size:13px;color:var(--text-secondary,#6b7280)}.nav-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.nav-card{padding:24px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);cursor:pointer;transition:all .2s}.nav-card:hover{box-shadow:0 4px 16px rgba(0,0,0,.08);transform:translateY(-2px)}.nav-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;margin-bottom:12px}.nav-name{font-size:15px;font-weight:600;color:var(--text-primary,#1f2937);margin-bottom:4px}.nav-desc{font-size:13px;color:var(--text-secondary,#6b7280)}</style>
