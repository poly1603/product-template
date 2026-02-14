<template>
  <div class="hr-page">
    <div class="page-header">
      <div class="header-info">
        <div class="header-icon" style="background: #f0f9ff; color: #0284c7;"><GitBranchIcon :size="28" /></div>
        <div><h2 class="header-title">工作流引擎</h2><p class="header-desc">流程定义、审批任务、实例管理</p></div>
      </div>
    </div>
    <div class="stat-row">
      <div class="stat-card" @click="$router.push('/workflow/tasks')"><div class="stat-icon pending"><ClipboardListIcon :size="22" /></div><div class="stat-body"><span class="stat-value">{{ stats.pendingCount }}</span><span class="stat-label">待办任务</span></div></div>
      <div class="stat-card" @click="$router.push('/workflow/definitions')"><div class="stat-icon defs"><LayersIcon :size="22" /></div><div class="stat-body"><span class="stat-value">{{ stats.definitionCount }}</span><span class="stat-label">流程定义</span></div></div>
      <div class="stat-card"><div class="stat-icon running"><PlayIcon :size="22" /></div><div class="stat-body"><span class="stat-value">{{ stats.runningCount }}</span><span class="stat-label">运行中</span></div></div>
    </div>
    <div class="section-title">快捷操作</div>
    <div class="card-grid">
      <div class="action-card" v-for="a in actions" :key="a.path" @click="$router.push(a.path)">
        <div class="action-icon" :style="{ background: a.bg, color: a.color }"><component :is="a.icon" :size="22" /></div>
        <div class="action-label">{{ a.label }}</div>
        <div class="action-desc">{{ a.desc }}</div>
      </div>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted, markRaw } from 'vue';
import { apiGet } from '@product/admin-common';
import { GitBranch, ClipboardList, Layers, Play, ListChecks, PlusCircle, FileSearch } from 'lucide-vue-next';
const GitBranchIcon = GitBranch; const ClipboardListIcon = ClipboardList; const LayersIcon = Layers; const PlayIcon = Play;
const stats = reactive({ pendingCount: 0, definitionCount: 0, runningCount: 0 });
const actions = [
  { label: '流程定义', desc: '查看和管理所有流程模板', path: '/workflow/definitions', icon: markRaw(Layers), bg: '#eff6ff', color: '#3b82f6' },
  { label: '我的待办', desc: '处理待审批的任务', path: '/workflow/tasks', icon: markRaw(ClipboardList), bg: '#fef3c7', color: '#d97706' },
  { label: '新建流程', desc: '创建新的流程定义', path: '/workflow/definitions?action=create', icon: markRaw(PlusCircle), bg: '#dcfce7', color: '#16a34a' },
];
onMounted(async () => {
  try { const s = await apiGet<any>('/workflow/stats'); stats.pendingCount = s.pendingCount || 0; } catch {}
  try { const d = await apiGet<any>('/workflow/definitions?pageSize=1'); stats.definitionCount = d.total || 0; } catch {}
});
</script>
<style scoped>
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 24px; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 56px; height: 56px; border-radius: 16px; display: flex; align-items: center; justify-content: center; }
.header-title { font-size: 22px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.stat-row { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 28px; }
.stat-card { display: flex; align-items: center; gap: 14px; padding: 20px; border-radius: 14px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); cursor: pointer; transition: box-shadow 0.2s; }
.stat-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); }
.stat-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.stat-icon.pending { background: #fef3c7; color: #d97706; }
.stat-icon.defs { background: #dbeafe; color: #3b82f6; }
.stat-icon.running { background: #dcfce7; color: #16a34a; }
.stat-body { display: flex; flex-direction: column; }
.stat-value { font-size: 26px; font-weight: 700; color: var(--text-primary, #1f2937); line-height: 1.1; }
.stat-label { font-size: 12px; color: var(--text-secondary, #6b7280); margin-top: 2px; }
.section-title { font-size: 15px; font-weight: 600; color: var(--text-primary, #1f2937); margin-bottom: 14px; }
.card-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 16px; }
.action-card { padding: 20px; border-radius: 14px; background: var(--bg-container, #fff); border: 1px solid var(--border-color, #e5e7eb); cursor: pointer; transition: all 0.2s; }
.action-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.06); transform: translateY(-2px); }
.action-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 12px; }
.action-label { font-size: 15px; font-weight: 600; color: var(--text-primary, #1f2937); margin-bottom: 4px; }
.action-desc { font-size: 12px; color: var(--text-secondary, #6b7280); }
</style>
