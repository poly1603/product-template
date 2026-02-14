<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><GraduationCap :size="24"/></div><div><h2 class="header-title">培训管理</h2><p class="header-desc">课程管理 · 培训计划 · 报名 · 证书</p></div></div></div>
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
import { GraduationCap, BookOpen, CalendarDays, Award } from 'lucide-vue-next';
const stats=ref([
  {label:'课程总数',value:0,icon:BookOpen,bg:'#dbeafe',color:'#2563eb'},
  {label:'进行中计划',value:0,icon:CalendarDays,bg:'#fef3c7',color:'#d97706'},
  {label:'已发证书',value:0,icon:Award,bg:'#dcfce7',color:'#16a34a'},
]);
const navs=[
  {name:'课程管理',desc:'创建和管理培训课程',path:'/training/courses',icon:BookOpen,bg:'#dbeafe',color:'#2563eb'},
  {name:'培训计划',desc:'排期、报名和签到',path:'/training/plans',icon:CalendarDays,bg:'#fef3c7',color:'#d97706'},
  {name:'证书管理',desc:'颁发和查询培训证书',path:'/training/certificates',icon:Award,bg:'#dcfce7',color:'#16a34a'},
];
onMounted(async()=>{
  try{const r=await apiGet<any>('/training/courses',{params:{pageSize:1}});stats.value[0].value=r.total||0;}catch{}
  try{const r=await apiGet<any>('/training/plans',{params:{status:'PLANNED',pageSize:1}});stats.value[1].value=r.total||0;}catch{}
  try{const r=await apiGet<any>('/training/certificates',{params:{pageSize:1}});stats.value[2].value=r.total||0;}catch{}
});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:24px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:22px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.stat-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:24px}.stat-card{display:flex;align-items:center;gap:14px;padding:18px 20px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.stat-icon{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.stat-val{font-size:22px;font-weight:700;color:var(--text-primary,#1f2937)}.stat-label{font-size:13px;color:var(--text-secondary,#6b7280)}.nav-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.nav-card{padding:24px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);cursor:pointer;transition:all .2s}.nav-card:hover{box-shadow:0 4px 16px rgba(0,0,0,.08);transform:translateY(-2px)}.nav-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;margin-bottom:12px}.nav-name{font-size:15px;font-weight:600;color:var(--text-primary,#1f2937);margin-bottom:4px}.nav-desc{font-size:13px;color:var(--text-secondary,#6b7280)}</style>
