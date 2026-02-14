<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/expense')"><ArrowLeft :size="18"/> 返回</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><Plus :size="24"/></div><div><h2 class="header-title">新建报销</h2><p class="header-desc">报销管理 · 创建报销申请单</p></div></div></div>
    <div class="form-card">
      <t-form :data="form" label-width="80px">
        <t-form-item label="标题"><t-input v-model="form.title" placeholder="报销标题" :maxlength="100"/></t-form-item>
        <t-form-item label="备注"><t-textarea v-model="form.remark" placeholder="备注说明" :autosize="{minRows:2,maxRows:4}"/></t-form-item>
        <t-form-item label="费用明细">
          <div style="width:100%">
            <div v-for="(item,i) in form.items" :key="i" style="display:flex;gap:8px;margin-bottom:8px;align-items:center">
              <t-select v-model="item.categoryId" placeholder="类别" style="width:160px"><t-option v-for="c in cats" :key="c.id" :value="c.id" :label="c.name"/></t-select>
              <t-input-number v-model="item.amount" :min="0" :decimal-places="2" placeholder="金额" style="width:130px"/>
              <t-input v-model="item.date" placeholder="日期 2026-01-01" style="width:140px"/>
              <t-input v-model="item.description" placeholder="说明" style="flex:1"/>
              <t-button theme="danger" variant="text" @click="form.items.splice(i,1)">删除</t-button>
            </div>
            <t-button variant="dashed" @click="form.items.push({categoryId:'',amount:0,date:'',description:''})">+ 添加明细</t-button>
          </div>
        </t-form-item>
        <t-form-item><t-button theme="primary" :loading="saving" @click="submit">提交报销</t-button><t-button variant="outline" :loading="saving" @click="saveDraft" style="margin-left:8px">保存草稿</t-button></t-form-item>
      </t-form>
    </div>
  </div>
</template>
<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost } from '@product/admin-common';
import { ArrowLeft, Plus } from 'lucide-vue-next';
const router=useRouter(); const saving=ref(false); const cats=ref<any[]>([]);
const form=reactive({title:'',remark:'',items:[{categoryId:'',amount:0,date:'',description:''}] as any[]});
async function saveDraft(){if(!form.title){MessagePlugin.warning('请填写标题');return;}saving.value=true;try{await apiPost('/expense/reports',{title:form.title,remark:form.remark,items:form.items.filter((i:any)=>i.categoryId&&i.amount)});MessagePlugin.success('已保存草稿');router.push('/expense/list');}catch(e:any){MessagePlugin.error(e?.message||'保存失败');}finally{saving.value=false;}}
async function submit(){if(!form.title){MessagePlugin.warning('请填写标题');return;}saving.value=true;try{const r=await apiPost<any>('/expense/reports',{title:form.title,remark:form.remark,items:form.items.filter((i:any)=>i.categoryId&&i.amount)});await apiPost(`/expense/reports/${r.id}/submit`);MessagePlugin.success('已提交');router.push('/expense/list');}catch(e:any){MessagePlugin.error(e?.message||'提交失败');}finally{saving.value=false;}}
onMounted(async()=>{try{cats.value=await apiGet<any[]>('/expense/categories');}catch{}});
</script>
<style scoped>.hr-page{max-width:1100px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0}.form-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px}</style>
