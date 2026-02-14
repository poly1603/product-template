<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/tasks')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><LayoutDashboard :size="24"/></div><div><h2 class="header-title">{{board.name||'任务看板'}}</h2><p class="header-desc">任务协作 · {{board.description||'看板视图'}}</p></div><div style="flex:1"></div><t-button theme="primary" size="small" @click="openDlg()">新增任务</t-button></div></div>
    <div class="board">
      <div v-for="col in boardCols" :key="col.key" class="board-col">
        <div class="col-header"><span class="col-title">{{col.label}}</span><span class="col-count">{{grouped[col.key]?.length||0}}</span></div>
        <div class="col-body">
          <div v-for="t in (grouped[col.key]||[])" :key="t.id" class="task-card" @click="openEdit(t)">
            <div class="task-title">{{t.title}}</div>
            <div class="task-meta"><t-tag :theme="pTheme(t.priority)" variant="light" size="small">{{t.priority}}</t-tag></div>
          </div>
          <div v-if="!(grouped[col.key]||[]).length" class="empty-col">暂无</div>
        </div>
      </div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑任务':'新增任务'" width="460px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="标题"><t-input v-model="form.title" placeholder="任务标题"/></t-form-item><t-form-item label="状态"><t-select v-model="form.state"><t-option value="TODO" label="待办"/><t-option value="IN_PROGRESS" label="进行中"/><t-option value="DONE" label="已完成"/></t-select></t-form-item><t-form-item label="优先级"><t-select v-model="form.priority"><t-option value="LOW" label="低"/><t-option value="MEDIUM" label="中"/><t-option value="HIGH" label="高"/></t-select></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" placeholder="任务描述" :autosize="{minRows:2,maxRows:4}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut } from '@product/admin-common';
import { ArrowLeft, LayoutDashboard } from 'lucide-vue-next';
const route=useRoute();const id=route.params.id as string;const board=ref<any>({});const tasks=ref<any[]>([]);const lists=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({title:'',state:'TODO',priority:'MEDIUM',description:''});
const boardCols=[{key:'TODO',label:'待办'},{key:'IN_PROGRESS',label:'进行中'},{key:'DONE',label:'已完成'}];
const grouped=computed(()=>{const m:any={};boardCols.forEach(c=>m[c.key]=[]);tasks.value.forEach(t=>{if(m[t.state])m[t.state].push(t);else m['TODO'].push(t);});return m;});
function pTheme(p:string){return p==='HIGH'?'danger':p==='MEDIUM'?'warning':'default';}
function openDlg(){ed.value=null;Object.assign(form,{title:'',state:'TODO',priority:'MEDIUM',description:''});show.value=true;}
function openEdit(t:any){ed.value=t;Object.assign(form,{title:t.title,state:t.state,priority:t.priority,description:t.description||''});show.value=true;}
async function save(){if(!form.title){MessagePlugin.warning('标题必填');return;}saving.value=true;try{if(ed.value){await apiPut(`/tasks/items/${ed.value.id}`,{...form});}else{const listId=lists.value[0]?.id;if(!listId){MessagePlugin.warning('看板无列表，请先创建');saving.value=false;return;}await apiPost(`/tasks/lists/${listId}/items`,{...form});}MessagePlugin.success('操作成功');show.value=false;loadBoard();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function loadBoard(){try{const detail=await apiGet<any>(`/tasks/boards/${id}`);board.value=detail;lists.value=detail.lists||[];const all:any[]=[];(detail.lists||[]).forEach((l:any)=>{(l.tasks||[]).forEach((t:any)=>{all.push({...t,listId:l.id,listName:l.name});});});tasks.value=all;}catch{}}
onMounted(()=>loadBoard());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.board{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.board-col{background:var(--bg-container-hover,#f9fafb);border-radius:14px;padding:12px;min-height:300px}.col-header{display:flex;align-items:center;gap:8px;margin-bottom:12px;padding:0 4px}.col-title{font-size:14px;font-weight:600;color:var(--text-primary,#1f2937)}.col-count{font-size:12px;background:var(--bg-container,#fff);border-radius:10px;padding:1px 8px;color:var(--text-secondary,#6b7280)}.col-body{display:flex;flex-direction:column;gap:8px}.task-card{background:var(--bg-container,#fff);border:1px solid var(--border-color,#e5e7eb);border-radius:10px;padding:12px;cursor:pointer;transition:box-shadow .2s}.task-card:hover{box-shadow:0 2px 8px rgba(0,0,0,.06)}.task-title{font-size:13px;font-weight:500;color:var(--text-primary,#1f2937);margin-bottom:6px}.task-meta{display:flex;gap:6px}.empty-col{text-align:center;color:var(--text-secondary,#6b7280);font-size:12px;padding:20px}</style>
