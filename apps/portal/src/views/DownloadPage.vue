<template>
  <div class="download-page">
    <div class="container">
      <!-- Header -->
      <div class="page-header">
        <h1>下载应用</h1>
        <p>获取最新版本，体验完整功能</p>
      </div>

      <!-- Download Cards -->
      <div class="download-grid">
        <div class="download-card">
          <div class="card-icon android">
            <SmartphoneIcon />
          </div>
          <h3>Android</h3>
          <p>适用于 Android 5.0 及以上版本</p>
          <div v-if="latestAndroid" class="version-info">
            <span class="version">v{{ latestAndroid.version }}</span>
            <span class="size" v-if="latestAndroid.fileSize">{{ latestAndroid.fileSize }}</span>
          </div>
          <button 
            class="btn-download" 
            :disabled="!latestAndroid"
            @click="download(latestAndroid)"
          >
            <DownloadIcon />
            <span>下载 APK</span>
          </button>
        </div>

        <div class="download-card">
          <div class="card-icon ios">
            <MonitorIcon />
          </div>
          <h3>iOS</h3>
          <p>适用于 iOS 12.0 及以上版本</p>
          <div v-if="latestIos" class="version-info">
            <span class="version">v{{ latestIos.version }}</span>
            <span class="size" v-if="latestIos.fileSize">{{ latestIos.fileSize }}</span>
          </div>
          <button 
            class="btn-download ios-btn" 
            :disabled="!latestIos"
            @click="download(latestIos)"
          >
            <ExternalLinkIcon />
            <span>App Store</span>
          </button>
        </div>
      </div>

      <!-- Version History -->
      <div class="version-history" v-if="releases.length > 0">
        <h2>版本历史</h2>
        <div class="history-list">
          <div v-for="release in releases" :key="release.id" class="history-item">
            <div class="history-header">
              <div class="history-version">
                <span class="version-tag">v{{ release.version }}</span>
                <span class="platform-tag" :class="release.platform">{{ platformLabel(release.platform) }}</span>
                <span v-if="release.isLatest" class="latest-tag">最新</span>
              </div>
              <div class="history-date">{{ formatDate(release.publishedAt) }}</div>
            </div>
            <div class="history-content" v-html="parseMarkdown(release.releaseNote)"></div>
            <button class="btn-download-small" @click="download(release)">
              <DownloadIcon />
              <span>下载此版本</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Empty State -->
      <div v-else class="empty-state">
        <PackageIcon />
        <h3>暂无版本</h3>
        <p>开发团队正在努力中，敬请期待</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { Smartphone, Monitor, Download, ExternalLink, Package } from 'lucide-vue-next';
import { apiGet } from '../api/http';

const SmartphoneIcon = Smartphone;
const MonitorIcon = Monitor;
const DownloadIcon = Download;
const ExternalLinkIcon = ExternalLink;
const PackageIcon = Package;

interface Release {
  id: string;
  version: string;
  platform: string;
  downloadUrl: string;
  fileSize?: string;
  releaseNote: string;
  isLatest: boolean;
  publishedAt: string;
}

const releases = ref<Release[]>([]);
const loading = ref(false);

const latestAndroid = computed(() => 
  releases.value.find(r => r.platform === 'android' && r.isLatest) ||
  releases.value.find(r => r.platform === 'android')
);

const latestIos = computed(() => 
  releases.value.find(r => r.platform === 'ios' && r.isLatest) ||
  releases.value.find(r => r.platform === 'ios')
);

function platformLabel(platform: string) {
  const labels: Record<string, string> = {
    android: 'Android',
    ios: 'iOS',
    all: '全平台'
  };
  return labels[platform] || platform;
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('zh-CN', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}

function parseMarkdown(text: string) {
  if (!text) return '';
  // Simple markdown parsing
  return text
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/^\* (.+)$/gm, '<li>$1</li>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

function download(release: Release | undefined) {
  if (!release?.downloadUrl) return;
  window.open(release.downloadUrl, '_blank');
}

async function loadReleases() {
  loading.value = true;
  try {
    releases.value = await apiGet('/public/config/releases');
  } catch {
    releases.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(loadReleases);
</script>

<style scoped>
.download-page {
  min-height: 100vh;
  background: #09090b;
  color: #fff;
  padding: 120px 0 80px;
}

.container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 24px;
}

.page-header {
  text-align: center;
  margin-bottom: 60px;
}

.page-header h1 {
  font-size: 40px;
  font-weight: 700;
  margin: 0 0 16px 0;
}

.page-header p {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

.download-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  margin-bottom: 80px;
}

.download-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  padding: 40px;
  text-align: center;
  transition: all 0.3s;
}

.download-card:hover {
  background: rgba(255, 255, 255, 0.05);
  transform: translateY(-4px);
}

.card-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 24px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-icon.android {
  background: linear-gradient(135deg, #3ddc84 0%, #00a86b 100%);
}

.card-icon.ios {
  background: linear-gradient(135deg, #007aff 0%, #5856d6 100%);
}

.card-icon svg {
  width: 40px;
  height: 40px;
  color: #fff;
}

.download-card h3 {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 8px 0;
}

.download-card p {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
  margin: 0 0 20px 0;
}

.version-info {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-bottom: 24px;
}

.version {
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  font-size: 13px;
}

.size {
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 20px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
}

.btn-download {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 32px;
  background: linear-gradient(135deg, #3ddc84 0%, #00a86b 100%);
  border: none;
  border-radius: 12px;
  color: #fff;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-download.ios-btn {
  background: linear-gradient(135deg, #007aff 0%, #5856d6 100%);
}

.btn-download:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.btn-download:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-download svg {
  width: 20px;
  height: 20px;
}

/* Version History */
.version-history h2 {
  font-size: 28px;
  font-weight: 600;
  margin: 0 0 32px 0;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.history-item {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.history-version {
  display: flex;
  align-items: center;
  gap: 8px;
}

.version-tag {
  padding: 4px 12px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  font-size: 14px;
  font-weight: 500;
}

.platform-tag {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
}

.platform-tag.android {
  background: rgba(61, 220, 132, 0.2);
  color: #3ddc84;
}

.platform-tag.ios {
  background: rgba(0, 122, 255, 0.2);
  color: #007aff;
}

.latest-tag {
  padding: 4px 10px;
  background: rgba(102, 126, 234, 0.2);
  color: #667eea;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
}

.history-date {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
}

.history-content {
  font-size: 14px;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 16px;
}

.history-content :deep(li) {
  margin-left: 20px;
}

.btn-download-small {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 8px;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-download-small:hover {
  background: rgba(255, 255, 255, 0.15);
}

.btn-download-small svg {
  width: 14px;
  height: 14px;
}

/* Empty State */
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

@media (max-width: 768px) {
  .download-grid {
    grid-template-columns: 1fr;
  }
  
  .page-header h1 {
    font-size: 32px;
  }
}
</style>
