<template>
  <div class="hr-page">
    <div class="page-header"><button class="back-btn" @click="$router.push('/knowledge/articles')"><ArrowLeft :size="18"/> 返回文章列表</button><div class="header-info"><div class="header-icon" style="background:#dbeafe;color:#2563eb"><BookOpen :size="24"/></div><div><h2 class="header-title">{{article.title||'文章详情'}}</h2><p class="header-desc"><t-tag v-if="article.status" :theme="article.status==='PUBLISHED'?'success':'default'" variant="light" size="small">{{article.status==='PUBLISHED'?'已发布':'草稿'}}</t-tag> · {{article.category?.name||'未分类'}} · 浏览 {{article.viewCount||0}}</p></div></div></div>
    <div class="detail-card" v-if="article.id">
      <div class="meta-row"><span>作者：{{article.authorId}}</span><span v-if="article.publishedAt">发布于 {{new Date(article.publishedAt).toLocaleDateString()}}</span><span v-if="article.tags">标签：{{article.tags}}</span></div>
      <div v-if="article.summary" class="summary-block">📋 {{article.summary}}</div>
      <div class="content-block" v-html="renderContent(article.content||'')"></div>
    </div>
    <div class="section-title"><MessageSquare :size="18"/> 评论 ({{comments.length}})</div>
    <div class="comment-card" v-for="c in comments" :key="c.id">
      <div class="comment-header"><span class="comment-user">{{c.userId}}</span><span class="comment-time">{{new Date(c.createdAt).toLocaleString()}}</span><t-popconfirm content="确定删除？" @confirm="delComment(c.id)"><t-button theme="danger" variant="text" size="small">删除</t-button></t-popconfirm></div>
      <div class="comment-body">{{c.content}}</div>
    </div>
    <div class="add-comment"><t-textarea v-model="newComment" placeholder="发表评论..." :autosize="{minRows:2,maxRows:4}"/><t-button theme="primary" :loading="posting" style="margin-top:8px" @click="postComment">发表评论</t-button></div>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, apiDelete } from '@product/admin-common';
import { ArrowLeft, BookOpen, MessageSquare } from 'lucide-vue-next';
const route=useRoute();const id=route.params.id as string;
const article=ref<any>({});const comments=ref<any[]>([]);const newComment=ref('');const posting=ref(false);
function renderContent(md:string){return md.replace(/\n/g,'<br>');}
async function loadArticle(){try{article.value=await apiGet<any>(`/knowledge/articles/${id}`);}catch(e:any){MessagePlugin.error('加载失败');}}
async function loadComments(){try{comments.value=await apiGet<any[]>(`/knowledge/articles/${id}/comments`);}catch{}}
async function postComment(){if(!newComment.value.trim()){MessagePlugin.warning('请输入评论');return;}posting.value=true;try{await apiPost(`/knowledge/articles/${id}/comments`,{content:newComment.value});MessagePlugin.success('评论成功');newComment.value='';loadComments();}catch(e:any){MessagePlugin.error(e?.message||'评论失败');}finally{posting.value=false;}}
async function delComment(cid:string){try{await apiDelete(`/knowledge/comments/${cid}`);MessagePlugin.success('已删除');loadComments();}catch(e:any){MessagePlugin.error(e?.message||'删除失败');}}
onMounted(()=>{loadArticle();loadComments();});
</script>
<style scoped>.hr-page{max-width:900px;margin:0 auto}.page-header{margin-bottom:20px}.back-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:none;color:var(--admin-primary-color,#0052d9);cursor:pointer;font-size:13px;padding:0;margin-bottom:12px}.back-btn:hover{opacity:.7}.header-info{display:flex;align-items:center;gap:14px}.header-icon{width:48px;height:48px;border-radius:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.header-title{font-size:20px;font-weight:700;color:var(--text-primary,#1f2937);margin:0}.header-desc{font-size:13px;color:var(--text-secondary,#6b7280);margin:2px 0 0;display:flex;align-items:center;gap:8px}.detail-card{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:24px;margin-bottom:20px}.meta-row{display:flex;gap:20px;font-size:13px;color:var(--text-secondary,#6b7280);margin-bottom:16px}.summary-block{padding:12px 16px;background:#f8fafc;border-radius:8px;font-size:14px;color:var(--text-secondary,#6b7280);margin-bottom:16px;border-left:3px solid #2563eb}.content-block{font-size:14px;line-height:1.8;color:var(--text-primary,#1f2937)}.section-title{display:flex;align-items:center;gap:6px;font-size:16px;font-weight:600;color:var(--text-primary,#1f2937);margin-bottom:12px}.comment-card{background:var(--bg-container,#fff);border-radius:10px;border:1px solid var(--border-color,#e5e7eb);padding:14px 18px;margin-bottom:10px}.comment-header{display:flex;align-items:center;gap:12px;margin-bottom:6px}.comment-user{font-weight:600;font-size:13px}.comment-time{font-size:12px;color:var(--text-secondary,#6b7280)}.comment-body{font-size:14px;color:var(--text-primary,#1f2937);line-height:1.6}.add-comment{background:var(--bg-container,#fff);border-radius:14px;border:1px solid var(--border-color,#e5e7eb);padding:18px;margin-top:16px}</style>
