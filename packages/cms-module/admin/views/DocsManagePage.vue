<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <t-input
          v-model="search"
          placeholder="搜索文档标题"
          clearable
          style="width: 240px"
          @enter="loadDocs"
          @clear="loadDocs"
        >
          <template #prefix-icon><SearchIcon class="icon" /></template>
        </t-input>
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate">
          <template #icon><PlusIcon class="icon" /></template>
          新增文档
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="docs"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
      >
        <template #title="{ row }">
          <span class="doc-title">{{ row.title }}</span>
        </template>
        <template #slug="{ row }">
          <t-tag variant="outline" size="small">{{ row.slug }}</t-tag>
        </template>
        <template #sortOrder="{ row }">
          <span class="sort-order">{{ row.sortOrder }}</span>
        </template>
        <template #isPublished="{ row }">
          <t-tag :theme="row.isPublished ? 'success' : 'default'" variant="light">
            {{ row.isPublished ? '已发布' : '草稿' }}
          </t-tag>
        </template>
        <template #updatedAt="{ row }">
          {{ formatDate(row.updatedAt) }}
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button theme="primary" variant="text" size="small" @click="openEdit(row)">编辑</t-button>
            <t-button variant="text" size="small" @click="previewDoc(row)">预览</t-button>
            <t-popconfirm content="确定删除该文档？" @confirm="deleteDoc(row.id)">
              <t-button theme="danger" variant="text" size="small">删除</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </t-card>

    <!-- Create/Edit Dialog -->
    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingDoc ? '编辑文档' : '新增文档'"
      :confirm-btn="{ content: '保存', loading: saving }"
      width="800px"
      top="5vh"
      @confirm="saveDoc"
    >
      <t-form :data="form" label-width="100px">
        <t-form-item label="标题" name="title">
          <t-input v-model="form.title" placeholder="文档标题" />
        </t-form-item>
        <t-form-item label="URL标识" name="slug">
          <t-input v-model="form.slug" placeholder="例如：getting-started（用于URL)">
            <template #prefix-icon>/docs/</template>
          </t-input>
        </t-form-item>
        <t-form-item label="排序" name="sortOrder">
          <t-input-number v-model="form.sortOrder" :min="0" style="width: 160px" />
        </t-form-item>
        <t-form-item label="发布状态" name="isPublished">
          <t-switch v-model="form.isPublished">
            <template #label="{ value }">{{ value ? '已发布' : '草稿' }}</template>
          </t-switch>
        </t-form-item>
        <t-form-item label="内容" name="content" style="align-items: flex-start">
          <div class="editor-wrapper">
            <div class="editor-tabs">
              <button 
                class="editor-tab" 
                :class="{ active: editorMode === 'edit' }"
                @click="editorMode = 'edit'"
              >
                编辑
              </button>
              <button 
                class="editor-tab" 
                :class="{ active: editorMode === 'preview' }"
                @click="editorMode = 'preview'"
              >
                预览
              </button>
            </div>
            <t-textarea
              v-if="editorMode === 'edit'"
              v-model="form.content"
              placeholder="支持 Markdown 格式..."
              :autosize="{ minRows: 12, maxRows: 20 }"
            />
            <div v-else class="markdown-preview" v-html="renderedContent"></div>
          </div>
        </t-form-item>
      </t-form>
    </t-dialog>

    <!-- Preview Dialog -->
    <t-dialog
      v-model:visible="previewVisible"
      :header="previewingDoc?.title || '文档预览'"
      :footer="false"
      width="800px"
      top="5vh"
    >
      <div class="markdown-preview" v-html="previewContent"></div>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, computed } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Search, Plus } from 'lucide-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '@product/admin-common';

const SearchIcon = Search;
const PlusIcon = Plus;

interface DocPage {
  id: number;
  slug: string;
  title: string;
  content: string;
  sortOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

const loading = ref(false);
const saving = ref(false);
const docs = ref<DocPage[]>([]);
const search = ref('');

const dialogVisible = ref(false);
const previewVisible = ref(false);
const editingDoc = ref<DocPage | null>(null);
const previewingDoc = ref<DocPage | null>(null);
const editorMode = ref<'edit' | 'preview'>('edit');
const form = reactive({
  title: '',
  slug: '',
  content: '',
  sortOrder: 0,
  isPublished: false
});

const columns = [
  { colKey: 'title', title: '标题', ellipsis: true },
  { colKey: 'slug', title: 'URL标识', width: 180 },
  { colKey: 'sortOrder', title: '排序', width: 80 },
  { colKey: 'isPublished', title: '状态', width: 100 },
  { colKey: 'updatedAt', title: '更新时间', width: 180 },
  { colKey: 'actions', title: '操作', width: 160 }
];

// Simple markdown to HTML conversion
function simpleMarkdown(md: string): string {
  if (!md) return '';
  let html = md
    // Headers
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    // Bold
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    // Italic
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    // Code blocks
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
    // Inline code
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    // Unordered lists
    .replace(/^\s*[-*] (.*$)/gim, '<li>$1</li>')
    // Paragraphs
    .replace(/\n\n/g, '</p><p>')
    // Line breaks
    .replace(/\n/g, '<br>');
  
  // Wrap list items
  html = html.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
  html = html.replace(/<\/ul>\s*<ul>/g, '');
  
  return `<p>${html}</p>`;
}

const renderedContent = computed(() => simpleMarkdown(form.content));
const previewContent = computed(() => simpleMarkdown(previewingDoc.value?.content || ''));

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadDocs() {
  loading.value = true;
  try {
    const res = await apiGet<DocPage[]>('/admin/cms/docs');
    docs.value = res.filter(d => 
      !search.value || d.title.toLowerCase().includes(search.value.toLowerCase())
    );
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingDoc.value = null;
  form.title = '';
  form.slug = '';
  form.content = '';
  form.sortOrder = 0;
  form.isPublished = false;
  editorMode.value = 'edit';
  dialogVisible.value = true;
}

function openEdit(doc: DocPage) {
  editingDoc.value = doc;
  form.title = doc.title;
  form.slug = doc.slug;
  form.content = doc.content;
  form.sortOrder = doc.sortOrder;
  form.isPublished = doc.isPublished;
  editorMode.value = 'edit';
  dialogVisible.value = true;
}

function previewDoc(doc: DocPage) {
  previewingDoc.value = doc;
  previewVisible.value = true;
}

async function saveDoc() {
  if (!form.title || !form.slug) {
    MessagePlugin.warning('请填写标题和URL标识');
    return;
  }
  saving.value = true;
  try {
    const data = {
      title: form.title,
      slug: form.slug,
      content: form.content,
      sortOrder: form.sortOrder,
      isPublished: form.isPublished
    };
    if (editingDoc.value) {
      await apiPut(`/admin/cms/docs/${editingDoc.value.id}`, data);
      MessagePlugin.success('更新成功');
    } else {
      await apiPost('/admin/cms/docs', data);
      MessagePlugin.success('创建成功');
    }
    dialogVisible.value = false;
    loadDocs();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function deleteDoc(id: number) {
  try {
    await apiDelete(`/admin/cms/docs/${id}`);
    MessagePlugin.success('删除成功');
    loadDocs();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

loadDocs();
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.spacer {
  flex: 1;
}

.icon {
  width: 16px;
  height: 16px;
}

.doc-title {
  font-weight: 500;
}

.sort-order {
  color: #71717a;
  font-size: 13px;
}

.editor-wrapper {
  width: 100%;
  border: 1px solid #e4e4e7;
  border-radius: 8px;
  overflow: hidden;
}

.editor-tabs {
  display: flex;
  border-bottom: 1px solid #e4e4e7;
  background: #f9fafb;
}

.editor-tab {
  padding: 10px 20px;
  background: transparent;
  border: none;
  font-size: 14px;
  color: #71717a;
  cursor: pointer;
  transition: all 0.2s;
}

.editor-tab:hover {
  color: #18181b;
}

.editor-tab.active {
  color: #18181b;
  background: #fff;
  border-bottom: 2px solid #667eea;
  margin-bottom: -1px;
}

.editor-wrapper :deep(.t-textarea__inner) {
  border: none;
  border-radius: 0;
  min-height: 300px;
}

.markdown-preview {
  padding: 20px;
  min-height: 300px;
  max-height: 500px;
  overflow-y: auto;
  background: #fff;
  line-height: 1.8;
}

.markdown-preview :deep(h1) {
  font-size: 24px;
  font-weight: 600;
  margin: 20px 0 12px;
  color: #18181b;
}

.markdown-preview :deep(h2) {
  font-size: 20px;
  font-weight: 600;
  margin: 18px 0 10px;
  color: #18181b;
}

.markdown-preview :deep(h3) {
  font-size: 16px;
  font-weight: 600;
  margin: 16px 0 8px;
  color: #18181b;
}

.markdown-preview :deep(p) {
  margin: 12px 0;
  color: #3f3f46;
}

.markdown-preview :deep(code) {
  background: #f4f4f5;
  padding: 2px 6px;
  border-radius: 4px;
  font-family: 'Monaco', 'Menlo', monospace;
  font-size: 13px;
}

.markdown-preview :deep(pre) {
  background: #18181b;
  color: #e4e4e7;
  padding: 16px;
  border-radius: 8px;
  overflow-x: auto;
  margin: 16px 0;
}

.markdown-preview :deep(pre code) {
  background: transparent;
  padding: 0;
  color: inherit;
}

.markdown-preview :deep(ul) {
  padding-left: 24px;
  margin: 12px 0;
}

.markdown-preview :deep(li) {
  margin: 6px 0;
  color: #3f3f46;
}

.markdown-preview :deep(a) {
  color: #667eea;
  text-decoration: none;
}

.markdown-preview :deep(a:hover) {
  text-decoration: underline;
}

:deep(.t-card) {
  border-radius: 12px;
  border: 1px solid #e4e4e7;
  box-shadow: none;
}

:deep(.t-table) {
  border-radius: 8px;
}

:deep(.t-table th) {
  background: #f9fafb;
  font-weight: 500;
}

:deep(.t-tag) {
  border-radius: 6px;
}

:deep(.t-dialog) {
  border-radius: 12px;
}

:deep(.t-dialog__header) {
  font-weight: 600;
}

:deep(.t-button--variant-text) {
  font-weight: 500;
}
</style>
