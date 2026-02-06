<template>
  <div class="captcha-field" :class="[`mode-${mode}`, { verified: isVerified }]">
    <!-- 触发式模式 -->
    <template v-if="mode === 'trigger'">
      <div 
        class="trigger-wrapper"
        @mouseenter="showTriggerCaptcha = true"
        @mouseleave="onTriggerMouseLeave"
      >
        <!-- 未验证时显示触发条 -->
        <div v-if="!isVerified" class="trigger-bar" :class="{ active: showTriggerCaptcha }">
          <div class="trigger-content">
            <ArrowRightIcon class="trigger-icon" />
            <span>{{ showTriggerCaptcha ? triggerActiveText : triggerText }}</span>
          </div>
        </div>
        
        <!-- 验证成功状态 -->
        <div v-else class="success-bar">
          <CheckCircleIcon class="success-icon" />
          <span>{{ successText }}</span>
        </div>
        
        <!-- 触发式弹出的验证区域 -->
        <Transition name="captcha-slide">
          <div 
            v-if="showTriggerCaptcha && !isVerified" 
            class="trigger-captcha-popup"
            @mouseenter="clearHideTimer"
            @mouseleave="startHideTimer"
          >
            <div class="popup-header">
              <HelpCircleIcon class="header-icon" title="帮助" />
              <RefreshCwIcon class="header-icon" :class="{ spinning: loading }" @click="refresh" title="刷新" />
              <HeadphonesIcon class="header-icon" title="客服" />
            </div>
            <div class="captcha-image-area">
              <div v-if="loading" class="loading-state">
                <LoaderIcon class="loading-icon" />
              </div>
              <template v-else-if="captchaData">
                <img :src="captchaData.bgImage" class="bg-image" />
                <img 
                  :src="captchaData.sliderImage" 
                  class="puzzle-piece"
                  :class="{ success: verifyStatus === 'success', fail: verifyStatus === 'fail' }"
                  :style="{ left: (sliderX - padding) + 'px', top: ((captchaData.y || 0) - padding) + 'px' }"
                />
              </template>
            </div>
            <div class="slider-area">
              <input 
                type="text" 
                class="slider-input"
                placeholder=""
                readonly
              />
              <div 
                class="slider-handle-inline"
                :style="{ left: sliderX + 'px' }"
                @mousedown.prevent="startDrag"
                @touchstart.prevent="startDrag"
              >
                <ArrowRightIcon />
              </div>
            </div>
          </div>
        </Transition>
      </div>
    </template>

    <!-- 嵌入式模式 -->
    <template v-else-if="mode === 'embed'">
      <div class="embed-wrapper">
        <!-- 验证成功状态 -->
        <div v-if="isVerified" class="success-bar embed-success">
          <CheckCircleIcon class="success-icon" />
          <span>{{ successText }}</span>
        </div>
        
        <template v-else>
          <!-- 嵌入式验证区域 -->
          <div class="embed-captcha">
            <div class="embed-header">
              <HelpCircleIcon class="header-icon" title="帮助" />
              <RefreshCwIcon class="header-icon" :class="{ spinning: loading }" @click="refresh" title="刷新" />
              <HeadphonesIcon class="header-icon" title="客服" />
            </div>
            <div class="captcha-image-area embed-image">
              <div v-if="loading" class="loading-state">
                <LoaderIcon class="loading-icon" />
              </div>
              <template v-else-if="captchaData">
                <img :src="captchaData.bgImage" class="bg-image" />
                <img 
                  :src="captchaData.sliderImage" 
                  class="puzzle-piece"
                  :class="{ success: verifyStatus === 'success', fail: verifyStatus === 'fail' }"
                  :style="{ left: (sliderX - padding) + 'px', top: ((captchaData.y || 0) - padding) + 'px' }"
                />
              </template>
            </div>
          </div>
          
          <!-- 嵌入式滑块 -->
          <div class="embed-slider">
            <div 
              class="slider-handle-embed"
              :style="{ left: sliderX + 'px' }"
              @mousedown.prevent="startDrag"
              @touchstart.prevent="startDrag"
            >
              <ArrowRightIcon />
            </div>
            <span class="slider-tip" v-if="sliderX === 0">{{ sliderTip }}</span>
          </div>
        </template>
      </div>
    </template>

    <!-- 弹出式模式 -->
    <template v-else-if="mode === 'popup'">
      <div class="popup-wrapper">
        <!-- 未验证时显示点击区域 -->
        <div v-if="!isVerified" class="popup-trigger" @click="showPopupCaptcha = true">
          <ShieldIcon class="trigger-shield-icon" />
          <span>{{ popupTriggerText }}</span>
          <ChevronRightIcon class="trigger-arrow" />
        </div>
        
        <!-- 验证成功状态 -->
        <div v-else class="success-bar">
          <CheckCircleIcon class="success-icon" />
          <span>{{ successText }}</span>
        </div>
      </div>
      
      <!-- 弹出式验证码弹窗 -->
      <SliderCaptcha 
        :visible="showPopupCaptcha"
        :fetch-captcha="fetchCaptcha"
        :verify-captcha="verifyCaptcha"
        @success="onPopupSuccess"
        @close="showPopupCaptcha = false"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';
import { 
  ArrowRight, CheckCircle, RefreshCw, Loader, Shield, ChevronRight,
  HelpCircle, Headphones
} from 'lucide-vue-next';
import SliderCaptcha from './SliderCaptcha.vue';
import type { SliderCaptchaData } from '../types.js';

const ArrowRightIcon = ArrowRight;
const CheckCircleIcon = CheckCircle;
const RefreshCwIcon = RefreshCw;
const LoaderIcon = Loader;
const ShieldIcon = Shield;
const ChevronRightIcon = ChevronRight;
const HelpCircleIcon = HelpCircle;
const HeadphonesIcon = Headphones;

const props = withDefaults(defineProps<{
  /** 显示模式 */
  mode?: 'trigger' | 'embed' | 'popup';
  /** 验证码 token (v-model) */
  modelValue?: string;
  /** 获取验证码数据的函数 */
  fetchCaptcha: () => Promise<SliderCaptchaData>;
  /** 验证验证码的函数 */
  verifyCaptcha: (token: string, x: number) => Promise<{ valid: boolean }>;
  /** 触发式提示文字 */
  triggerText?: string;
  /** 触发式激活提示文字 */
  triggerActiveText?: string;
  /** 弹出式触发文字 */
  popupTriggerText?: string;
  /** 滑块提示文字 */
  sliderTip?: string;
  /** 验证成功文字 */
  successText?: string;
}>(), {
  mode: 'popup',
  modelValue: '',
  triggerText: '鼠标移入验证',
  triggerActiveText: '请完成验证',
  popupTriggerText: '点击进行安全验证',
  sliderTip: '向右拖动滑块填充拼图',
  successText: '验证成功',
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'verified', token: string): void;
}>();

// 状态
const captchaData = ref<SliderCaptchaData | null>(null);
const loading = ref(false);
const isVerified = ref(false);
const verifyStatus = ref<'success' | 'fail' | null>(null);
const sliderX = ref(0);
const isDragging = ref(false);
const startX = ref(0);

// 触发式状态
const showTriggerCaptcha = ref(false);
const hideTimer = ref<number | null>(null);

// 弹出式状态
const showPopupCaptcha = ref(false);

// 常量
const bgWidth = 320;
const pieceSize = 42;
const radius = 9;
const padding = Math.ceil(radius * 1.2);

// 加载验证码
async function loadCaptcha() {
  if (isVerified.value) return;
  
  loading.value = true;
  verifyStatus.value = null;
  sliderX.value = 0;
  
  try {
    captchaData.value = await props.fetchCaptcha();
  } catch {
    setVerified('');
  } finally {
    loading.value = false;
  }
}

function refresh() {
  loadCaptcha();
}

function setVerified(token: string) {
  isVerified.value = true;
  emit('update:modelValue', token);
  emit('verified', token);
}

function reset() {
  isVerified.value = false;
  captchaData.value = null;
  sliderX.value = 0;
  verifyStatus.value = null;
  emit('update:modelValue', '');
  
  if (props.mode !== 'popup') {
    loadCaptcha();
  }
}

// 触发式相关
function clearHideTimer() {
  if (hideTimer.value) {
    clearTimeout(hideTimer.value);
    hideTimer.value = null;
  }
}

function startHideTimer() {
  clearHideTimer();
  hideTimer.value = window.setTimeout(() => {
    if (!isDragging.value) {
      showTriggerCaptcha.value = false;
    }
  }, 300);
}

function onTriggerMouseLeave() {
  startHideTimer();
}

// 弹出式相关
function onPopupSuccess(token: string) {
  showPopupCaptcha.value = false;
  setVerified(token);
}

// 拖拽相关
function startDrag(e: MouseEvent | TouchEvent) {
  if (loading.value || isVerified.value) return;
  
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
  
  const pieceWidth = pieceSize + padding * 2;
  const maxX = bgWidth - pieceWidth;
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
    try {
      const res = await props.verifyCaptcha(captchaData.value.token, sliderX.value);
      
      if (res.valid) {
        verifyStatus.value = 'success';
        setTimeout(() => {
          setVerified(captchaData.value!.token);
          showTriggerCaptcha.value = false;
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
    }
  }
}

// 初始化
onMounted(() => {
  if (props.mode !== 'popup') {
    loadCaptcha();
  }
});

watch(() => showTriggerCaptcha.value, (val) => {
  if (val && !captchaData.value && !isVerified.value) {
    loadCaptcha();
  }
});

onUnmounted(() => {
  clearHideTimer();
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', endDrag);
  document.removeEventListener('touchmove', onDrag);
  document.removeEventListener('touchend', endDrag);
});

// 暴露方法
defineExpose({
  reset,
  refresh,
  isVerified,
});
</script>

<style scoped>
.captcha-field {
  width: 100%;
}

/* 通用样式 */
.success-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: linear-gradient(135deg, #10b981 0%, #34d399 100%);
  border-radius: 8px;
  color: #fff;
  font-size: 14px;
  font-weight: 500;
}

.success-icon {
  width: 20px;
  height: 20px;
}

.header-icon {
  width: 18px;
  height: 18px;
  color: #9ca3af;
  cursor: pointer;
  transition: color 0.2s;
}

.header-icon:hover {
  color: #6b7280;
}

.header-icon.spinning {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 验证码图片区域 */
.captcha-image-area {
  position: relative;
  width: 320px;
  height: 160px;
  background: #f3f4f6;
  border-radius: 8px;
  overflow: hidden;
}

.bg-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.puzzle-piece {
  position: absolute;
  width: 60px;
  height: 60px;
  filter: drop-shadow(2px 2px 4px rgba(0, 0, 0, 0.3));
  pointer-events: none;
  transition: filter 0.3s;
}

.puzzle-piece.success {
  filter: drop-shadow(0 0 8px #10b981);
}

.puzzle-piece.fail {
  filter: drop-shadow(0 0 8px #ef4444);
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}

.loading-icon {
  width: 32px;
  height: 32px;
  color: var(--captcha-primary, #0052d9);
  animation: spin 1s linear infinite;
}

/* ========== 触发式模式 ========== */
.trigger-wrapper {
  position: relative;
}

.trigger-bar {
  display: flex;
  align-items: center;
  padding: 12px 16px;
  background: var(--captcha-bg-secondary, #f5f7fa);
  border: 1px solid var(--captcha-border, #e5e7eb);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.trigger-bar:hover,
.trigger-bar.active {
  border-color: var(--captcha-primary, #0052d9);
  background: var(--captcha-bg, #fff);
}

.trigger-content {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--captcha-text-secondary, #6b7280);
  font-size: 14px;
}

.trigger-icon {
  width: 18px;
  height: 18px;
  color: var(--captcha-primary, #0052d9);
}

.trigger-captcha-popup {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 8px;
  background: var(--captcha-bg, #fff);
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
  padding: 12px;
  z-index: 100;
}

.popup-header {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-bottom: 8px;
}

.slider-area {
  position: relative;
  margin-top: 12px;
}

.slider-input {
  width: 100%;
  height: 40px;
  background: var(--captcha-bg-secondary, #f5f7fa);
  border: 1px solid var(--captcha-border, #e5e7eb);
  border-radius: 8px;
  padding: 0 48px 0 12px;
}

.slider-handle-inline {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  width: 32px;
  height: 32px;
  background: var(--captcha-primary, #0052d9);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  cursor: grab;
  transition: background 0.2s;
}

.slider-handle-inline:hover {
  background: #003eb3;
}

.slider-handle-inline:active {
  cursor: grabbing;
}

.slider-handle-inline svg {
  width: 18px;
  height: 18px;
}

/* ========== 嵌入式模式 ========== */
.embed-wrapper {
  width: 100%;
}

.embed-success {
  max-width: 320px;
}

.embed-captcha {
  position: relative;
}

.embed-header {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 8px;
  z-index: 10;
}

.embed-header .header-icon {
  color: rgba(255, 255, 255, 0.8);
  filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
}

.embed-header .header-icon:hover {
  color: #fff;
}

.embed-image {
  border-radius: 8px 8px 0 0;
}

.embed-slider {
  position: relative;
  display: flex;
  align-items: center;
  height: 48px;
  background: var(--captcha-bg-secondary, #f5f7fa);
  border: 1px solid var(--captcha-border, #e5e7eb);
  border-top: none;
  border-radius: 0 0 8px 8px;
  padding: 0 8px;
}

.slider-handle-embed {
  position: absolute;
  left: 4px;
  width: 40px;
  height: 40px;
  background: #fff;
  border: 2px solid var(--captcha-border, #e5e7eb);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--captcha-primary, #0052d9);
  cursor: grab;
  transition: all 0.2s;
  z-index: 10;
}

.slider-handle-embed:hover {
  border-color: var(--captcha-primary, #0052d9);
  box-shadow: 0 2px 8px rgba(0, 82, 217, 0.2);
}

.slider-handle-embed:active {
  cursor: grabbing;
}

.slider-handle-embed svg {
  width: 20px;
  height: 20px;
}

.slider-tip {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  color: var(--captcha-primary, #0052d9);
  font-size: 14px;
  pointer-events: none;
}

/* ========== 弹出式模式 ========== */
.popup-wrapper {
  width: 100%;
}

.popup-trigger {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: var(--captcha-bg-secondary, #f5f7fa);
  border: 1px solid var(--captcha-border, #e5e7eb);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  color: var(--captcha-text-secondary, #6b7280);
  font-size: 14px;
}

.popup-trigger:hover {
  border-color: var(--captcha-primary, #0052d9);
  background: var(--captcha-bg, #fff);
}

.trigger-shield-icon {
  width: 20px;
  height: 20px;
  color: var(--captcha-primary, #0052d9);
}

.trigger-arrow {
  width: 16px;
  height: 16px;
  margin-left: auto;
}

/* 动画 */
.captcha-slide-enter-active {
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.captcha-slide-leave-active {
  transition: all 0.2s ease-in;
}

.captcha-slide-enter-from {
  opacity: 0;
  transform: translateY(-10px);
}

.captcha-slide-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}
</style>
