<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/performance')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fce7f3;color:#db2777"><ClipboardCheck :size="24"/></div><div><h2 class="header-title">我的考核</h2><p class="header-desc">绩效考核 · 查看与提交评分</p></div></div></div>
    <div class="filter-bar"><t-select v-model="cycleId" placeholder="选择考核周期" clearable style="width:200px" @change="load"><t-option v-for="c in cycles" :key="c.id" :value="c.id" :label="c.name"/></t-select><t-select v-model="statusF" placeholder="状态" clearable style="width:120px" @change="load"><t-option value="PENDING" label="待评"/><t-option value="SELF_REVIEWED" label="已自评"/><t-option value="COMPLETED" label="已完成"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #cycleName="{row}">{{row.cycle?.name||'-'}}</template>
        <template #totalScore="{row}">{{row.totalScore?Number(row.totalScore).toFixed(1):'-'}}</template>
        <template #status="{row}"><t-tag :theme="rsMap[row.status]?.theme||'default'" variant="light" size="small">{{rsMap[row.status]?.label||row.status}}</t-tag></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑考核':'新建考核'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="周期"><t-select v-model="form.cycleId" placeholder="选择周期"><t-option v-for="c in cycles" :key="c.id" :value="c.id" :label="c.name"/></t-select></t-form-item><t-form-item label="姓名"><t-input v-model="form.userName"/></t-form-item><t-form-item label="部门"><t-input v-model="form.department"/></t-form-item><t-form-item label="自评"><t-textarea v-model="form.selfComment" :autosize="{minRows:2,maxRows:4}"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="PENDING" label="待评"/><t-option value="SELF_REVIEWED" label="已自评"/><t-option value="COMPLETED" label="已完成"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, ClipboardCheck } from 'lucide-vue-next';
const rsMap:Record<string,{label:string;theme:string}>={PENDING:{label:'待评',theme:'warning'},SELF_REVIEWED:{label:'已自评',theme:'primary'},MANAGER_REVIEWED:{label:'已上评',theme:'success'},COMPLETED:{label:'已完成',theme:'success'}};
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const cycleId=ref('');const statusF=ref('');const cycles=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({cycleId:'',userId:'',userName:'',department:'',selfComment:'',status:'PENDING'});
const cols=[{colKey:'userName',title:'姓名',width:100},{colKey:'department',title:'部门',width:100},{colKey:'cycleName',title:'考核周期',ellipsis:true},{colKey:'totalScore',title:'总分',width:80},{colKey:'rank',title:'等级',width:70},{colKey:'status',title:'状态',width:80},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{cycleId:r.cycleId,userId:r.userId,userName:r.userName||'',department:r.department||'',selfComment:r.selfComment||'',status:r.status});else Object.assign(form,{cycleId:'',userId:'',userName:'',department:'',selfComment:'',status:'PENDING'});show.value=true;}
async function save(){if(!form.cycleId||!form.userName){MessagePlugin.warning('请填写周期和姓名');return;}saving.value=true;try{const d={...form,userId:form.userId||'system'};if(ed.value){await apiPut(`/performance/reviews/${ed.value.id}`,d);}else{await apiPost('/performance/reviews',d);}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/performance/reviews/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/performance/reviews',{params:{cycleId:cycleId.value||undefined,status:statusF.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{const r=await apiGet<any>('/performance/cycles',{params:{pageSize:100}});cycles.value=r.items||[];}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
