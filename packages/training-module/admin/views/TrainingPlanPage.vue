<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/training')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#fef3c7;color:#d97706"><CalendarDays :size="24"/></div><div><h2 class="header-title">培训计划</h2><p class="header-desc">培训管理 · 排期与报名</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建计划</t-button></div></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #courseName="{row}">{{row.course?.title||'-'}}</template>
        <template #dateRange="{row}">{{new Date(row.startDate).toLocaleDateString()}} ~ {{new Date(row.endDate).toLocaleDateString()}}</template>
        <template #enrollCount="{row}">{{row._count?.enrollments||0}}</template>
        <template #status="{row}"><t-tag :theme="row.status==='PLANNED'?'primary':row.status==='COMPLETED'?'success':'default'" variant="light" size="small">{{row.status}}</t-tag></template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑计划':'新建计划'" width="540px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="标题"><t-input v-model="form.title"/></t-form-item><t-form-item label="课程"><t-select v-model="form.courseId" placeholder="选择课程"><t-option v-for="c in courses" :key="c.id" :value="c.id" :label="c.title"/></t-select></t-form-item><t-form-item label="开始日期"><t-date-picker v-model="form.startDate" style="width:100%"/></t-form-item><t-form-item label="结束日期"><t-date-picker v-model="form.endDate" style="width:100%"/></t-form-item><t-form-item label="地点"><t-input v-model="form.location"/></t-form-item><t-form-item label="预算"><t-input-number v-model="form.budget" :min="0" :decimal-places="2" style="width:100%"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="PLANNED" label="计划中"/><t-option value="IN_PROGRESS" label="进行中"/><t-option value="COMPLETED" label="已完成"/></t-select></t-form-item><t-form-item label="备注"><t-textarea v-model="form.remark" :autosize="{minRows:2,maxRows:3}"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, CalendarDays } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const courses=ref<any[]>([]);
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({title:'',courseId:'',startDate:'',endDate:'',location:'',budget:0,status:'PLANNED',remark:''});
const cols=[{colKey:'title',title:'计划名称',ellipsis:true},{colKey:'courseName',title:'课程',width:120},{colKey:'dateRange',title:'日期范围',width:200},{colKey:'location',title:'地点',width:100},{colKey:'enrollCount',title:'报名数',width:70},{colKey:'status',title:'状态',width:90},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{title:r.title,courseId:r.courseId,startDate:r.startDate?.slice(0,10)||'',endDate:r.endDate?.slice(0,10)||'',location:r.location||'',budget:Number(r.budget)||0,status:r.status,remark:r.remark||''});else Object.assign(form,{title:'',courseId:'',startDate:'',endDate:'',location:'',budget:0,status:'PLANNED',remark:''});show.value=true;}
async function save(){if(!form.title||!form.courseId){MessagePlugin.warning('请填写标题和课程');return;}saving.value=true;try{const d={...form,createdBy:'system'};if(ed.value){await apiPut(`/training/plans/${ed.value.id}`,d);}else{await apiPost('/training/plans',d);}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/training/plans/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/training/plans',{params:{page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(async()=>{try{const r=await apiGet<any>('/training/courses',{params:{pageSize:200}});courses.value=r.items||[];}catch{}load();});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
