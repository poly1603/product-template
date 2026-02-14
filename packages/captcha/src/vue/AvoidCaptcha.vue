<template>
  <Teleport to="body">
    <Transition name="captcha-fade">
      <div class="avoid-captcha-overlay" v-if="visible">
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
                {{ tip }}
              </div>
              
              <!-- 图片区域 -->
              <div class="captcha-image-wrapper">
                <div 
                  class="captcha-image" 
                  :class="{ loading: loading }"
                  ref="imageRef"
                >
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
                    draggable="false"
                  />
                  
                  <!-- 拖拽路径轨迹 -->
                  <svg
                    class="path-trail"
                    :viewBox="`0 0 ${bgWidth} ${bgHeight}`"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      v-if="trailD"
                      :d="trailD"
                      :stroke="trailColor"
                      stroke-width="8"
                      fill="none"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      opacity="0.25"
                    />
                    <path
                      v-if="trailD"
                      :d="trailD"
                      :stroke="trailColor"
                      stroke-width="3"
                      fill="none"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                    <circle
                      v-if="isDragging && trailEnd"
                      :cx="trailEnd.x"
                      :cy="trailEnd.y"
                      r="5"
                      :fill="trailColor"
                      opacity="0.8"
                    />
                  </svg>
                  
                  <!-- 可拖动对象 -->
                  <div 
                    v-if="captchaData?.objectImage && !loading"
                    class="draggable-object"
                    :class="{ dragging: isDragging, success: verifyStatus === 'success', fail: verifyStatus === 'fail' }"
                    :style="{ left: objectX + 'px', top: objectY + 'px' }"
                    @mousedown.prevent="startDrag"
                    @touchstart.prevent="startDrag"
                  >
                    <img :src="captchaData.objectImage" alt="" draggable="false" />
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
                <button class="action-btn" @click="resetPosition" :disabled="loading || verifying">
                  <UndoIcon />
                  重置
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
import { ref, watch, onUnmounted, computed } from 'vue';
import { 
  RefreshCw, X, ShieldCheck, Loader, CheckCircle, XCircle, Undo2
} from 'lucide-vue-next';
import type { AvoidCaptchaData } from '../types.js';

const RefreshCwIcon = RefreshCw;
const XIcon = X;
const ShieldCheckIcon = ShieldCheck;
const LoaderIcon = Loader;
const CheckCircleIcon = CheckCircle;
const XCircleIcon = XCircle;
const UndoIcon = Undo2;

const props = withDefaults(defineProps<{
  visible: boolean;
  /** 获取验证码数据的函数 */
  fetchCaptcha: () => Promise<AvoidCaptchaData>;
  /** 验证验证码的函数 */
  verifyCaptcha: (token: string, path: Array<{ x: number; y: number }>) => Promise<{ valid: boolean }>;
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

const captchaData = ref<AvoidCaptchaData | null>(null);
const loading = ref(false);
const verifying = ref(false);
const verifyStatus = ref<'success' | 'fail' | null>(null);

const objectX = ref(0);
const objectY = ref(0);
const isDragging = ref(false);
const startX = ref(0);
const startY = ref(0);
const dragPath = ref<Array<{ x: number; y: number }>>([]);

const tip = ref('');

const objectSize = 40;
const bgWidth = 320;
const bgHeight = 160;
const imageRef = ref<HTMLElement | null>(null);

// 轨迹状态（直接绑定到模板 SVG）
const trailD = ref('');
const trailEnd = ref<{ x: number; y: number } | null>(null);
const trailColor = computed(() => {
  if (verifyStatus.value === 'success') return '#10b981';
  if (verifyStatus.value === 'fail') return '#ef4444';
  return '#000000';
});

function drawTrail() {
  const points = dragPath.value;
  if (points.length < 2) {
    trailD.value = '';
    trailEnd.value = null;
    return;
  }
  trailD.value = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  trailEnd.value = { ...points[points.length - 1] };
}

function clearTrail() {
  trailD.value = '';
  trailEnd.value = null;
}

async function loadCaptcha() {
  loading.value = true;
  verifyStatus.value = null;
  dragPath.value = [];
  clearTrail();
  
  try {
    captchaData.value = await props.fetchCaptcha();
    if (captchaData.value) {
      objectX.value = captchaData.value.startPosition.x - objectSize / 2;
      objectY.value = captchaData.value.startPosition.y - objectSize / 2;
      tip.value = captchaData.value.tip;
    }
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

function resetPosition() {
  if (captchaData.value) {
    objectX.value = captchaData.value.startPosition.x - objectSize / 2;
    objectY.value = captchaData.value.startPosition.y - objectSize / 2;
    dragPath.value = [];
    clearTrail();
  }
}

function startDrag(e: MouseEvent | TouchEvent) {
  if (verifying.value || verifyStatus.value === 'success') return;
  
  isDragging.value = true;
  verifyStatus.value = null;
  
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
  const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
  
  // 获取容器偏移
  const rect = imageRef.value?.getBoundingClientRect();
  if (rect) {
    startX.value = clientX - rect.left - objectX.value;
    startY.value = clientY - rect.top - objectY.value;
  } else {
    startX.value = clientX - objectX.value;
    startY.value = clientY - objectY.value;
  }
  
  // 清空并记录起始位置
  const startPoint = { x: objectX.value + objectSize / 2, y: objectY.value + objectSize / 2 };
  dragPath.value = [startPoint];
  clearTrail();
  
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', endDrag);
  document.addEventListener('touchmove', onDrag, { passive: false });
  document.addEventListener('touchend', endDrag);
}

function onDrag(e: MouseEvent | TouchEvent) {
  if (!isDragging.value) return;
  e.preventDefault();
  
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
  const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
  
  // 获取容器偏移
  const rect = imageRef.value?.getBoundingClientRect();
  let newX: number, newY: number;
  
  if (rect) {
    newX = clientX - rect.left - startX.value;
    newY = clientY - rect.top - startY.value;
  } else {
    newX = clientX - startX.value;
    newY = clientY - startY.value;
  }
  
  // 限制在边界内
  newX = Math.max(0, Math.min(newX, bgWidth - objectSize));
  newY = Math.max(0, Math.min(newY, bgHeight - objectSize));
  
  objectX.value = newX;
  objectY.value = newY;
  
  // 记录路径并绘制
  const lastPoint = dragPath.value[dragPath.value.length - 1];
  const currentPoint = { x: newX + objectSize / 2, y: newY + objectSize / 2 };
  const distance = Math.sqrt(
    Math.pow(currentPoint.x - lastPoint.x, 2) + Math.pow(currentPoint.y - lastPoint.y, 2)
  );
  if (distance > 6) {
    dragPath.value.push(currentPoint);
    drawTrail();
  }
}

async function endDrag() {
  if (!isDragging.value) return;
  
  isDragging.value = false;
  document.removeEventListener('mousemove', onDrag);
  document.removeEventListener('mouseup', endDrag);
  document.removeEventListener('touchmove', onDrag);
  document.removeEventListener('touchend', endDrag);
  
  // 记录终点并绘制
  const endPoint = { x: objectX.value + objectSize / 2, y: objectY.value + objectSize / 2 };
  dragPath.value.push(endPoint);
  drawTrail();
  
  if (captchaData.value && dragPath.value.length > 2) {
    verifying.value = true;
    try {
      const res = await props.verifyCaptcha(captchaData.value.token, dragPath.value);
      
      if (res.valid) {
        verifyStatus.value = 'success';
        setTimeout(() => {
          emit('success', captchaData.value!.token);
        }, 600);
      } else {
        verifyStatus.value = 'fail';
        setTimeout(() => {
          verifyStatus.value = null;
          resetPosition();
        }, 1000);
      }
    } catch {
      verifyStatus.value = 'fail';
      setTimeout(() => {
        verifyStatus.value = null;
        resetPosition();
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
    dragPath.value = [];
    clearTrail();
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
.avoid-captcha-overlay {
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

/* 图片区域 */
.captcha-image-wrapper {
  position: relative;
  margin-bottom: 16px;
  overflow: visible;
}

.captcha-image {
  position: relative;
  width: 320px;
  height: 160px;
  border-radius: 12px;
  overflow: visible;
  background: var(--captcha-bg-secondary, #f5f7fa);
  user-select: none;
}

.captcha-image .bg-image {
  border-radius: 12px;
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

/* 路径轨迹 SVG */
.path-trail {
  position: absolute;
  top: 0;
  left: 0;
  width: 320px;
  height: 160px;
  pointer-events: none;
  z-index: 5;
}

/* 可拖动对象 */
.draggable-object {
  position: absolute;
  width: 40px;
  height: 40px;
  cursor: grab;
  z-index: 10;
  transition: transform 0.1s, filter 0.2s;
}

.draggable-object img {
  width: 100%;
  height: 100%;
  filter: drop-shadow(2px 2px 4px rgba(0, 0, 0, 0.3));
  transition: filter 0.2s, transform 0.1s;
}

.draggable-object.dragging {
  cursor: grabbing;
}

.draggable-object.dragging img {
  filter: drop-shadow(4px 4px 8px rgba(0, 0, 0, 0.4));
  transform: scale(1.1);
}

.draggable-object.success img {
  filter: drop-shadow(0 0 12px #10b981);
  transform: scale(1.15);
}

.draggable-object.fail img {
  filter: drop-shadow(0 0 12px #ef4444);
  animation: shake 0.4s ease-in-out;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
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
