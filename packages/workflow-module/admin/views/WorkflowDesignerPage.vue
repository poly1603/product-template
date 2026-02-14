<template>
  <div class="hr-page">
    <div class="page-header">
      <button class="back-btn" @click="$router.push('/workflow/definitions')"><ArrowLeftIcon :size="18" /> 返回</button>
      <div class="header-info">
        <div class="header-icon" style="background: #f5f3ff; color: #7c3aed;"><PenToolIcon :size="24" /></div>
        <div><h2 class="header-title">{{ def?.name || '流程设计' }}</h2><p class="header-desc">编辑流程节点和连线 · 版本 v{{ def?.version || 1 }}</p></div>
      </div>
    </div>
    <div class="form-card" v-if="def">
      <div class="card-section">
        <h3>基本信息</h3>
        <t-form :data="def" label-width="80px">
          <t-form-item label="流程名称"><t-input v-model="def.name" /></t-form-item>
          <t-form-item label="分类"><t-input v-model="def.category" /></t-form-item>
          <t-form-item label="描述"><t-textarea v-model="def.description" :autosize="{ minRows: 2 }" /></t-form-item>
        </t-form>
      </div>
      <div class="card-section">
        <div class="section-header"><h3>节点列表</h3><t-button size="small" variant="outline" @click="addNode">添加节点</t-button></div>
        <div class="node-list">
          <div class="node-item" v-for="(n, i) in nodes" :key="i">
            <t-input v-model="n.nodeKey" placeholder="nodeKey" size="small" style="width:100px" />
            <t-input v-model="n.name" placeholder="节点名称" size="small" style="width:120px" />
            <t-select v-model="n.type" size="small" style="width:110px"><t-option v-for="t in nodeTypes" :key="t" :value="t" :label="t" /></t-select>
            <t-input v-model="n.assigneeId" placeholder="审批人ID" size="small" style="width:140px" />
            <t-button size="small" theme="danger" variant="text" @click="nodes.splice(i, 1)">删除</t-button>
          </div>
        </div>
      </div>
      <div class="card-section">
        <div class="section-header"><h3>连线列表</h3><t-button size="small" variant="outline" @click="addEdge">添加连线</t-button></div>
        <div class="node-list">
          <div class="node-item" v-for="(e, i) in edges" :key="i">
            <t-input v-model="e.sourceNodeKey" placeholder="源节点key" size="small" style="width:120px" />
            <span style="color:var(--text-secondary)">→</span>
            <t-input v-model="e.targetNodeKey" placeholder="目标节点key" size="small" style="width:120px" />
            <t-input v-model="e.label" placeholder="标签" size="small" style="width:100px" />
            <t-button size="small" theme="danger" variant="text" @click="edges.splice(i, 1)">删除</t-button>
          </div>
        </div>
      </div>
      <div class="card-actions">
        <t-button theme="primary" :loading="saving" @click="save">保存</t-button>
      </div>
    </div>
    <div v-else class="loading-hint">加载中...</div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPut } from '@product/admin-common';
import { ArrowLeft, PenTool } from 'lucide-vue-next';
const ArrowLeftIcon = ArrowLeft; const PenToolIcon = PenTool;
const route = useRoute(); const router = useRouter();
const def = ref<any>(null); const nodes = ref<any[]>([]); const edges = ref<any[]>([]); const saving = ref(false);
const nodeTypes = ['START', 'END', 'APPROVAL', 'CC', 'CONDITION', 'COUNTERSIGN'];
function addNode() { nodes.value.push({ nodeKey: '', name: '', type: 'APPROVAL', assigneeId: '', sortOrder: nodes.value.length }); }
function addEdge() { edges.value.push({ sourceNodeKey: '', targetNodeKey: '', label: '', sortOrder: edges.value.length }); }
async function load() {
  try {
    const d = await apiGet<any>(`/workflow/definitions/${route.params.id}`);
    def.value = d;
    nodes.value = (d.nodes || []).map((n: any) => ({ nodeKey: n.nodeKey, name: n.name, type: n.type, assigneeType: n.assigneeType, assigneeId: n.assigneeId || '', config: n.config, posX: n.posX, posY: n.posY, sortOrder: n.sortOrder }));
    edges.value = (d.edges || []).map((e: any) => ({ sourceNodeKey: e.sourceNodeKey, targetNodeKey: e.targetNodeKey, conditionExpr: e.conditionExpr, label: e.label || '', sortOrder: e.sortOrder }));
  } catch (e: any) { MessagePlugin.error(e?.message || '加载失败'); }
}
async function save() {
  saving.value = true;
  try {
    await apiPut(`/workflow/definitions/${route.params.id}`, { name: def.value.name, category: def.value.category, description: def.value.description, nodes: nodes.value.map((n, i) => ({ ...n, sortOrder: i })), edges: edges.value.map((e, i) => ({ ...e, sortOrder: i })) });
    MessagePlugin.success('保存成功'); await load();
  } catch (e: any) { MessagePlugin.error(e?.message || '保存失败'); } finally { saving.value = false; }
}
onMounted(load);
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
.form-card { background: var(--bg-container, #fff); border-radius: 14px; border: 1px solid var(--border-color, #e5e7eb); padding: 24px; }
.card-section { margin-bottom: 24px; }
.card-section h3 { font-size: 15px; font-weight: 600; color: var(--text-primary, #1f2937); margin: 0 0 12px; }
.section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
.section-header h3 { margin: 0; }
.node-list { display: flex; flex-direction: column; gap: 8px; }
.node-item { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.card-actions { display: flex; justify-content: flex-end; gap: 10px; padding-top: 16px; border-top: 1px solid var(--border-color, #e5e7eb); }
.loading-hint { text-align: center; padding: 60px; color: var(--text-secondary); }
</style>
