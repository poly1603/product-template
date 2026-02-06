<template>
  <Teleport to="body">
    <Transition name="captcha-fade">
      <div class="slider-captcha-overlay" v-if="visible">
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
                    alt="背景" 
                    class="bg-image"
                  />
                  
                  <!-- 拼图块 -->
                  <img 
                    v-if="captchaData?.sliderImage && !loading"
                    :src="captchaData.sliderImage" 
                    alt="拼图块" 
                    class="puzzle-piece"
                    :class="{ success: verifyStatus === 'success', fail: verifyStatus === 'fail' }"
                    :style="{ 
                      left: (sliderX - padding) + 'px', 
                      top: ((captchaData?.y || 0) - padding) + 'px'
                    }"
                  />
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
              
              <!-- 滑块轨道 -->
              <div 
                class="slider-track-wrapper"
                :class="{ 
                  dragging: isDragging,
                  success: verifyStatus === 'success',
                  fail: verifyStatus === 'fail'
                }"
              >
                <div class="slider-track">
                  <div 
                    class="slider-progress" 
                    :style="{ width: (sliderX + sliderHandleWidth / 2 + 4) + 'px' }"
                  ></div>
                  
                  <span class="slider-tip" v-if="sliderX === 0 && !isDragging">
                    <MoveHorizontalIcon />
                    {{ sliderTip }}
                  </span>
                </div>
                
                <div 
                  class="slider-handle" 
                  :style="{ left: (sliderX + 4) + 'px' }"
                  @mousedown.prevent="startDrag"
                  @touchstart.prevent="startDrag"
                >
                  <ArrowRightIcon v-if="!isDragging && verifyStatus !== 'success'" />
                  <CheckIcon v-else-if="verifyStatus === 'success'" />
                  <GripVerticalIcon v-else />
                </div>
              </div>
              
              <!-- 底部操作 -->
              <div class="captcha-footer">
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
import { ref, watch, onUnmounted } from 'vue';
import { 
  RefreshCw, X, ShieldCheck, ArrowRight, Check, GripVertical, 
  MoveHorizontal, Loader, CheckCircle, XCircle 
} from 'lucide-vue-next';
import type { SliderCaptchaData } from '../types.js';

const RefreshCwIcon = RefreshCw;
const XIcon = X;
const ShieldCheckIcon = ShieldCheck;
const ArrowRightIcon = ArrowRight;
const CheckIcon = Check;
const GripVerticalIcon = GripVertical;
const MoveHorizontalIcon = MoveHorizontal;
const LoaderIcon = Loader;
const CheckCircleIcon = CheckCircle;
const XCircleIcon = XCircle;

const props = withDefaults(defineProps<{
  visible: boolean;
  /** 获取验证码数据的函数 */
  fetchCaptcha: () => Promise<SliderCaptchaData>;
  /** 验证验证码的函数 */
  verifyCaptcha: (token: string, x: number) => Promise<{ valid: boolean }>;
  /** 标题 */
  title?: string;
  /** 滑块提示文字 */
  sliderTip?: string;
  /** 刷新按钮文字 */
  refreshText?: string;
  /** 关闭按钮文字 */
  closeText?: string;
  /** 验证成功文字 */
  successText?: string;
  /** 验证失败文字 */
  failText?: string;
}>(), {
  title: '安全验证',
  sliderTip: '向右拖动滑块填充拼图',
  refreshText: '换一张',
  closeText: '关闭',
  successText: '验证成功',
  failText: '验证失败，请重试',
});

const emit = defineEmits<{
  (e: 'success', token: string): void;
  (e: 'close'): void;
}>();

const captchaData = ref<SliderCaptchaData | null>(null);
const loading = ref(false);
const verifying = ref(false);
const sliderX = ref(0);
const isDragging = ref(false);
const startX = ref(0);
const verifyStatus = ref<'success' | 'fail' | null>(null);

const bgWidth = 320;
const pieceSize = 42;
const radius = 9;
const padding = Math.ceil(radius * 1.2);
const sliderHandleWidth = 40; // 滑块按钮宽度
const sliderTrackPadding = 4; // 轨道内边距

async function loadCaptcha() {
  loading.value = true;
  verifyStatus.value = null;
  sliderX.value = 0;
  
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

function startDrag(e: MouseEvent | TouchEvent) {
  if (verifying.value || verifyStatus.value === 'success') return;
  
  isDragging.value = true;
  verifyStatus.value = null;
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
  startX.value = clientX - sliderX.value;
  
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', endDrag);
  document.addEventListener('touchmove', onDrag, { passive: false });
  document.addEventListener('touchend', endDrag);
}

function onDrag(e: MouseEvent | TouchEvent) {
  if (!isDragging.value) return;
  e.preventDefault();
  
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
  let newX = clientX - startX.value;
  
  // 滑块轨道最大可拖动距离 = 轨道宽度 - 滑块宽度 - 两侧边距
  // 轨道宽度 320px，滑块宽度 40px，起始偏移 4px
  // 最大 X = 320 - 40 - 4*2 = 272px，使滑块右边缘到达轨道右边缘
  const maxX = bgWidth - sliderHandleWidth - sliderTrackPadding * 2;
  newX = Math.max(0, Math.min(newX, maxX));
  
  sliderX.value = newX;
}

async function endDrag() {
  if (!isDragging.value) return;
  
  isDragging.value = false;
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', endDrag);
  document.removeEventListener('touchmove', onDrag);
  document.removeEventListener('touchend', endDrag);
  
  if (sliderX.value < 10) {
    sliderX.value = 0;
    return;
  }
  
  if (captchaData.value) {
    verifying.value = true;
    try {
      const res = await props.verifyCaptcha(captchaData.value.token, sliderX.value);
      
      if (res.valid) {
        verifyStatus.value = 'success';
        setTimeout(() => {
          emit('success', captchaData.value!.token);
        }, 600);
      } else {
        verifyStatus.value = 'fail';
        setTimeout(() => {
          verifyStatus.value = null;
          sliderX.value = 0;
          loadCaptcha();
        }, 1000);
      }
    } catch {
      verifyStatus.value = 'fail';
      setTimeout(() => {
        verifyStatus.value = null;
        sliderX.value = 0;
      }, 1000);
    } finally {
      verifying.value = false;
    }
  }
}

watch(() => props.visible, (val) => {
  if (val) {
    loadCaptcha();
  } else {
    verifyStatus.value = null;
    sliderX.value = 0;
  }
});

onUnmounted(() => {
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', endDrag);
  document.removeEventListener('touchmove', onDrag);
  document.removeEventListener('touchend', endDrag);
});

defineExpose({
  refresh,
});
</script>

<style scoped>
.slider-captcha-overlay {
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
}

.captcha-image.loading {
  display: flex;
  align-items: center;
  justify-content: center;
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

.puzzle-piece {
  position: absolute;
  width: 60px;
  height: 60px;
  filter: drop-shadow(2px 2px 4px rgba(0, 0, 0, 0.3));
  user-select: none;
  pointer-events: none;
  transition: filter 0.3s;
}

.puzzle-piece.success {
  filter: drop-shadow(0 0 8px #10b981);
}

.puzzle-piece.fail {
  filter: drop-shadow(0 0 8px #ef4444);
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

/* 滑块轨道 */
.slider-track-wrapper {
  position: relative;
  margin-bottom: 16px;
  height: 48px;
}

.slider-track {
  position: absolute;
  inset: 0;
  background: var(--captcha-bg-secondary, #f5f7fa);
  border-radius: 24px;
  border: 2px solid var(--captcha-border, #e5e7eb);
  transition: border-color 0.3s;
  overflow: hidden;
}

.slider-track-wrapper.dragging .slider-track {
  border-color: var(--captcha-primary, #0052d9);
}

.slider-track-wrapper.success .slider-track {
  border-color: #10b981;
}

.slider-track-wrapper.fail .slider-track {
  border-color: #ef4444;
}

.slider-progress {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: linear-gradient(90deg, var(--captcha-primary, #0052d9) 0%, rgba(0, 82, 217, 0.6) 100%);
  border-radius: 24px;
  transition: background 0.3s;
}

.slider-track-wrapper.success .slider-progress {
  background: linear-gradient(90deg, #10b981 0%, #34d399 100%);
}

.slider-track-wrapper.fail .slider-progress {
  background: linear-gradient(90deg, #ef4444 0%, #f87171 100%);
}

.slider-handle {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  background: #fff;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  cursor: grab;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--captcha-primary, #0052d9);
  transition: box-shadow 0.15s, border-color 0.15s;
  user-select: none;
  z-index: 10;
  border: 3px solid transparent;
}

.slider-handle:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}

.slider-handle:active {
  cursor: grabbing;
}

.slider-track-wrapper.dragging .slider-handle {
  border-color: var(--captcha-primary, #0052d9);
}

.slider-track-wrapper.success .slider-handle {
  color: #10b981;
  border-color: #10b981;
}

.slider-track-wrapper.fail .slider-handle {
  color: #ef4444;
  border-color: #ef4444;
}

.slider-handle svg {
  width: 20px;
  height: 20px;
}

.slider-tip {
  position: absolute;
  left: 60px;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--captcha-text-secondary, #6b7280);
  font-size: 13px;
  pointer-events: none;
}

.slider-tip svg {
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

.action-btn:hover {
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
