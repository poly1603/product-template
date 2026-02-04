<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="toolbar">
        <t-select v-model="platformFilter" placeholder="平台" clearable style="width: 120px" @change="loadReleases">
          <t-option value="android" label="Android" />
          <t-option value="ios" label="iOS" />
          <t-option value="windows" label="Windows" />
          <t-option value="mac" label="macOS" />
        </t-select>
        <div class="spacer"></div>
        <t-button theme="primary" @click="openCreate">
          <template #icon><PlusIcon class="icon" /></template>
          新增版本
        </t-button>
      </div>
    </t-card>

    <t-card>
      <t-table
        :data="releases"
        :columns="columns"
        :loading="loading"
        row-key="id"
        stripe
        hover
      >
        <template #platform="{ row }">
          <t-tag variant="light" :theme="platformTheme(row.platform)">
            {{ platformLabel(row.platform) }}
          </t-tag>
        </template>
        <template #version="{ row }">
          <span class="version-text">v{{ row.version }}</span>
          <t-tag v-if="row.isLatest" size="small" theme="success" variant="light" style="margin-left: 8px">最新</t-tag>
        </template>
        <template #fileSize="{ row }">
          {{ formatFileSize(row.fileSize) }}
        </template>
        <template #isForced="{ row }">
          <t-tag :theme="row.isForced ? 'danger' : 'default'" variant="light">
            {{ row.isForced ? '强制更新' : '可选' }}
          </t-tag>
        </template>
        <template #publishedAt="{ row }">
          {{ formatDate(row.publishedAt) }}
        </template>
        <template #actions="{ row }">
          <t-space>
            <t-button theme="primary" variant="text" size="small" @click="openEdit(row)">编辑</t-button>
            <t-popconfirm content="确定删除该版本？" @confirm="deleteRelease(row.id)">
              <t-button theme="danger" variant="text" size="small">删除</t-button>
            </t-popconfirm>
          </t-space>
        </template>
      </t-table>
    </t-card>

    <!-- Create/Edit Dialog -->
    <t-dialog
      v-model:visible="dialogVisible"
      :header="editingRelease ? '编辑版本' : '新增版本'"
      :confirm-btn="{ content: '保存', loading: saving }"
      width="600px"
      @confirm="saveRelease"
    >
      <t-form :data="form" label-width="100px">
        <t-form-item label="版本号" name="version">
          <t-input v-model="form.version" placeholder="例如：1.0.0" />
        </t-form-item>
        <t-form-item label="平台" name="platform">
          <t-select v-model="form.platform">
            <t-option value="android" label="Android" />
            <t-option value="ios" label="iOS" />
            <t-option value="windows" label="Windows" />
            <t-option value="mac" label="macOS" />
          </t-select>
        </t-form-item>
        <t-form-item label="下载链接" name="downloadUrl">
          <t-input v-model="form.downloadUrl" placeholder="https://..." />
        </t-form-item>
        <t-form-item label="文件大小" name="fileSize">
          <t-input-number v-model="form.fileSize" :min="0" suffix="字节" style="width: 100%" />
        </t-form-item>
        <t-form-item label="更新日志" name="releaseNote">
          <t-textarea v-model="form.releaseNote" placeholder="本次更新内容..." :autosize="{ minRows: 3, maxRows: 8 }" />
        </t-form-item>
        <t-form-item label="设为最新版" name="isLatest">
          <t-switch v-model="form.isLatest" />
        </t-form-item>
        <t-form-item label="强制更新" name="isForced">
          <t-switch v-model="form.isForced" />
        </t-form-item>
        <t-form-item label="发布时间" name="publishedAt">
          <t-date-picker v-model="form.publishedAt" enable-time-picker style="width: 100%" />
        </t-form-item>
      </t-form>
    </t-dialog>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Plus } from 'lucide-vue-next';
import { apiGet, apiPost, apiPut, apiDelete } from '../api/http';

const PlusIcon = Plus;

interface AppRelease {
  id: number;
  version: string;
  platform: string;
  downloadUrl: string;
  fileSize: number | null;
  releaseNote: string | null;
  isLatest: boolean;
  isForced: boolean;
  publishedAt: string;
  createdAt: string;
}

const loading = ref(false);
const saving = ref(false);
const releases = ref<AppRelease[]>([]);
const platformFilter = ref<string>('');

const dialogVisible = ref(false);
const editingRelease = ref<AppRelease | null>(null);
const form = reactive({
  version: '',
  platform: 'android',
  downloadUrl: '',
  fileSize: 0,
  releaseNote: '',
  isLatest: false,
  isForced: false,
  publishedAt: new Date().toISOString()
});

const columns = [
  { colKey: 'platform', title: '平台', width: 120 },
  { colKey: 'version', title: '版本号', width: 160 },
  { colKey: 'fileSize', title: '文件大小', width: 120 },
  { colKey: 'isForced', title: '更新类型', width: 120 },
  { colKey: 'publishedAt', title: '发布时间', width: 180 },
  { colKey: 'actions', title: '操作', width: 140 }
];

function platformTheme(platform: string) {
  const themes: Record<string, string> = {
    android: 'success',
    ios: 'primary',
    windows: 'warning',
    mac: 'default'
  };
  return themes[platform] || 'default';
}

function platformLabel(platform: string) {
  const labels: Record<string, string> = {
    android: 'Android',
    ios: 'iOS',
    windows: 'Windows',
    mac: 'macOS'
  };
  return labels[platform] || platform;
}

function formatFileSize(bytes: number | null) {
  if (!bytes) return '-';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleString('zh-CN');
}

async function loadReleases() {
  loading.value = true;
  try {
    const params = platformFilter.value ? `?platform=${platformFilter.value}` : '';
    const res = await apiGet<AppRelease[]>(`/admin/config/releases${params}`);
    releases.value = res;
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editingRelease.value = null;
  form.version = '';
  form.platform = 'android';
  form.downloadUrl = '';
  form.fileSize = 0;
  form.releaseNote = '';
  form.isLatest = false;
  form.isForced = false;
  form.publishedAt = new Date().toISOString();
  dialogVisible.value = true;
}

function openEdit(release: AppRelease) {
  editingRelease.value = release;
  form.version = release.version;
  form.platform = release.platform;
  form.downloadUrl = release.downloadUrl;
  form.fileSize = release.fileSize || 0;
  form.releaseNote = release.releaseNote || '';
  form.isLatest = release.isLatest;
  form.isForced = release.isForced;
  form.publishedAt = release.publishedAt;
  dialogVisible.value = true;
}

async function saveRelease() {
  if (!form.version || !form.downloadUrl) {
    MessagePlugin.warning('请填写版本号和下载链接');
    return;
  }
  saving.value = true;
  try {
    const data = {
      version: form.version,
      platform: form.platform,
      downloadUrl: form.downloadUrl,
      fileSize: form.fileSize || null,
      releaseNote: form.releaseNote || null,
      isLatest: form.isLatest,
      isForced: form.isForced,
      publishedAt: form.publishedAt
    };
    if (editingRelease.value) {
      await apiPut(`/admin/config/releases/${editingRelease.value.id}`, data);
      MessagePlugin.success('更新成功');
    } else {
      await apiPost('/admin/config/releases', data);
      MessagePlugin.success('创建成功');
    }
    dialogVisible.value = false;
    loadReleases();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function deleteRelease(id: number) {
  try {
    await apiDelete(`/admin/config/releases/${id}`);
    MessagePlugin.success('删除成功');
    loadReleases();
  } catch (e: any) {
    MessagePlugin.error(e?.message || '删除失败');
  }
}

loadReleases();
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

.version-text {
  font-family: 'Monaco', 'Menlo', monospace;
  font-weight: 500;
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
