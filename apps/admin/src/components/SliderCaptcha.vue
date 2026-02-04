<template>
  <div class="slider-captcha" v-if="visible">
    <div class="captcha-overlay" @click="handleClose"></div>
    <div class="captcha-modal">
      <div class="captcha-header">
        <span>请完成安全验证</span>
        <button class="close-btn" @click="handleClose">×</button>
      </div>
      <div class="captcha-body">
        <div class="captcha-image" ref="imageRef">
          <img :src="captchaData?.bgImage" alt="背景" class="bg-image" />
          <img 
            :src="captchaData?.sliderImage" 
            alt="滑块" 
            class="slider-image"
            :style="{ left: sliderX + 'px', top: captchaData?.y + 'px' }"
          />
        </div>
        <div class="slider-track">
          <div class="slider-progress" :style="{ width: sliderX + 'px' }"></div>
          <div 
            class="slider-handle" 
            :style="{ left: sliderX + 'px' }"
            @mousedown="startDrag"
            @touchstart="startDrag"
          >
            <span>→</span>
          </div>
          <span class="slider-tip" v-if="sliderX === 0">拖动滑块完成验证</span>
        </div>
        <div class="captcha-footer">
          <button class="refresh-btn" @click="refresh" :disabled="loading">
            <RefreshIcon :class="{ spinning: loading }" />
            刷新
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { RefreshCw } from 'lucide-vue-next';
import { apiGet, apiPost } from '../api/http';

const RefreshIcon = RefreshCw;

interface CaptchaData {
  token: string;
  bgImage: string;
  sliderImage: string;
  y: number;
}

const props = defineProps<{
  visible: boolean;
}>();

const emit = defineEmits<{
  (e: 'success', token: string): void;
  (e: 'close'): void;
}>();

const captchaData = ref<CaptchaData | null>(null);
const loading = ref(false);
const sliderX = ref(0);
const isDragging = ref(false);
const startX = ref(0);
const imageRef = ref<HTMLElement | null>(null);

async function loadCaptcha() {
  loading.value = true;
  try {
    captchaData.value = await apiGet<CaptchaData>('/auth/captcha');
    sliderX.value = 0;
  } catch {
    // Fallback - skip captcha if API fails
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
  isDragging.value = true;
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
  startX.value = clientX - sliderX.value;
  
  document.addEventListener('mousemove', onDrag);
  document.addEventListener('mouseup', endDrag);
  document.addEventListener('touchmove', onDrag);
  document.addEventListener('touchend', endDrag);
}

function onDrag(e: MouseEvent | TouchEvent) {
  if (!isDragging.value) return;
  
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
  let newX = clientX - startX.value;
  
  // 限制范围
  const maxX = 300 - 50; // bgWidth - sliderSize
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
  
  // 验证
  if (captchaData.value) {
    try {
      const res = await apiPost<{ valid: boolean }>('/auth/captcha/verify', {
        token: captchaData.value.token,
        x: sliderX.value
      });
      
      if (res.valid) {
        emit('success', captchaData.value.token);
      } else {
        // 验证失败，刷新
        sliderX.value = 0;
        await loadCaptcha();
      }
    } catch {
      sliderX.value = 0;
    }
  }
}

watch(() => props.visible, (val) => {
  if (val) {
    loadCaptcha();
  }
});

onMounted(() => {
  if (props.visible) {
    loadCaptcha();
  }
});
</script>

<style scoped>
.slider-captcha {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
}

.captcha-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
}

.captcha-modal {
  position: relative;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  overflow: hidden;
  width: 340px;
}

.captcha-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #e4e4e7;
  font-weight: 500;
}

.close-btn {
  background: none;
  border: none;
  font-size: 24px;
  color: #71717a;
  cursor: pointer;
  line-height: 1;
}

.close-btn:hover {
  color: #18181b;
}

.captcha-body {
  padding: 20px;
}

.captcha-image {
  position: relative;
  width: 300px;
  height: 180px;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 16px;
  user-select: none;
}

.bg-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.slider-image {
  position: absolute;
  width: 50px;
  height: 50px;
  user-select: none;
  pointer-events: none;
}

.slider-track {
  position: relative;
  height: 44px;
  background: #f4f4f5;
  border-radius: 22px;
  border: 1px solid #e4e4e7;
}

.slider-progress {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  border-radius: 22px;
  transition: none;
}

.slider-handle {
  position: absolute;
  top: -3px;
  width: 50px;
  height: 50px;
  background: #fff;
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  cursor: grab;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: #667eea;
  transition: transform 0.1s;
  user-select: none;
}

.slider-handle:hover {
  transform: scale(1.05);
}

.slider-handle:active {
  cursor: grabbing;
  transform: scale(0.95);
}

.slider-tip {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  color: #a1a1aa;
  font-size: 13px;
  pointer-events: none;
}

.captcha-footer {
  margin-top: 16px;
  text-align: center;
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: transparent;
  border: 1px solid #e4e4e7;
  border-radius: 6px;
  font-size: 13px;
  color: #52525b;
  cursor: pointer;
  transition: all 0.2s;
}

.refresh-btn:hover {
  background: #f4f4f5;
  color: #18181b;
}

.refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.refresh-btn svg {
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
</style>
