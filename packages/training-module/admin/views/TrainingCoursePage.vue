<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/training')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><BookOpen :size="24"/></div><div><h2 class="header-title">课程管理</h2><p class="header-desc">培训管理 · 课程创建与维护</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新建课程</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索课程..." style="width:200px" @enter="load"/><t-select v-model="statusF" placeholder="状态" clearable style="width:120px" @change="load"><t-option value="DRAFT" label="草稿"/><t-option value="PUBLISHED" label="已发布"/><t-option value="ARCHIVED" label="已归档"/></t-select><t-button theme="primary" @click="load">查询</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #status="{row}"><t-tag :theme="row.status==='PUBLISHED'?'success':row.status==='DRAFT'?'default':'warning'" variant="light" size="small">{{row.status==='PUBLISHED'?'已发布':row.status==='DRAFT'?'草稿':'已归档'}}</t-tag></template>
        <template #duration="{row}">{{row.duration?`${row.duration}h`:'—'}}</template>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑课程':'新建课程'" width="540px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="标题"><t-input v-model="form.title"/></t-form-item><t-form-item label="编码"><t-input v-model="form.code"/></t-form-item><t-form-item label="分类"><t-input v-model="form.category"/></t-form-item><t-form-item label="讲师"><t-input v-model="form.instructor"/></t-form-item><t-form-item label="时长(h)"><t-input-number v-model="form.duration" :min="0" style="width:100%"/></t-form-item><t-form-item label="人数上限"><t-input-number v-model="form.maxStudents" :min="0" style="width:100%"/></t-form-item><t-form-item label="描述"><t-textarea v-model="form.description" :autosize="{minRows:2,maxRows:4}"/></t-form-item><t-form-item label="状态"><t-select v-model="form.status"><t-option value="DRAFT" label="草稿"/><t-option value="PUBLISHED" label="发布"/></t-select></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, BookOpen } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');const statusF=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({title:'',code:'',category:'',instructor:'',duration:0,maxStudents:0,description:'',status:'DRAFT'});
const cols=[{colKey:'code',title:'编码',width:100},{colKey:'title',title:'课程名称',ellipsis:true},{colKey:'category',title:'分类',width:90},{colKey:'instructor',title:'讲师',width:90},{colKey:'duration',title:'时长',width:70},{colKey:'status',title:'状态',width:80},{colKey:'actions',title:'操作',width:140}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{title:r.title,code:r.code,category:r.category||'',instructor:r.instructor||'',duration:r.duration||0,maxStudents:r.maxStudents||0,description:r.description||'',status:r.status});else Object.assign(form,{title:'',code:'',category:'',instructor:'',duration:0,maxStudents:0,description:'',status:'DRAFT'});show.value=true;}
async function save(){if(!form.title||!form.code){MessagePlugin.warning('请填写标题和编码');return;}saving.value=true;try{const d={...form,createdBy:'system'};if(ed.value){await apiPut(`/training/courses/${ed.value.id}`,d);}else{await apiPost('/training/courses',d);}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/training/courses/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/training/courses',{params:{keyword:kw.value||undefined,status:statusF.value||undefined,page:page.value,pageSize}});list.value=r.items;total.value=r.total;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
