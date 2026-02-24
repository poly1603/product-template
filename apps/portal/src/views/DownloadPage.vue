<template>
  <div class="download-page">
    <!-- Background Effects -->
    <div class="bg-effects">
      <div class="gradient-sphere sphere-1"></div>
      <div class="gradient-sphere sphere-2"></div>
      <div class="grid-pattern"></div>
    </div>

    <div class="container">
      <!-- Header -->
      <div class="page-header">
        <div class="badge">
          <SparklesIcon />
          <span>官方下载</span>
        </div>
        <h1>下载应用</h1>
        <p>获取最新版本，体验完整功能</p>
      </div>

      <!-- Loading State -->
      <div v-if="loading" class="loading-state">
        <div class="loading-spinner"></div>
        <p>加载中...</p>
      </div>

      <template v-else>
        <!-- Download Cards -->
        <div class="download-grid">
          <div class="download-card" :class="{ 'has-version': latestAndroid }">
            <div class="card-glow android-glow"></div>
            <div class="card-content">
              <div class="card-icon android">
                <SmartphoneIcon />
              </div>
              <h3>Android</h3>
              <p class="card-desc">适用于 Android 5.0 及以上版本</p>
              
              <div v-if="latestAndroid" class="version-info">
                <div class="version-badge">
                  <TagIcon />
                  <span>v{{ latestAndroid.version }}</span>
                </div>
                <div v-if="latestAndroid.fileSize" class="size-badge">
                  <HardDriveIcon />
                  <span>{{ latestAndroid.fileSize }}</span>
                </div>
              </div>
              
              <div class="features-list">
                <div class="feature-item">
                  <CheckCircleIcon />
                  <span>安全检测</span>
                </div>
                <div class="feature-item">
                  <CheckCircleIcon />
                  <span>自动更新</span>
                </div>
                <div class="feature-item">
                  <CheckCircleIcon />
                  <span>全部功能</span>
                </div>
              </div>
              
              <button 
                class="btn-download android-btn" 
                :disabled="!latestAndroid"
                @click="download(latestAndroid)"
              >
                <DownloadIcon />
                <span>{{ latestAndroid ? '下载 APK' : '暂无版本' }}</span>
                <ArrowRightIcon v-if="latestAndroid" class="arrow-icon" />
              </button>
            </div>
          </div>

          <div class="download-card" :class="{ 'has-version': latestIos }">
            <div class="card-glow ios-glow"></div>
            <div class="card-content">
              <div class="card-icon ios">
                <AppleIcon />
              </div>
              <h3>iOS</h3>
              <p class="card-desc">适用于 iOS 12.0 及以上版本</p>
              
              <div v-if="latestIos" class="version-info">
                <div class="version-badge">
                  <TagIcon />
                  <span>v{{ latestIos.version }}</span>
                </div>
                <div v-if="latestIos.fileSize" class="size-badge">
                  <HardDriveIcon />
                  <span>{{ latestIos.fileSize }}</span>
                </div>
              </div>
              
              <div class="features-list">
                <div class="feature-item">
                  <CheckCircleIcon />
                  <span>App Store 认证</span>
                </div>
                <div class="feature-item">
                  <CheckCircleIcon />
                  <span>自动更新</span>
                </div>
                <div class="feature-item">
                  <CheckCircleIcon />
                  <span>全部功能</span>
                </div>
              </div>
              
              <button 
                class="btn-download ios-btn" 
                :disabled="!latestIos"
                @click="download(latestIos)"
              >
                <ExternalLinkIcon />
                <span>{{ latestIos ? 'App Store' : '暂无版本' }}</span>
                <ArrowRightIcon v-if="latestIos" class="arrow-icon" />
              </button>
            </div>
          </div>
        </div>

        <!-- Quick Stats -->
        <div class="quick-stats" v-if="releases.length > 0">
          <div class="stat-item">
            <div class="stat-icon">
              <DownloadCloudIcon />
            </div>
            <div class="stat-content">
              <span class="stat-value">{{ releases.length }}</span>
              <span class="stat-label">个版本</span>
            </div>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <div class="stat-icon">
              <CalendarIcon />
            </div>
            <div class="stat-content">
              <span class="stat-value">{{ latestUpdateDate }}</span>
              <span class="stat-label">最近更新</span>
            </div>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <div class="stat-icon">
              <ShieldCheckIcon />
            </div>
            <div class="stat-content">
              <span class="stat-value">安全</span>
              <span class="stat-label">官方认证</span>
            </div>
          </div>
        </div>

        <!-- Version History -->
        <div class="version-history" v-if="releases.length > 0">
          <div class="section-header">
            <div class="section-title">
              <ClockIcon />
              <h2>版本历史</h2>
            </div>
            <p class="section-desc">查看所有历史版本和更新日志</p>
          </div>
          
          <div class="history-timeline">
            <div 
              v-for="(release, index) in releases" 
              :key="release.id" 
              class="history-item"
              :class="{ 'is-latest': release.isLatest }"
            >
              <div class="timeline-dot">
                <div class="dot-inner"></div>
              </div>
              <div class="timeline-line" v-if="index < releases.length - 1"></div>
              
              <div class="history-card">
                <div class="history-header">
                  <div class="history-version">
                    <span class="version-tag">v{{ release.version }}</span>
                    <span class="platform-tag" :class="release.platform">
                      <component :is="release.platform === 'ios' ? AppleIcon : SmartphoneIcon" />
                      {{ platformLabel(release.platform) }}
                    </span>
                    <span v-if="release.isLatest" class="latest-tag">
                      <SparklesIcon />
                      最新
                    </span>
                  </div>
                  <div class="history-date">
                    <CalendarIcon />
                    {{ formatDate(release.publishedAt) }}
                  </div>
                </div>
                
                <div class="history-content" v-html="parseMarkdown(release.releaseNote)"></div>
                
                <div class="history-footer">
                  <button class="btn-download-small" @click="download(release)">
                    <DownloadIcon />
                    <span>下载此版本</span>
                  </button>
                  <span v-if="release.fileSize" class="file-size">
                    <HardDriveIcon />
                    {{ release.fileSize }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Empty State -->
        <div v-else class="empty-state">
          <div class="empty-icon">
            <PackageIcon />
          </div>
          <h3>暂无版本</h3>
          <p>开发团队正在努力中，敬请期待</p>
          <button class="btn-notify">
            <BellIcon />
            <span>获取发布通知</span>
          </button>
        </div>
      </template>

      <!-- Help Section -->
      <div class="help-section">
        <div class="help-card">
          <div class="help-icon">
            <HelpCircleIcon />
          </div>
          <div class="help-content">
            <h4>需要帮助？</h4>
            <p>如果在下载或安装过程中遇到问题，请查看我们的帮助文档或联系技术支持。</p>
          </div>
          <button class="btn-help">
            <BookOpenIcon />
            <span>查看帮助</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, h } from 'vue';
import { 
  Smartphone, 
  Download, 
  ExternalLink, 
  Package,
  Sparkles,
  Tag,
  HardDrive,
  CheckCircle,
  ArrowRight,
  DownloadCloud,
  Calendar,
  ShieldCheck,
  Clock,
  Bell,
  HelpCircle,
  BookOpen
} from 'lucide-vue-next';
import { apiGet } from '../api/http';

// Icon aliases
const SmartphoneIcon = Smartphone;
const DownloadIcon = Download;
const ExternalLinkIcon = ExternalLink;
const PackageIcon = Package;
const SparklesIcon = Sparkles;
const TagIcon = Tag;
const HardDriveIcon = HardDrive;
const CheckCircleIcon = CheckCircle;
const ArrowRightIcon = ArrowRight;
const DownloadCloudIcon = DownloadCloud;
const CalendarIcon = Calendar;
const ShieldCheckIcon = ShieldCheck;
const ClockIcon = Clock;
const BellIcon = Bell;
const HelpCircleIcon = HelpCircle;
const BookOpenIcon = BookOpen;

// Apple icon (custom since lucide doesn't have it)
const AppleIcon = {
  render() {
    return h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width: '24',
        height: '24',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      },
      [
        h('path', {
          d: 'M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06Z',
        }),
        h('path', { d: 'M10 2c1 .5 2 2 2 5' }),
      ],
    );
  },
};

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
const loading = ref(true);

const latestAndroid = computed(() => 
  releases.value.find(r => r.platform === 'android' && r.isLatest) ||
  releases.value.find(r => r.platform === 'android')
);

const latestIos = computed(() => 
  releases.value.find(r => r.platform === 'ios' && r.isLatest) ||
  releases.value.find(r => r.platform === 'ios')
);

const latestUpdateDate = computed(() => {
  if (releases.value.length === 0) return '';
  const sorted = [...releases.value].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  return formatDateShort(sorted[0].publishedAt);
});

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

function formatDateShort(dateStr: string) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return '今天';
  if (diffDays === 1) return '昨天';
  if (diffDays < 7) return `${diffDays}天前`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}周前`;
  
  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

function parseMarkdown(text: string) {
  if (!text) return '<p class="no-notes">暂无更新说明</p>';
  // Enhanced markdown parsing
  return text
    .replace(/^### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^## (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/^\* (.+)$/gm, '<li>$1</li>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

function download(release: Release | undefined) {
  if (!release?.downloadUrl) return;
  window.open(release.downloadUrl, '_blank');
}

async function loadReleases() {
  loading.value = true;
  try {
    releases.value = await apiGet('/public/app/releases');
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
  position: relative;
  overflow: hidden;
}

/* Background Effects */
.bg-effects {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.gradient-sphere {
  position: absolute;
  border-radius: 50%;
  filter: blur(100px);
  opacity: 0.4;
}

.sphere-1 {
  width: 600px;
  height: 600px;
  background: linear-gradient(135deg, #3ddc84 0%, #00a86b 100%);
  top: -200px;
  left: -100px;
  animation: float 20s ease-in-out infinite;
}

.sphere-2 {
  width: 500px;
  height: 500px;
  background: linear-gradient(135deg, #007aff 0%, #5856d6 100%);
  bottom: -150px;
  right: -100px;
  animation: float 25s ease-in-out infinite reverse;
}

@keyframes float {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  25% { transform: translate(30px, 30px) rotate(5deg); }
  50% { transform: translate(0, 50px) rotate(0deg); }
  75% { transform: translate(-30px, 30px) rotate(-5deg); }
}

.grid-pattern {
  position: absolute;
  inset: 0;
  background-image: 
    linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px);
  background-size: 60px 60px;
  mask-image: radial-gradient(ellipse at center, black 30%, transparent 70%);
}

.container {
  max-width: 1000px;
  margin: 0 auto;
  padding: 0 24px;
  position: relative;
  z-index: 1;
}

/* Page Header */
.page-header {
  text-align: center;
  margin-bottom: 60px;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(102, 126, 234, 0.15);
  border: 1px solid rgba(102, 126, 234, 0.3);
  border-radius: 50px;
  font-size: 13px;
  font-weight: 500;
  color: #a5b4fc;
  margin-bottom: 24px;
}

.badge svg {
  width: 16px;
  height: 16px;
}

.page-header h1 {
  font-size: 48px;
  font-weight: 700;
  margin: 0 0 16px 0;
  background: linear-gradient(135deg, #fff 0%, rgba(255, 255, 255, 0.7) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.page-header p {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

/* Loading State */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 100px 0;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 3px solid rgba(255, 255, 255, 0.1);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.loading-state p {
  margin-top: 16px;
  color: rgba(255, 255, 255, 0.5);
}

/* Download Cards */
.download-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  margin-bottom: 48px;
}

.download-card {
  position: relative;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.download-card:hover {
  border-color: rgba(255, 255, 255, 0.15);
  transform: translateY(-8px);
}

.download-card.has-version:hover {
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
}

.card-glow {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  opacity: 0;
  transition: opacity 0.4s;
}

.download-card:hover .card-glow {
  opacity: 1;
}

.android-glow {
  background: radial-gradient(circle at 30% 30%, rgba(61, 220, 132, 0.15) 0%, transparent 50%);
}

.ios-glow {
  background: radial-gradient(circle at 30% 30%, rgba(0, 122, 255, 0.15) 0%, transparent 50%);
}

.card-content {
  position: relative;
  padding: 40px;
  text-align: center;
}

.card-icon {
  width: 80px;
  height: 80px;
  margin: 0 auto 24px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.card-icon::before {
  content: '';
  position: absolute;
  inset: -4px;
  border-radius: 28px;
  background: inherit;
  opacity: 0.3;
  filter: blur(12px);
}

.card-icon.android {
  background: linear-gradient(135deg, #3ddc84 0%, #00a86b 100%);
}

.card-icon.ios {
  background: linear-gradient(135deg, #007aff 0%, #5856d6 100%);
}

.card-icon svg {
  width: 36px;
  height: 36px;
  color: #fff;
  position: relative;
}

.download-card h3 {
  font-size: 26px;
  font-weight: 600;
  margin: 0 0 8px 0;
}

.card-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
  margin: 0 0 20px 0;
}

.version-info {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin-bottom: 20px;
}

.version-badge,
.size-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 13px;
}

.version-badge {
  background: rgba(102, 126, 234, 0.15);
  color: #a5b4fc;
}

.size-badge {
  background: rgba(255, 255, 255, 0.05);
  color: rgba(255, 255, 255, 0.6);
}

.version-badge svg,
.size-badge svg {
  width: 14px;
  height: 14px;
}

/* Features List */
.features-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 24px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.02);
  border-radius: 12px;
}

.feature-item {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
}

.feature-item svg {
  width: 16px;
  height: 16px;
  color: #3ddc84;
}

/* Download Buttons */
.btn-download {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  padding: 16px 32px;
  border: none;
  border-radius: 14px;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.btn-download::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, transparent 50%);
  opacity: 0;
  transition: opacity 0.3s;
}

.btn-download:hover:not(:disabled)::before {
  opacity: 1;
}

.btn-download.android-btn {
  background: linear-gradient(135deg, #3ddc84 0%, #00a86b 100%);
}

.btn-download.ios-btn {
  background: linear-gradient(135deg, #007aff 0%, #5856d6 100%);
}

.btn-download:hover:not(:disabled) {
  transform: translateY(-3px);
  box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4);
}

.btn-download:disabled {
  opacity: 0.4;
  cursor: not-allowed;
  background: rgba(255, 255, 255, 0.1);
}

.btn-download svg {
  width: 20px;
  height: 20px;
}

.arrow-icon {
  transition: transform 0.3s;
}

.btn-download:hover:not(:disabled) .arrow-icon {
  transform: translateX(4px);
}

/* Quick Stats */
.quick-stats {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 32px;
  padding: 24px 40px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  margin-bottom: 64px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.stat-icon {
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(102, 126, 234, 0.15);
  border-radius: 10px;
}

.stat-icon svg {
  width: 20px;
  height: 20px;
  color: #a5b4fc;
}

.stat-content {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 18px;
  font-weight: 600;
}

.stat-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.5);
}

.stat-divider {
  width: 1px;
  height: 40px;
  background: rgba(255, 255, 255, 0.1);
}

/* Version History */
.version-history {
  margin-bottom: 64px;
}

.section-header {
  margin-bottom: 32px;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.section-title svg {
  width: 24px;
  height: 24px;
  color: #667eea;
}

.section-title h2 {
  font-size: 28px;
  font-weight: 600;
  margin: 0;
}

.section-desc {
  font-size: 15px;
  color: rgba(255, 255, 255, 0.5);
  margin: 0;
  padding-left: 36px;
}

/* Timeline */
.history-timeline {
  position: relative;
}

.history-item {
  display: flex;
  gap: 24px;
  position: relative;
  padding-bottom: 24px;
}

.history-item:last-child {
  padding-bottom: 0;
}

.timeline-dot {
  position: relative;
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  margin-top: 24px;
}

.dot-inner {
  width: 16px;
  height: 16px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  border: 3px solid #09090b;
  transition: all 0.3s;
}

.history-item.is-latest .dot-inner {
  background: #667eea;
  box-shadow: 0 0 12px rgba(102, 126, 234, 0.5);
}

.history-item:hover .dot-inner {
  transform: scale(1.2);
}

.timeline-line {
  position: absolute;
  left: 7px;
  top: 44px;
  bottom: 0;
  width: 2px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.05) 100%);
}

.history-card {
  flex: 1;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 24px;
  transition: all 0.3s;
}

.history-card:hover {
  background: rgba(255, 255, 255, 0.05);
  border-color: rgba(255, 255, 255, 0.12);
}

.history-item.is-latest .history-card {
  border-color: rgba(102, 126, 234, 0.3);
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.history-version {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.version-tag {
  padding: 6px 14px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
}

.platform-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
}

.platform-tag svg {
  width: 14px;
  height: 14px;
}

.platform-tag.android {
  background: rgba(61, 220, 132, 0.15);
  color: #3ddc84;
}

.platform-tag.ios {
  background: rgba(0, 122, 255, 0.15);
  color: #007aff;
}

.latest-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 6px 12px;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.2) 0%, rgba(118, 75, 162, 0.2) 100%);
  color: #a5b4fc;
  border-radius: 8px;
  font-size: 12px;
  font-weight: 500;
}

.latest-tag svg {
  width: 12px;
  height: 12px;
}

.history-date {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.history-date svg {
  width: 14px;
  height: 14px;
}

.history-content {
  font-size: 14px;
  line-height: 1.8;
  color: rgba(255, 255, 255, 0.7);
  margin-bottom: 16px;
}

.history-content :deep(li) {
  margin-left: 20px;
  margin-bottom: 4px;
}

.history-content :deep(code) {
  padding: 2px 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  font-size: 13px;
  font-family: 'Monaco', 'Consolas', monospace;
}

.history-content :deep(.no-notes) {
  color: rgba(255, 255, 255, 0.4);
  font-style: italic;
}

.history-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.btn-download-small {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-download-small:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.2);
  transform: translateY(-2px);
}

.btn-download-small svg {
  width: 16px;
  height: 16px;
}

.file-size {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.5);
}

.file-size svg {
  width: 14px;
  height: 14px;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 100px 0;
}

.empty-icon {
  width: 100px;
  height: 100px;
  margin: 0 auto 24px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.empty-icon svg {
  width: 48px;
  height: 48px;
  color: rgba(255, 255, 255, 0.3);
}

.empty-state h3 {
  font-size: 24px;
  font-weight: 600;
  margin: 0 0 8px 0;
}

.empty-state p {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.5);
  margin: 0 0 32px 0;
}

.btn-notify {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 14px 28px;
  background: rgba(102, 126, 234, 0.2);
  border: 1px solid rgba(102, 126, 234, 0.3);
  border-radius: 12px;
  color: #a5b4fc;
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-notify:hover {
  background: rgba(102, 126, 234, 0.3);
  transform: translateY(-2px);
}

.btn-notify svg {
  width: 18px;
  height: 18px;
}

/* Help Section */
.help-section {
  margin-top: 40px;
}

.help-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 24px 32px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 16px;
}

.help-icon {
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 200, 87, 0.1);
  border-radius: 12px;
}

.help-icon svg {
  width: 24px;
  height: 24px;
  color: #ffc857;
}

.help-content {
  flex: 1;
}

.help-content h4 {
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 4px 0;
}

.help-content p {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.5);
  margin: 0;
}

.btn-help {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 24px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
}

.btn-help:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: translateY(-2px);
}

.btn-help svg {
  width: 16px;
  height: 16px;
}

/* Responsive */
@media (max-width: 768px) {
  .download-page {
    padding: 100px 0 60px;
  }
  
  .page-header h1 {
    font-size: 36px;
  }
  
  .download-grid {
    grid-template-columns: 1fr;
  }
  
  .quick-stats {
    flex-direction: column;
    gap: 20px;
    padding: 24px;
  }
  
  .stat-divider {
    width: 100%;
    height: 1px;
  }
  
  .history-item {
    flex-direction: column;
    gap: 12px;
  }
  
  .timeline-dot,
  .timeline-line {
    display: none;
  }
  
  .history-header {
    flex-direction: column;
  }
  
  .history-footer {
    flex-direction: column;
    gap: 12px;
    align-items: flex-start;
  }
  
  .help-card {
    flex-direction: column;
    text-align: center;
    gap: 16px;
  }
  
  .section-desc {
    padding-left: 0;
  }
}

@media (max-width: 480px) {
  .page-header h1 {
    font-size: 28px;
  }
  
  .card-content {
    padding: 24px;
  }
  
  .history-card {
    padding: 20px;
  }
  
  .history-version {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
