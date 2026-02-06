<template>
  <div class="unified-captcha-field" :class="[`mode-${mode}`, { verified: isVerified }]">
    <!-- 弹出式模式（默认） -->
    <template v-if="mode === 'popup'">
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
      
      <!-- 滑块验证码弹窗 -->
      <SliderCaptcha 
        v-if="captchaType === 'slider'"
        :visible="showPopupCaptcha"
        :fetch-captcha="fetchSliderCaptcha"
        :verify-captcha="verifySliderCaptcha"
        @success="onCaptchaSuccess"
        @close="showPopupCaptcha = false"
      />
      
      <!-- 点击类验证码弹窗 -->
      <ClickCaptcha 
        v-else-if="isClickType"
        :visible="showPopupCaptcha"
        :captcha-type="captchaType"
        :fetch-captcha="fetchClickCaptcha"
        :verify-captcha="verifyClickCaptcha"
        @success="onCaptchaSuccess"
        @close="showPopupCaptcha = false"
      />
      
      <!-- 躲避障碍验证码弹窗 -->
      <AvoidCaptcha 
        v-else-if="captchaType === 'avoid'"
        :visible="showPopupCaptcha"
        :fetch-captcha="fetchAvoidCaptcha"
        :verify-captcha="verifyAvoidCaptcha"
        @success="onCaptchaSuccess"
        @close="showPopupCaptcha = false"
      />
    </template>

    <!-- 触发式和嵌入式模式仅支持滑块验证码 -->
    <template v-else>
      <CaptchaField
        :mode="mode"
        :fetch-captcha="fetchSliderCaptcha"
        :verify-captcha="verifySliderCaptcha"
        :trigger-text="triggerText"
        :trigger-active-text="triggerActiveText"
        :popup-trigger-text="popupTriggerText"
        :slider-tip="sliderTip"
        :success-text="successText"
        v-model="internalToken"
        @verified="onCaptchaSuccess"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Shield, ChevronRight, CheckCircle } from 'lucide-vue-next';
import SliderCaptcha from './SliderCaptcha.vue';
import ClickCaptcha from './ClickCaptcha.vue';
import AvoidCaptcha from './AvoidCaptcha.vue';
import CaptchaField from './CaptchaField.vue';
import type { 
  CaptchaType,
  SliderCaptchaData, 
  TextClickCaptchaData, 
  AvoidCaptchaData, 
  WordGroupCaptchaData,
  IconClickCaptchaData,
} from '../types.js';

const ShieldIcon = Shield;
const ChevronRightIcon = ChevronRight;
const CheckCircleIcon = CheckCircle;

type ClickCaptchaData = TextClickCaptchaData | WordGroupCaptchaData | IconClickCaptchaData;

const props = withDefaults(defineProps<{
  /** 验证码类型 */
  captchaType?: 'slider' | 'textClick' | 'avoid' | 'wordGroup' | 'iconClick';
  /** 显示模式 */
  mode?: 'trigger' | 'embed' | 'popup';
  /** 验证码 token (v-model) */
  modelValue?: string;
  /** 获取滑块验证码 */
  fetchSliderCaptcha?: () => Promise<SliderCaptchaData>;
  /** 验证滑块验证码 */
  verifySliderCaptcha?: (token: string, x: number) => Promise<{ valid: boolean }>;
  /** 获取文字点选验证码 */
  fetchTextClickCaptcha?: () => Promise<TextClickCaptchaData>;
  /** 验证文字点选验证码 */
  verifyTextClickCaptcha?: (token: string, clicks: Array<{ x: number; y: number }>) => Promise<{ valid: boolean }>;
  /** 获取躲避障碍验证码 */
  fetchAvoidCaptcha?: () => Promise<AvoidCaptchaData>;
  /** 验证躲避障碍验证码 */
  verifyAvoidCaptcha?: (token: string, path: Array<{ x: number; y: number }>) => Promise<{ valid: boolean }>;
  /** 获取语序选词验证码 */
  fetchWordGroupCaptcha?: () => Promise<WordGroupCaptchaData>;
  /** 验证语序选词验证码 */
  verifyWordGroupCaptcha?: (token: string, clicks: Array<{ x: number; y: number }>) => Promise<{ valid: boolean }>;
  /** 获取图标点选验证码 */
  fetchIconClickCaptcha?: () => Promise<IconClickCaptchaData>;
  /** 验证图标点选验证码 */
  verifyIconClickCaptcha?: (token: string, clicks: Array<{ x: number; y: number }>) => Promise<{ valid: boolean }>;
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
  captchaType: 'slider',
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

const showPopupCaptcha = ref(false);
const isVerified = ref(false);
const internalToken = ref('');

const isClickType = computed(() => 
  ['textClick', 'wordGroup', 'iconClick'].includes(props.captchaType)
);

// 根据类型获取点击类验证码
const fetchClickCaptcha = computed(() => {
  switch (props.captchaType) {
    case 'textClick':
      return props.fetchTextClickCaptcha;
    case 'wordGroup':
      return props.fetchWordGroupCaptcha;
    case 'iconClick':
      return props.fetchIconClickCaptcha;
    default:
      return undefined;
  }
});

// 根据类型验证点击类验证码
const verifyClickCaptcha = computed(() => {
  switch (props.captchaType) {
    case 'textClick':
      return props.verifyTextClickCaptcha;
    case 'wordGroup':
      return props.verifyWordGroupCaptcha;
    case 'iconClick':
      return props.verifyIconClickCaptcha;
    default:
      return undefined;
  }
});

function onCaptchaSuccess(token: string) {
  showPopupCaptcha.value = false;
  isVerified.value = true;
  internalToken.value = token;
  emit('update:modelValue', token);
  emit('verified', token);
}

function reset() {
  isVerified.value = false;
  internalToken.value = '';
  emit('update:modelValue', '');
}

watch(() => props.modelValue, (val) => {
  if (!val) {
    isVerified.value = false;
    internalToken.value = '';
  }
});

defineExpose({
  reset,
  isVerified,
});
</script>

<style scoped>
.unified-captcha-field {
  width: 100%;
}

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
</style>
