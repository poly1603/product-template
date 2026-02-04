<template>
  <div class="docs-page">
    <div class="docs-layout">
      <!-- Sidebar -->
      <aside class="docs-sidebar">
        <div class="sidebar-header">
          <BookOpenIcon />
          <h2>使用文档</h2>
        </div>
        <nav class="docs-nav">
          <a 
            v-for="doc in docs" 
            :key="doc.id"
            :class="['nav-link', { active: currentSlug === doc.slug }]"
            @click="selectDoc(doc.slug)"
          >
            <FileTextIcon />
            <span>{{ doc.title }}</span>
          </a>
        </nav>
      </aside>

      <!-- Content -->
      <main class="docs-content">
        <div v-if="loading" class="loading">
          <LoaderIcon class="spinning" />
          <span>加载中...</span>
        </div>
        
        <div v-else-if="currentDoc" class="doc-article">
          <div class="doc-header">
            <h1>{{ currentDoc.title }}</h1>
            <div class="doc-meta">
              <span class="meta-item">
                <CalendarIcon />
                {{ formatDate(currentDoc.updatedAt) }}
              </span>
            </div>
          </div>
          <div class="doc-body" v-html="renderedContent"></div>
        </div>

        <div v-else class="empty-state">
          <FileSearchIcon />
          <h3>暂无文档</h3>
          <p>文档内容正在编写中，敬请期待</p>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { BookOpen, FileText, Loader, Calendar, FileSearch } from 'lucide-vue-next';
import { apiGet } from '../api/http';

const BookOpenIcon = BookOpen;
const FileTextIcon = FileText;
const LoaderIcon = Loader;
const CalendarIcon = Calendar;
const FileSearchIcon = FileSearch;

interface DocItem {
  id: string;
  slug: string;
  title: string;
  updatedAt: string;
}

interface DocDetail {
  id: string;
  slug: string;
  title: string;
  content: string;
  updatedAt: string;
}

const route = useRoute();
const router = useRouter();
const docs = ref<DocItem[]>([]);
const currentDoc = ref<DocDetail | null>(null);
const currentSlug = ref('');
const loading = ref(false);

const renderedContent = computed(() => {
  if (!currentDoc.value?.content) return '';
  return parseMarkdown(currentDoc.value.content);
});

function parseMarkdown(text: string) {
  return text
    // Headers
    .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    // Code blocks
    .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    // Bold & Italic
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    // Lists
    .replace(/^\* (.+)$/gm, '<li>$1</li>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/^(\d+)\. (.+)$/gm, '<li>$2</li>')
    // Links
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank">$1</a>')
    // Paragraphs
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

async function loadDocs() {
  try {
    docs.value = await apiGet('/public/config/docs');
    // Auto-select first doc if none selected
    if (docs.value.length > 0 && !currentSlug.value) {
      selectDoc(docs.value[0].slug);
    }
  } catch {
    docs.value = [];
  }
}

async function selectDoc(slug: string) {
  currentSlug.value = slug;
  router.replace({ query: { doc: slug } });
  loading.value = true;
  try {
    const doc = await apiGet(`/public/config/docs/${slug}`);
    currentDoc.value = doc;
  } catch {
    currentDoc.value = null;
  } finally {
    loading.value = false;
  }
}

watch(() => route.query.doc, (newSlug) => {
  if (newSlug && typeof newSlug === 'string' && newSlug !== currentSlug.value) {
    selectDoc(newSlug);
  }
});

onMounted(async () => {
  await loadDocs();
  const slug = route.query.doc;
  if (slug && typeof slug === 'string') {
    selectDoc(slug);
  }
});
</script>

<style scoped>
.docs-page {
  min-height: 100vh;
  background: #09090b;
  color: #fff;
  padding-top: 72px;
}

.docs-layout {
  display: flex;
  min-height: calc(100vh - 72px);
}

.docs-sidebar {
  width: 280px;
  background: rgba(255, 255, 255, 0.02);
  border-right: 1px solid rgba(255, 255, 255, 0.08);
  padding: 32px 0;
  position: sticky;
  top: 72px;
  height: calc(100vh - 72px);
  overflow-y: auto;
}

.sidebar-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 24px 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  margin-bottom: 16px;
}

.sidebar-header svg {
  width: 24px;
  height: 24px;
  color: #667eea;
}

.sidebar-header h2 {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

.docs-nav {
  padding: 0 12px;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.7);
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 4px;
}

.nav-link svg {
  width: 18px;
  height: 18px;
}

.nav-link:hover {
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
}

.nav-link.active {
  background: rgba(102, 126, 234, 0.15);
  color: #667eea;
}

.docs-content {
  flex: 1;
  padding: 48px 64px;
  max-width: 900px;
}

.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 80px 0;
  color: rgba(255, 255, 255, 0.6);
}

.loading svg {
  width: 24px;
  height: 24px;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.doc-article {
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.doc-header {
  margin-bottom: 40px;
  padding-bottom: 24px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.doc-header h1 {
  font-size: 36px;
  font-weight: 700;
  margin: 0 0 16px 0;
}

.doc-meta {
  display: flex;
  gap: 20px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
}

.meta-item svg {
  width: 16px;
  height: 16px;
}

.doc-body {
  font-size: 16px;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.85);
}

.doc-body :deep(h1) {
  font-size: 28px;
  font-weight: 600;
  margin: 48px 0 16px 0;
  color: #fff;
}

.doc-body :deep(h2) {
  font-size: 24px;
  font-weight: 600;
  margin: 40px 0 16px 0;
  color: #fff;
}

.doc-body :deep(h3) {
  font-size: 20px;
  font-weight: 600;
  margin: 32px 0 12px 0;
  color: #fff;
}

.doc-body :deep(h4) {
  font-size: 18px;
  font-weight: 600;
  margin: 24px 0 12px 0;
  color: #fff;
}

.doc-body :deep(p) {
  margin: 16px 0;
}

.doc-body :deep(code) {
  padding: 2px 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  font-family: 'Fira Code', monospace;
  font-size: 14px;
}

.doc-body :deep(pre) {
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px;
  padding: 20px;
  overflow-x: auto;
  margin: 20px 0;
}

.doc-body :deep(pre code) {
  background: none;
  padding: 0;
}

.doc-body :deep(li) {
  margin: 8px 0 8px 24px;
}

.doc-body :deep(a) {
  color: #667eea;
  text-decoration: none;
}

.doc-body :deep(a:hover) {
  text-decoration: underline;
}

.empty-state {
  text-align: center;
  padding: 80px 0;
}

.empty-state svg {
  width: 64px;
  height: 64px;
  color: rgba(255, 255, 255, 0.3);
  margin-bottom: 24px;
}

.empty-state h3 {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 8px 0;
}

.empty-state p {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.5);
  margin: 0;
}

@media (max-width: 1024px) {
  .docs-sidebar {
    width: 240px;
  }
  
  .docs-content {
    padding: 32px 40px;
  }
}

@media (max-width: 768px) {
  .docs-layout {
    flex-direction: column;
  }
  
  .docs-sidebar {
    width: 100%;
    height: auto;
    position: static;
    border-right: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    padding: 20px 0;
  }
  
  .docs-content {
    padding: 24px;
  }
}
</style>
