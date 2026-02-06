<template>
  <Teleport to="body">
    <Transition name="captcha-fade">
      <div class="click-captcha-overlay" v-if="visible">
        <div class="captcha-backdrop" @click="handleClose"></div>
        <Transition name="captcha-scale">
          <div class="captcha-modal" v-if="visible">
            <div class="captcha-header">
              <div class="header-left">
                <ShieldCheckIcon class="header-icon" />
                <span>{{ title }}</span>
              </div>
              <button class="close-btn" @click="handleClose">
                <XIcon />
              </button>
            </div>
            
            <div class="captcha-body">
              <!-- 提示区域 -->
              <div class="captcha-tip">
                <span v-if="captchaType === 'iconClick'" class="tip-icons">
                  {{ tip }}
                </span>
                <span v-else>{{ tip }}</span>
              </div>
              
              <!-- 图片区域 -->
              <div class="captcha-image-wrapper">
                <div class="captcha-image" :class="{ loading: loading }">
                  <!-- 加载状态 -->
                  <div v-if="loading" class="loading-overlay">
                    <LoaderIcon class="loading-icon" />
                    <span>加载中...</span>
                  </div>
                  
                  <!-- 背景图 -->
                  <img 
                    v-if="captchaData?.bgImage" 
                    :src="captchaData.bgImage" 
                    alt="验证码" 
                    class="bg-image"
                    @click="handleImageClick"
                  />
                  
                  <!-- 已点击的标记 -->
                  <div 
                    v-for="(click, index) in clicks" 
                    :key="index"
                    class="click-marker"
                    :class="{ success: verifyStatus === 'success', fail: verifyStatus === 'fail' }"
                    :style="{ left: click.x + 'px', top: click.y + 'px' }"
                  >
                    {{ index + 1 }}
                  </div>
                </div>
                
                <!-- 验证状态提示 -->
                <Transition name="status-fade">
                  <div v-if="verifyStatus" :class="['verify-status', verifyStatus]">
                    <CheckCircleIcon v-if="verifyStatus === 'success'" />
                    <XCircleIcon v-else />
                    <span>{{ verifyStatus === 'success' ? successText : failText }}</span>
                  </div>
                </Transition>
              </div>
              
              <!-- 底部操作 -->
              <div class="captcha-footer">
                <button class="action-btn" @click="undoClick" :disabled="loading || verifying || clicks.length === 0">
                  <UndoIcon />
                  撤销
                </button>
                <button class="action-btn" @click="refresh" :disabled="loading || verifying">
                  <RefreshCwIcon :class="{ spinning: loading }" />
                  {{ refreshText }}
                </button>
                <button class="action-btn" @click="handleClose">
                  <XIcon />
                  {{ closeText }}
                </button>
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, computed, onUnmounted } from 'vue';
import { 
  RefreshCw, X, ShieldCheck, Loader, CheckCircle, XCircle, Undo2
} from 'lucide-vue-next';
import type { TextClickCaptchaData, WordGroupCaptchaData, IconClickCaptchaData } from '../types.js';

const RefreshCwIcon = RefreshCw;
const XIcon = X;
const ShieldCheckIcon = ShieldCheck;
const LoaderIcon = Loader;
const CheckCircleIcon = CheckCircle;
const XCircleIcon = XCircle;
const UndoIcon = Undo2;

type ClickCaptchaData = TextClickCaptchaData | WordGroupCaptchaData | IconClickCaptchaData;

const props = withDefaults(defineProps<{
  visible: boolean;
  /** 验证码类型 */
  captchaType: 'textClick' | 'wordGroup' | 'iconClick';
  /** 获取验证码数据的函数 */
  fetchCaptcha: () => Promise<ClickCaptchaData>;
  /** 验证验证码的函数 */
  verifyCaptcha: (token: string, clicks: Array<{ x: number; y: number }>) => Promise<{ valid: boolean }>;
  /** 需要点击的次数 */
  clickCount?: number;
  /** 标题 */
  title?: string;
  /** 刷新按钮文字 */
  refreshText?: string;
  /** 关闭按钮文字 */
  closeText?: string;
  /** 验证成功文字 */
  successText?: string;
  /** 验证失败文字 */
  failText?: string;
}>(), {
  clickCount: 3,
  title: '安全验证',
  refreshText: '换一张',
  closeText: '关闭',
  successText: '验证成功',
  failText: '验证失败，请重试',
});

const emit = defineEmits<{
  (e: 'success', token: string): void;
  (e: 'close'): void;
}>();

const captchaData = ref<ClickCaptchaData | null>(null);
const loading = ref(false);
const verifying = ref(false);
const clicks = ref<Array<{ x: number; y: number }>>([]);
const verifyStatus = ref<'success' | 'fail' | null>(null);

const tip = computed(() => {
  if (!captchaData.value) return '';
  return captchaData.value.tip;
});

const requiredClicks = computed(() => {
  if (!captchaData.value) return props.clickCount;
  if ('targetChars' in captchaData.value) {
    return captchaData.value.targetChars.length;
  }
  if ('targetIcons' in captchaData.value) {
    return captchaData.value.targetIcons.length;
  }
  if ('targetCount' in captchaData.value) {
    return captchaData.value.targetCount;
  }
  return props.clickCount;
});

async function loadCaptcha() {
  loading.value = true;
  verifyStatus.value = null;
  clicks.value = [];
  
  try {
    captchaData.value = await props.fetchCaptcha();
  } catch {
    emit('success', '');
  } finally {
    loading.value = false;
  }
}

function refresh() {
  loadCaptcha();
}

function handleClose() {
  emit('close');
}

function handleImageClick(e: MouseEvent) {
  if (verifying.value || verifyStatus.value === 'success' || loading.value) return;
  
  const target = e.currentTarget as HTMLElement;
  const rect = target.getBoundingClientRect();
  const x = Math.round(e.clientX - rect.left);
  const y = Math.round(e.clientY - rect.top);
  
  clicks.value.push({ x, y });
  
  // 达到所需点击次数后自动验证
  if (clicks.value.length >= requiredClicks.value) {
    verify();
  }
}

function undoClick() {
  if (clicks.value.length > 0) {
    clicks.value.pop();
  }
}

async function verify() {
  if (!captchaData.value || verifying.value) return;
  
  verifying.value = true;
  try {
    const res = await props.verifyCaptcha(captchaData.value.token, clicks.value);
    
    if (res.valid) {
      verifyStatus.value = 'success';
      setTimeout(() => {
        emit('success', captchaData.value!.token);
      }, 600);
    } else {
      verifyStatus.value = 'fail';
      setTimeout(() => {
        verifyStatus.value = null;
        clicks.value = [];
        loadCaptcha();
      }, 1000);
    }
  } catch {
    verifyStatus.value = 'fail';
    setTimeout(() => {
      verifyStatus.value = null;
      clicks.value = [];
    }, 1000);
  } finally {
    verifying.value = false;
  }
}

watch(() => props.visible, (val) => {
  if (val) {
    loadCaptcha();
  } else {
    verifyStatus.value = null;
    clicks.value = [];
  }
});

defineExpose({
  refresh,
});
</script>

<style scoped>
.click-captcha-overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.captcha-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
}

.captcha-modal {
  position: relative;
  background: var(--captcha-bg, #fff);
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
  overflow: hidden;
  width: 360px;
}

.captcha-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  background: linear-gradient(135deg, var(--captcha-primary, #0052d9) 0%, #003eb3 100%);
  color: #fff;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
  font-size: 15px;
}

.header-icon {
  width: 20px;
  height: 20px;
}

.close-btn {
  width: 32px;
  height: 32px;
  background: rgba(255, 255, 255, 0.1);
  border: none;
  border-radius: 8px;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.close-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.close-btn svg {
  width: 18px;
  height: 18px;
}

.captcha-body {
  padding: 20px;
}

/* 提示区域 */
.captcha-tip {
  text-align: center;
  padding: 12px 16px;
  background: var(--captcha-bg-secondary, #f5f7fa);
  border-radius: 8px;
  margin-bottom: 16px;
  font-size: 14px;
  color: var(--captcha-text-primary, #1f2937);
}

.tip-icons {
  font-size: 18px;
  letter-spacing: 4px;
}

/* 图片区域 */
.captcha-image-wrapper {
  position: relative;
  margin-bottom: 16px;
}

.captcha-image {
  position: relative;
  width: 320px;
  height: 160px;
  border-radius: 12px;
  overflow: hidden;
  background: var(--captcha-bg-secondary, #f5f7fa);
  user-select: none;
  cursor: crosshair;
}

.captcha-image.loading {
  cursor: default;
}

.loading-overlay {
  position: absolute;
  inset: 0;
  background: var(--captcha-bg-secondary, #f5f7fa);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--captcha-text-secondary, #6b7280);
  font-size: 14px;
  z-index: 10;
}

.loading-icon {
  width: 32px;
  height: 32px;
  animation: spin 1s linear infinite;
  color: var(--captcha-primary, #0052d9);
}

.bg-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* 点击标记 */
.click-marker {
  position: absolute;
  width: 24px;
  height: 24px;
  background: var(--captcha-primary, #0052d9);
  border: 2px solid #fff;
  border-radius: 50%;
  color: #fff;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  transform: translate(-50%, -50%);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  pointer-events: none;
  animation: marker-pop 0.2s ease-out;
}

.click-marker.success {
  background: #10b981;
}

.click-marker.fail {
  background: #ef4444;
}

@keyframes marker-pop {
  0% {
    transform: translate(-50%, -50%) scale(0.5);
    opacity: 0;
  }
  100% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }
}

/* 验证状态提示 */
.verify-status {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
}

.verify-status.success {
  background: rgba(16, 185, 129, 0.9);
  color: #fff;
}

.verify-status.fail {
  background: rgba(239, 68, 68, 0.9);
  color: #fff;
}

.verify-status svg {
  width: 16px;
  height: 16px;
}

/* 底部操作 */
.captcha-footer {
  display: flex;
  justify-content: center;
  gap: 12px;
}

.action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: transparent;
  border: 1px solid var(--captcha-border, #e5e7eb);
  border-radius: 8px;
  font-size: 13px;
  color: var(--captcha-text-secondary, #6b7280);
  cursor: pointer;
  transition: all 0.2s;
}

.action-btn:hover:not(:disabled) {
  background: var(--captcha-bg-secondary, #f5f7fa);
  color: var(--captcha-text-primary, #1f2937);
  border-color: var(--captcha-primary, #0052d9);
}

.action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.action-btn svg {
  width: 14px;
  height: 14px;
}

.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 动画 */
.captcha-fade-enter-active,
.captcha-fade-leave-active {
  transition: opacity 0.3s ease;
}

.captcha-fade-enter-from,
.captcha-fade-leave-to {
  opacity: 0;
}

.captcha-scale-enter-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.captcha-scale-leave-active {
  transition: all 0.2s ease-in;
}

.captcha-scale-enter-from {
  opacity: 0;
  transform: scale(0.9);
}

.captcha-scale-leave-to {
  opacity: 0;
  transform: scale(0.95);
}

.status-fade-enter-active,
.status-fade-leave-active {
  transition: all 0.3s ease;
}

.status-fade-enter-from,
.status-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}
</style>
