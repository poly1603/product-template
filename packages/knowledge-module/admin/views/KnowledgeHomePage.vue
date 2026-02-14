<template>
  <div class="hr-page">
    <div class="page-header"><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><BookOpen :size="24"/></div><div><h2 class="header-title">知识库</h2><p class="header-desc">企业知识管理与共享平台</p></div></div></div>
    <div class="card-grid">
      <div class="action-card" @click="$router.push('/knowledge/articles')"><div class="action-icon" style="background:#dcfce7;color:#16a34a"><FileText :size="20"/></div><div class="action-label">文章列表</div><div class="action-desc">查看所有知识文章</div></div>
      <div class="action-card" @click="$router.push('/knowledge/categories')"><div class="action-icon" style="background:#fef3c7;color:#d97706"><FolderTree :size="20"/></div><div class="action-label">分类管理</div><div class="action-desc">管理知识分类</div></div>
    </div>
    <div style="margin-top:20px"><h3 style="font-size:16px;font-weight:600;margin-bottom:12px">最新文章</h3>
      <div v-for="a in recent" :key="a.id" class="article-item" @click="$router.push(`/knowledge/articles/${a.id}`)">
        <div class="article-title">{{a.title}}</div>
        <div class="article-meta">{{a.category?.name||'未分类'}} · 浏览 {{a.viewCount}} · {{new Date(a.publishedAt||a.createdAt).toLocaleDateString()}}</div>
      </div>
      <div v-if="!recent.length" style="text-align:center;padding:40px;color:#9ca3af;font-size:13px">暂无文章</div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { apiGet } from '@product/admin-common';
import { BookOpen, FileText, FolderTree } from 'lucide-vue-next';
const recent=ref<any[]>([]);
onMounted(async()=>{try{const r=await apiGet<any>('/knowledge/articles',{params:{pageSize:10}});recent.value=r.items||[];}catch{}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}.action-card{padding:18px;border-radius:14px;background:var(--bg-container,#fff);border:1px solid var(--border-color,#e5e7eb);cursor:pointer;transition:all .2s}.action-card:hover{box-shadow:0 4px 16px rgba(0,0,0,.06);transform:translateY(-2px)}.action-icon{width:40px;height:40px;border-radius:10px;display:flex;align-items:center;justify-content:center;margin-bottom:10px}.action-label{font-size:14px;font-weight:600;color:var(--text-primary,#1f2937)}.action-desc{font-size:12px;color:var(--text-secondary,#6b7280);margin-top:2px}.article-item{padding:14px 18px;background:var(--bg-container,#fff);border:1px solid var(--border-color,#e5e7eb);border-radius:10px;margin-bottom:8px;cursor:pointer;transition:box-shadow .2s}.article-item:hover{box-shadow:0 2px 8px rgba(0,0,0,.06)}.article-title{font-size:14px;font-weight:500;color:var(--text-primary,#1f2937)}.article-meta{font-size:12px;color:var(--text-secondary,#6b7280);margin-top:4px}</style>
