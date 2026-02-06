<template>
  <div class="login-page">
    <!-- 背景装饰 -->
    <div class="bg-decoration">
      <div class="circle circle-1"></div>
      <div class="circle circle-2"></div>
      <div class="circle circle-3"></div>
    </div>
    
    <div class="login-container">
      <!-- 左侧品牌区 -->
      <div class="login-branding">
        <div class="branding-content">
          <div class="logo">
            <LayoutDashboardIcon class="logo-icon" />
          </div>
          <h1 class="brand-title">Admin</h1>
          <p class="brand-desc">企业级管理后台解决方案</p>
          
          <div class="features">
            <div class="feature-item">
              <div class="feature-icon">
                <ShieldCheckIcon />
              </div>
              <div class="feature-text">
                <h4>安全可靠</h4>
                <p>多重安全验证，数据加密存储</p>
              </div>
            </div>
            <div class="feature-item">
              <div class="feature-icon">
                <ZapIcon />
              </div>
              <div class="feature-text">
                <h4>高效便捷</h4>
                <p>简洁直观的操作界面</p>
              </div>
            </div>
            <div class="feature-item">
              <div class="feature-icon">
                <LayersIcon />
              </div>
              <div class="feature-text">
                <h4>灵活扩展</h4>
                <p>模块化设计，按需配置</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 右侧登录区 -->
      <div class="login-form-area">
        <div class="form-wrapper">
          <div class="form-header">
            <h2>欢迎回来</h2>
            <p>请登录您的账户继续</p>
          </div>

          <div class="login-form">
            <div class="form-item">
              <t-input 
                v-model="form.account" 
                size="large" 
                placeholder="用户名 / 邮箱 / 手机号"
                :prefix-icon="UserIcon"
              />
            </div>
            <div class="form-item">
              <t-input 
                v-model="form.password" 
                type="password" 
                size="large" 
                placeholder="密码"
                :prefix-icon="LockIcon"
              />
            </div>
            <div v-if="captchaEnabled" class="form-item">
              <UnifiedCaptcha
                ref="captchaRef"
                v-model="captchaToken"
                :captcha-type="captchaType"
                :fetch-slider-captcha="fetchSliderCaptcha"
                :verify-slider-captcha="verifySliderCaptcha"
                :fetch-text-click-captcha="fetchTextClickCaptcha"
                :verify-text-click-captcha="verifyTextClickCaptcha"
                :fetch-avoid-captcha="fetchAvoidCaptcha"
                :verify-avoid-captcha="verifyAvoidCaptcha"
                :fetch-word-group-captcha="fetchWordGroupCaptcha"
                :verify-word-group-captcha="verifyWordGroupCaptcha"
                :fetch-icon-click-captcha="fetchIconClickCaptcha"
                :verify-icon-click-captcha="verifyIconClickCaptcha"
                @verified="onCaptchaVerified"
              />
            </div>

            <div class="form-options">
              <t-checkbox v-model="rememberMe">记住我</t-checkbox>
              <a class="forgot-link" href="javascript:;">忘记密码?</a>
            </div>

            <t-alert v-if="error" theme="error" :message="errorMessage" style="margin-bottom: 16px" />
            
            <t-button theme="primary" :loading="loading" block size="large" class="submit-btn" @click="onSubmit">
              <span v-if="!loading">登录</span>
              <span v-else>登录中...</span>
            </t-button>
          </div>
          
          <div class="form-footer">
            <p class="hint">测试账号：admin 或 admin@local / admin123</p>
          </div>
        </div>
        
        <!-- 主题切换 -->
        <button class="theme-toggle" @click="toggleTheme">
          <SunIcon v-if="isDark" />
          <MoonIcon v-else />
        </button>
      </div>
    </div>
    
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed, onMounted, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import { LayoutDashboard, ShieldCheck, Zap, Layers, User, Lock, Sun, Moon } from 'lucide-vue-next';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPost, setAccessToken, themeMode, setThemeMode, initTheme, getActualTheme } from '@product/admin-common';
import { 
  UnifiedCaptcha, 
  type SliderCaptchaData,
  type TextClickCaptchaData,
  type AvoidCaptchaData,
  type WordGroupCaptchaData,
  type IconClickCaptchaData,
} from '@product/captcha/vue';
import '@product/captcha/style.css';

const LayoutDashboardIcon = LayoutDashboard;
const ShieldCheckIcon = ShieldCheck;
const ZapIcon = Zap;
const LayersIcon = Layers;
const UserIcon = User;
const LockIcon = Lock;
const SunIcon = Sun;
const MoonIcon = Moon;

const router = useRouter();

onMounted(async () => {
  initTheme();

  // 检查是否被踢出
  if (sessionStorage.getItem('session_kicked')) {
    sessionStorage.removeItem('session_kicked');
    await nextTick();
    MessagePlugin.warning('您的会话已被管理员终止，请重新登录', 5000);
  }

  try {
    const config = await apiGet<{ captchaEnabled: boolean; captchaType: string }>('/public/config/login');
    captchaEnabled.value = config.captchaEnabled;
    if (config.captchaType) {
      captchaType.value = config.captchaType as SupportedCaptchaType;
    }
  } catch {
    // 使用默认配置
  }
});

const form = reactive({
  account: 'admin',
  password: 'admin123'
});

const loading = ref(false);
const error = ref('');
const captchaToken = ref('');
const captchaVerified = ref(false);
const rememberMe = ref(false);
const captchaRef = ref<InstanceType<typeof UnifiedCaptcha> | null>(null);
const captchaClicks = ref<Array<{ x: number; y: number }>>([]);
const captchaPath = ref<Array<{ x: number; y: number }>>([]);

const captchaEnabled = ref(true);
type SupportedCaptchaType = 'slider' | 'textClick' | 'avoid' | 'wordGroup' | 'iconClick';
const captchaType = ref<SupportedCaptchaType>('slider');

const isDark = computed(() => getActualTheme() === 'dark');

function toggleTheme() {
  const newMode = isDark.value ? 'light' : 'dark';
  setThemeMode(newMode);
}

const errorMessage = computed(() => {
  const messages: Record<string, string> = {
    'captcha_required': '请完成验证码验证',
    'captcha_invalid': '验证码验证失败',
    'invalid_credentials': '账号或密码错误',
    'account_banned': '账号已被禁用',
    'account_inactive': '账号未激活',
    'account_locked': '登录失败次数过多，请稍后再试',
  };
  return messages[error.value] || error.value || '登录失败';
});

type LoginResp = {
  accessToken: string;
  refreshToken: string;
  user: { id: string; email: string; name?: string | null };
};

// 验证码 API
async function fetchSliderCaptcha(): Promise<SliderCaptchaData> {
  return apiGet<SliderCaptchaData>('/auth/captcha');
}

async function verifySliderCaptcha(token: string, x: number): Promise<{ valid: boolean }> {
  return apiPost<{ valid: boolean }>('/auth/captcha/verify', { token, x });
}

async function fetchTextClickCaptcha(): Promise<TextClickCaptchaData> {
  return apiGet<TextClickCaptchaData>('/auth/captcha/text-click');
}

async function verifyTextClickCaptcha(token: string, clicks: Array<{ x: number; y: number }>): Promise<{ valid: boolean }> {
  captchaClicks.value = clicks;
  return apiPost<{ valid: boolean }>('/auth/captcha/text-click/verify', { token, clicks });
}

async function fetchAvoidCaptcha(): Promise<AvoidCaptchaData> {
  return apiGet<AvoidCaptchaData>('/auth/captcha/avoid');
}

async function verifyAvoidCaptcha(token: string, path: Array<{ x: number; y: number }>): Promise<{ valid: boolean }> {
  captchaPath.value = path;
  return apiPost<{ valid: boolean }>('/auth/captcha/avoid/verify', { token, path });
}

async function fetchWordGroupCaptcha(): Promise<WordGroupCaptchaData> {
  return apiGet<WordGroupCaptchaData>('/auth/captcha/word-group');
}

async function verifyWordGroupCaptcha(token: string, clicks: Array<{ x: number; y: number }>): Promise<{ valid: boolean }> {
  captchaClicks.value = clicks;
  return apiPost<{ valid: boolean }>('/auth/captcha/word-group/verify', { token, clicks });
}

async function fetchIconClickCaptcha(): Promise<IconClickCaptchaData> {
  return apiGet<IconClickCaptchaData>('/auth/captcha/icon-click');
}

async function verifyIconClickCaptcha(token: string, clicks: Array<{ x: number; y: number }>): Promise<{ valid: boolean }> {
  captchaClicks.value = clicks;
  return apiPost<{ valid: boolean }>('/auth/captcha/icon-click/verify', { token, clicks });
}

function onCaptchaVerified(token: string) {
  captchaVerified.value = true;
}

async function onSubmit() {
  if (captchaEnabled.value && !captchaToken.value) {
    error.value = 'captcha_required';
    return;
  }
  doLogin();
}

async function doLogin() {
  loading.value = true;
  error.value = '';
  try {
    const loginData: any = {
      account: form.account,
      password: form.password,
      captchaToken: captchaToken.value,
    };
    
    if (captchaType.value === 'slider') {
      loginData.captchaX = 0;
    } else if (['textClick', 'wordGroup', 'iconClick'].includes(captchaType.value)) {
      loginData.captchaClicks = captchaClicks.value;
    } else if (captchaType.value === 'avoid') {
      loginData.captchaPath = captchaPath.value;
    }
    
    const resp = await apiPost<LoginResp>('/auth/login', loginData);
    setAccessToken(resp.accessToken);
    router.push('/');
  } catch (e: any) {
    error.value = e?.message ?? 'login_failed';
    if (error.value === 'captcha_required' || error.value === 'captcha_invalid') {
      captchaToken.value = '';
      captchaVerified.value = false;
      captchaRef.value?.reset();
    }
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  background: var(--bg-page, #f5f7fa);
  position: relative;
  overflow: hidden;
}

.bg-decoration {
  position: absolute;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
}

.circle {
  position: absolute;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--admin-primary-color, #0052d9) 0%, rgba(0, 82, 217, 0.1) 100%);
  opacity: 0.1;
}

.circle-1 { width: 600px; height: 600px; top: -200px; right: -100px; }
.circle-2 { width: 400px; height: 400px; bottom: -100px; left: -100px; }
.circle-3 { width: 200px; height: 200px; top: 50%; left: 30%; }

.login-container {
  min-height: 100vh;
  display: flex;
  position: relative;
  z-index: 1;
}

.login-branding {
  flex: 1;
  background: linear-gradient(135deg, var(--admin-primary-color, #0052d9) 0%, #003eb3 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px;
  position: relative;
  overflow: hidden;
}

.login-branding::before {
  content: '';
  position: absolute;
  inset: 0;
  background: url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E");
  opacity: 0.5;
}

.branding-content { max-width: 400px; position: relative; z-index: 1; }

.logo {
  width: 64px; height: 64px;
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  display: flex; align-items: center; justify-content: center;
  margin-bottom: 24px;
}

.logo-icon { width: 32px; height: 32px; color: #fff; }

.brand-title { font-size: 42px; font-weight: 700; color: #fff; margin: 0 0 12px 0; letter-spacing: -1px; }
.brand-desc { font-size: 18px; color: rgba(255, 255, 255, 0.8); margin: 0 0 48px 0; }

.features { display: flex; flex-direction: column; gap: 24px; }
.feature-item { display: flex; align-items: flex-start; gap: 16px; }

.feature-icon {
  width: 44px; height: 44px;
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}

.feature-icon svg { width: 22px; height: 22px; color: #fff; }
.feature-text h4 { font-size: 16px; font-weight: 600; color: #fff; margin: 0 0 4px 0; }
.feature-text p { font-size: 14px; color: rgba(255, 255, 255, 0.7); margin: 0; }

.login-form-area {
  width: 520px;
  background: var(--bg-container, #fff);
  display: flex; align-items: center; justify-content: center;
  padding: 60px;
  position: relative;
}

.form-wrapper { width: 100%; max-width: 380px; }
.form-header { margin-bottom: 40px; }
.form-header h2 { font-size: 28px; font-weight: 700; color: var(--text-primary, #1f2937); margin: 0 0 8px 0; }
.form-header p { font-size: 15px; color: var(--text-secondary, #6b7280); margin: 0; }

.form-item { margin-bottom: 20px; }
.login-form :deep(.t-input) { border-radius: 8px; }
.login-form :deep(.t-input__wrap) { background: var(--bg-page, #f5f7fa); border-color: transparent; height: 48px; }
.login-form :deep(.t-input__wrap:hover),
.login-form :deep(.t-input__wrap.t-is-focused) { border-color: var(--admin-primary-color, #0052d9); background: var(--bg-container, #fff); }

.form-options { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.forgot-link { font-size: 14px; color: var(--admin-primary-color, #0052d9); text-decoration: none; }
.forgot-link:hover { text-decoration: underline; }

.submit-btn {
  height: 48px; font-size: 16px; font-weight: 600; border-radius: 8px;
  background: var(--admin-primary-color, #0052d9); transition: all 0.3s;
}
.submit-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(var(--admin-primary-rgb, 0, 82, 217), 0.4); }

.form-footer { margin-top: 32px; text-align: center; }
.form-footer .hint { font-size: 13px; color: var(--text-secondary, #6b7280); margin: 0; padding: 12px; background: var(--bg-page, #f5f7fa); border-radius: 8px; }

.theme-toggle {
  position: absolute; top: 24px; right: 24px;
  width: 40px; height: 40px; border: none;
  background: var(--bg-page, #f5f7fa); border-radius: 10px;
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  color: var(--text-secondary, #6b7280); transition: all 0.2s;
}
.theme-toggle:hover { background: var(--admin-primary-color, #0052d9); color: #fff; }
.theme-toggle svg { width: 20px; height: 20px; }

@media (max-width: 1024px) {
  .login-branding { display: none; }
  .login-form-area { width: 100%; }
}

@media (max-width: 480px) {
  .login-form-area { padding: 40px 24px; }
  .form-header h2 { font-size: 24px; }
}
</style>
