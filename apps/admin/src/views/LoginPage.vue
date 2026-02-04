<template>
  <div class="login-page">
    <div class="login-left">
      <div class="left-content">
        <h1>管理后台</h1>
        <p>全栈应用模板的管理控制台</p>
      </div>
    </div>
    <div class="login-right">
      <div class="login-form-wrapper">
        <div class="form-header">
          <h2>登录</h2>
          <p class="hint">测试账号：admin@local / admin123</p>
        </div>

        <t-form :data="form" layout="vertical" @submit="onSubmit">
          <t-form-item label="邮箱" name="email">
            <t-input v-model="form.email" size="large" placeholder="输入邮箱" />
          </t-form-item>
          <t-form-item label="密码" name="password">
            <t-input v-model="form.password" type="password" size="large" placeholder="输入密码" />
          </t-form-item>

          <t-alert v-if="error" theme="error" :message="errorMessage" style="margin-bottom: 16px" />
          
          <t-button theme="primary" type="submit" :loading="loading" block size="large">
            登录
          </t-button>
        </t-form>
      </div>
    </div>
    
    <!-- 滑块验证码 -->
    <SliderCaptcha 
      :visible="showCaptcha" 
      @success="onCaptchaSuccess" 
      @close="showCaptcha = false" 
    />
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { apiPost } from '../api/http';
import { setAccessToken } from '../api/auth';
import SliderCaptcha from '../components/SliderCaptcha.vue';

const router = useRouter();

const form = reactive({
  email: 'admin@local',
  password: 'admin123'
});

const loading = ref(false);
const error = ref('');
const showCaptcha = ref(false);
const captchaToken = ref('');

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

async function onSubmit() {
  // 如果需要验证码但还没有验证，显示验证码
  if (!captchaToken.value) {
    showCaptcha.value = true;
    return;
  }
  
  doLogin();
}

async function onCaptchaSuccess(token: string) {
  captchaToken.value = token;
  showCaptcha.value = false;
  doLogin();
}

async function doLogin() {
  loading.value = true;
  error.value = '';
  try {
    const resp = await apiPost<LoginResp>('/auth/login', {
      ...form,
      captchaToken: captchaToken.value,
      captchaX: 0 // 验证已在组件中完成
    });
    setAccessToken(resp.accessToken);
    router.push('/');
  } catch (e: any) {
    error.value = e?.message ?? 'login_failed';
    // 如果是验证码错误，重置 token
    if (error.value === 'captcha_required' || error.value === 'captcha_invalid') {
      captchaToken.value = '';
      showCaptcha.value = true;
    }
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
}

.login-left {
  flex: 1;
  background: #18181b;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.left-content {
  max-width: 400px;
}

.left-content h1 {
  font-size: 36px;
  font-weight: 600;
  color: #fff;
  margin: 0 0 12px 0;
}

.left-content p {
  font-size: 16px;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

.login-right {
  width: 480px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  background: #fff;
}

.login-form-wrapper {
  width: 100%;
  max-width: 360px;
}

.form-header {
  margin-bottom: 32px;
}

.form-header h2 {
  font-size: 24px;
  font-weight: 600;
  color: #18181b;
  margin: 0 0 8px 0;
}

.form-header .hint {
  font-size: 14px;
  color: #71717a;
  margin: 0;
}

@media (max-width: 900px) {
  .login-left {
    display: none;
  }
  
  .login-right {
    width: 100%;
  }
}
</style>
