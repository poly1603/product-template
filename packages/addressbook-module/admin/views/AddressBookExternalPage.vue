<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/addressbook')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dcfce7;color:#16a34a"><UserPlus :size="24"/></div><div><h2 class="header-title">外部联系人</h2><p class="header-desc">通讯录 · 管理外部联系人</p></div><div style="flex:1"></div><t-button theme="primary" @click="openDlg()">新增联系人</t-button></div></div>
    <div class="filter-bar"><t-input v-model="kw" placeholder="搜索姓名/公司..." style="width:240px" @enter="load"/><t-button theme="primary" @click="load">搜索</t-button></div>
    <div class="table-card">
      <t-table :data="list" :columns="cols" :loading="loading" row-key="id" stripe hover>
        <template #actions="{row}"><t-space size="small"><t-button theme="primary" variant="text" size="small" @click="openDlg(row)">编辑</t-button><t-popconfirm content="确定删除？" @confirm="del(row.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></t-space></template>
      </t-table>
      <div style="display:flex;justify-content:flex-end;padding:12px"><t-pagination v-model:current="page" :total="total" :page-size="pageSize" @current-change="load"/></div>
    </div>
    <t-dialog v-model:visible="show" :header="ed?'编辑联系人':'新增联系人'" width="500px" :confirm-btn="{content:ed?'保存':'创建',theme:'primary',loading:saving}" @confirm="save">
      <t-form :data="form" label-width="80px"><t-form-item label="姓名"><t-input v-model="form.name" placeholder="联系人姓名"/></t-form-item><t-form-item label="公司"><t-input v-model="form.company" placeholder="所属公司"/></t-form-item><t-form-item label="职位"><t-input v-model="form.position" placeholder="职位"/></t-form-item><t-form-item label="电话"><t-input v-model="form.phone" placeholder="手机号"/></t-form-item><t-form-item label="邮箱"><t-input v-model="form.email" placeholder="邮箱地址"/></t-form-item><t-form-item label="备注"><t-input v-model="form.remark" placeholder="可选"/></t-form-item></t-form>
    </t-dialog>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';
import { ArrowLeft, UserPlus } from 'lucide-vue-next';
const loading=ref(false);const list=ref<any[]>([]);const total=ref(0);const page=ref(1);const pageSize=20;const kw=ref('');
const show=ref(false);const saving=ref(false);const ed=ref<any>(null);const form=reactive({name:'',company:'',position:'',phone:'',email:'',remark:''});
const cols=[{colKey:'name',title:'姓名',width:100},{colKey:'company',title:'公司',width:150},{colKey:'position',title:'职位',width:100},{colKey:'phone',title:'电话',width:130},{colKey:'email',title:'邮箱',ellipsis:true},{colKey:'actions',title:'操作',width:130}];
function openDlg(r?:any){ed.value=r||null;if(r)Object.assign(form,{name:r.name,company:r.company||'',position:r.position||'',phone:r.phone||'',email:r.email||'',remark:r.remark||''});else Object.assign(form,{name:'',company:'',position:'',phone:'',email:'',remark:''});show.value=true;}
async function save(){if(!form.name){MessagePlugin.warning('姓名必填');return;}saving.value=true;try{if(ed.value){await apiPut(`/addressbook/contacts/${ed.value.id}`,{...form,type:'EXTERNAL'});}else{await apiPost('/addressbook/contacts',{...form,type:'EXTERNAL'});}MessagePlugin.success('操作成功');show.value=false;load();}catch(e:any){MessagePlugin.error(e?.message||'失败');}finally{saving.value=false;}}
async function del(id:string){try{await apiDelete(`/addressbook/contacts/${id}`);MessagePlugin.success('已删除');load();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
async function load(){loading.value=true;try{const r=await apiGet<any>('/addressbook/contacts',{params:{keyword:kw.value||undefined,type:'EXTERNAL',page:page.value,pageSize}});list.value=r.items||r;total.value=r.total||0;}catch{}finally{loading.value=false;}}
onMounted(()=>load());
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.filter-bar{display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap;padding:14px 18px;background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb)}.table-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:4px;overflow:hidden}</style>
