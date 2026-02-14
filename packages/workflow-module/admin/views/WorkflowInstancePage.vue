<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.back()"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #ecfdf5; color: #059669;"><FileSearchIcon :size="24" /></div>
        <div><h2 class="header-title">{{ instance?.definition?.name || '流程详情' }}</h2><p class="header-desc">实例 {{ instance?.id?.slice(0, 8) }} · {{ statusLabel }}</p></div>
      </div>
    </div>
    <div class="detail-grid" v-if="instance">
      <div class="info-card">
        <h3>基本信息</h3>
        <div class="info-row"><span class="info-label">发起人</span><span>{{ instance.initiatorId }}</span></div>
        <div class="info-row"><span class="info-label">业务标识</span><span>{{ instance.businessKey || '-' }}</span></div>
        <div class="info-row"><span class="info-label">当前节点</span><span>{{ instance.currentNodeKey || '已结束' }}</span></div>
        <div class="info-row"><span class="info-label">状态</span><t-tag :theme="statusTheme" variant="light" size="small">{{ statusLabel }}</t-tag></div>
        <div class="info-row"><span class="info-label">创建时间</span><span>{{ new Date(instance.createdAt).toLocaleString() }}</span></div>
        <div class="info-row" v-if="instance.completedAt"><span class="info-label">完成时间</span><span>{{ new Date(instance.completedAt).toLocaleString() }}</span></div>
      </div>
      <div class="timeline-card">
        <h3>审批记录</h3>
        <div class="timeline" v-if="instance.tasks?.length">
          <div class="timeline-item" v-for="t in instance.tasks" :key="t.id">
            <div class="tl-dot" :class="t.status.toLowerCase()"></div>
            <div class="tl-content">
              <div class="tl-title">{{ t.nodeName }} — {{ t.assigneeId }}</div>
              <div class="tl-meta">{{ t.status }} <span v-if="t.comment">· {{ t.comment }}</span></div>
              <div class="tl-time">{{ t.handledAt ? new Date(t.handledAt).toLocaleString() : '待处理' }}</div>
            </div>
          </div>
        </div>
        <div v-else class="empty-hint">暂无审批记录</div>
      </div>
    </div>
    <div v-else class="loading-hint">加载中...</div>
  </div>
</template>
<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { apiGet } from '@product/admin-common';
import { ArrowLeft, FileSearch } from 'lucide-vue-next';
const ArrowLeftIcon = ArrowLeft; const FileSearchIcon = FileSearch;
const route = useRoute(); const instance = ref<any>(null);
const statusLabel = computed(() => {
  const m: Record<string, string> = { RUNNING: '运行中', COMPLETED: '已完成', REJECTED: '已驳回', CANCELLED: '已取消' };
  return m[instance.value?.status] || instance.value?.status || '';
});
const statusTheme = computed(() => {
  const m: Record<string, string> = { RUNNING: 'warning', COMPLETED: 'success', REJECTED: 'danger', CANCELLED: 'default' };
  return m[instance.value?.status] || 'default';
});
onMounted(async () => {
  try { instance.value = await apiGet<any>(`/workflow/instances/${route.params.id}`); } catch {}
});
</script>
<style scoped>
.hr-page { max-width: 1100px; margin: 0 auto; }
.page-header { margin-bottom: 20px; }
.back-btn { display: inline-flex; align-items: center; gap: 4px; background: none; border: none; color: var(--admin-primary-color, #0052d9); cursor: pointer; font-size: 13px; padding: 0; margin-bottom: 12px; }
.back-btn:hover { opacity: 0.7; }
.header-info { display: flex; align-items: center; gap: 14px; }
.header-icon { width: 48px; height: 48px; border-radius: 14px; display: flex; align-items: center; justify-content: center; }
.header-title { font-size: 20px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0; }
.header-desc { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 2px 0 0; }
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.info-card, .timeline-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 20px; }
.info-card h3, .timeline-card h3 { font-size: 15px; font-weight: 600; color: var(--text-primary, #1f2937); margin: 0 0 16px; }
.info-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid var(--border-color, #f3f4f6); font-size: 13px; }
.info-label { color: var(--text-secondary, #6b7280); }
.timeline { display: flex; flex-direction: column; gap: 0; }
.timeline-item { display: flex; gap: 12px; padding: 12px 0; position: relative; }
.timeline-item:not(:last-child)::before { content: ''; position: absolute; left: 5px; top: 28px; bottom: -4px; width: 2px; background: var(--border-color, #e5e7eb); }
.tl-dot { width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0; margin-top: 4px; }
.tl-dot.pending { background: #fbbf24; }
.tl-dot.approved { background: #34d399; }
.tl-dot.rejected { background: #f87171; }
.tl-dot.transferred { background: #60a5fa; }
.tl-content { flex: 1; }
.tl-title { font-size: 13px; font-weight: 600; color: var(--text-primary, #1f2937); }
.tl-meta { font-size: 12px; color: var(--text-secondary, #6b7280); margin-top: 2px; }
.tl-time { font-size: 11px; color: var(--text-secondary, #9ca3af); margin-top: 2px; }
.empty-hint { text-align: center; padding: 30px; color: var(--text-secondary, #6b7280); font-size: 13px; }
.loading-hint { text-align: center; padding: 60px; color: var(--text-secondary); }
@media (max-width: 768px) { .detail-grid { grid-template-columns: 1fr; } }
</style>
