<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card title="登录安全设置" :loading="loading">
      <t-form :data="form" label-width="140px" @submit="saveConfig">
        <t-form-item label="启用验证码" name="captchaEnabled">
          <t-switch v-model="form.captchaEnabled" />
          <template #help>登录时是否需要验证码验证</template>
        </t-form-item>

        <t-form-item label="验证码类型" name="captchaType">
          <t-select v-model="form.captchaType" :disabled="!form.captchaEnabled">
            <t-option value="slider" label="滑块拼图" />
            <t-option value="textClick" label="文字点选" />
            <t-option value="avoid" label="躲避障碍" />
            <t-option value="wordGroup" label="语序选词" />
            <t-option value="iconClick" label="图标点选" />
          </t-select>
          <template #help>
            <div class="captcha-type-help">
              <p v-if="form.captchaType === 'slider'">拖动滑块完成拼图验证</p>
              <p v-else-if="form.captchaType === 'textClick'">按顺序点击指定的中文汉字</p>
              <p v-else-if="form.captchaType === 'avoid'">拖动滑块躲避障碍物到达目标</p>
              <p v-else-if="form.captchaType === 'wordGroup'">按正确顺序点击文字组成成语</p>
              <p v-else-if="form.captchaType === 'iconClick'">按顺序点击指定的图标</p>
            </div>
          </template>
        </t-form-item>

        <t-divider />

        <t-form-item label="Token 有效期" name="tokenExpiry">
          <t-input-number v-model="form.tokenExpiry" :min="60" :max="86400" suffix="秒" />
          <template #help>登录 Token 的有效时长，默认 3600 秒（1小时）</template>
        </t-form-item>

        <t-form-item label="刷新Token有效期" name="refreshExpiry">
          <t-input-number v-model="form.refreshExpiry" :min="3600" :max="2592000" suffix="秒" />
          <template #help>刷新 Token 的有效时长，默认 604800 秒（7天）</template>
        </t-form-item>

        <t-divider />

        <t-form-item label="最大失败次数" name="maxFailures">
          <t-input-number v-model="form.maxFailures" :min="1" :max="20" suffix="次" />
          <template #help>连续登录失败达到此次数后锁定账号</template>
        </t-form-item>

        <t-form-item label="锁定时长" name="lockDuration">
          <t-input-number v-model="form.lockDuration" :min="60" :max="86400" suffix="秒" />
          <template #help>账号锁定后的等待时长，默认 1800 秒（30分钟）</template>
        </t-form-item>

        <t-form-item label="登录模式" name="mode">
          <t-select v-model="form.mode">
            <t-option value="single" label="单设备登录" />
            <t-option value="multi" label="多设备登录" />
            <t-option value="limited" label="限制设备数" />
          </t-select>
          <template #help>
            <span v-if="form.mode === 'single'">同一账号只能在一个设备登录</span>
            <span v-else-if="form.mode === 'multi'">同一账号可以在多个设备登录</span>
            <span v-else>同一账号最多在 {{ form.maxSessions }} 个设备登录</span>
          </template>
        </t-form-item>

        <t-form-item v-if="form.mode === 'limited'" label="最大会话数" name="maxSessions">
          <t-input-number v-model="form.maxSessions" :min="1" :max="20" suffix="个" />
        </t-form-item>

        <t-form-item>
          <t-button theme="primary" type="submit" :loading="saving">保存配置</t-button>
        </t-form-item>
      </t-form>
    </t-card>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPut } from '@product/admin-common';

interface LoginConfig {
  mode: string;
  maxSessions: number;
  tokenExpiry: number;
  refreshExpiry: number;
  captchaEnabled: boolean;
  captchaType: string;
  maxFailures: number;
  lockDuration: number;
}

const loading = ref(false);
const saving = ref(false);

const form = reactive<LoginConfig>({
  mode: 'multi',
  maxSessions: 5,
  tokenExpiry: 3600,
  refreshExpiry: 604800,
  captchaEnabled: true,
  captchaType: 'slider',
  maxFailures: 5,
  lockDuration: 1800,
});

async function loadConfig() {
  loading.value = true;
  try {
    const config = await apiGet<LoginConfig>('/admin/config/login');
    Object.assign(form, config);
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载配置失败');
  } finally {
    loading.value = false;
  }
}

async function saveConfig() {
  saving.value = true;
  try {
    await apiPut('/admin/config/login', { ...form });
    MessagePlugin.success('配置保存成功');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

onMounted(loadConfig);
</script>

<style scoped>
.captcha-type-help p {
  margin: 0;
  color: var(--td-text-color-secondary);
  font-size: 12px;
}

:deep(.t-card) { border-radius: 12px; border: 1px solid #e4e4e7; box-shadow: none; }
:deep(.t-card__title) { font-weight: 600; }
:deep(.t-form__item) { margin-bottom: 24px; }
:deep(.t-divider) { margin: 24px 0; }
</style>
