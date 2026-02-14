<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><Package :size="24"/></div><div><h2 class="header-title">资产管理</h2><p class="header-desc">固定资产登记、领用与归还</p></div></div></div>
    <div class="card-grid">
      <div class="action-card" @click="$router.push('/assets/list')"><div class="action-icon" style="background:#dbeafe;color:#2563eb"><List :size="20"/></div><div class="action-label">资产列表</div><div class="action-desc">查看所有资产</div></div>
      <div class="action-card" @click="$router.push('/assets/allocation')"><div class="action-icon" style="background:#dcfce7;color:#16a34a"><ArrowLeftRight :size="20"/></div><div class="action-label">领用归还</div><div class="action-desc">资产领用与归还</div></div>
      <div class="action-card" @click="$router.push('/assets/categories')"><div class="action-icon" style="background:#f3f4f6;color:#4b5563"><Settings :size="20"/></div><div class="action-label">资产分类</div><div class="action-desc">管理分类</div></div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { Package, List, ArrowLeftRight, Settings } from 'lucide-vue-next';
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}.action-card{padding:18px;border-radius:14px;background:var(--bg-container,#fff);border:1px solid var(--border-color,#e5e7eb);cursor:pointer;transition:all .2s}.action-card:hover{box-shadow:0 4px 16px rgba(0,0,0,.06);transform:translateY(-2px)}.action-icon{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;margin-bottom:10px}.action-label{font-size:14px;font-weight:600;color:var(--text-primary,#1f2937)}.action-desc{font-size:12px;color:var(--text-secondary,#6b7280);margin-top:2px}</style>
