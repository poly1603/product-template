<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card title="App 配置" :loading="loading">
      <template #actions>
        <t-button theme="primary" :loading="saving" @click="save">保存配置</t-button>
      </template>

      <t-form :data="config" label-width="140px" style="max-width: 600px">
        <t-divider>基本信息</t-divider>
        <t-form-item label="应用名称">
          <t-input v-model="config.appName" placeholder="App 名称" />
        </t-form-item>
        <t-form-item label="应用描述">
          <t-textarea v-model="config.appDescription" placeholder="App 描述" :autosize="false" :rows="2" />
        </t-form-item>

        <t-divider>版本控制</t-divider>
        <t-form-item label="当前版本">
          <t-input v-model="config.currentVersion" placeholder="如：1.2.0" />
        </t-form-item>
        <t-form-item label="最低支持版本">
          <t-input v-model="config.minVersion" placeholder="如：1.0.0" />
        </t-form-item>
        <t-form-item label="更新提示">
          <t-textarea v-model="config.updateMessage" placeholder="新版本更新提示信息" :autosize="false" :rows="2" />
        </t-form-item>

        <t-divider>下载链接</t-divider>
        <t-form-item label="iOS 下载链接">
          <t-input v-model="config.downloadUrlIos" placeholder="App Store 链接" />
        </t-form-item>
        <t-form-item label="Android 下载链接">
          <t-input v-model="config.downloadUrlAndroid" placeholder="Google Play 或 APK 链接" />
        </t-form-item>

        <t-divider>维护模式</t-divider>
        <t-form-item label="开启维护模式">
          <t-switch v-model="config.maintenanceMode" />
        </t-form-item>
        <t-form-item label="维护公告">
          <t-textarea
            v-model="config.maintenanceMessage"
            placeholder="维护期间显示的公告内容"
            :autosize="false"
            :rows="2"
            :disabled="!config.maintenanceMode"
          />
        </t-form-item>
      </t-form>
    </t-card>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { apiGet, apiPut } from '@product/admin-common';

interface AppConfig {
  appName: string;
  appDescription: string;
  currentVersion: string;
  minVersion: string;
  downloadUrlIos: string;
  downloadUrlAndroid: string;
  updateMessage: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
}

const loading = ref(false);
const saving = ref(false);

const config = reactive({
  appName: '',
  appDescription: '',
  currentVersion: '',
  minVersion: '',
  downloadUrlIos: '',
  downloadUrlAndroid: '',
  updateMessage: '',
  maintenanceMode: false,
  maintenanceMessage: ''
});

async function loadConfig() {
  loading.value = true;
  try {
    const res = await apiGet<AppConfig>('/admin/app/config');
    config.appName = res.appName || '';
    config.appDescription = res.appDescription || '';
    config.currentVersion = res.currentVersion || '';
    config.minVersion = res.minVersion || '';
    config.downloadUrlIos = res.downloadUrlIos || '';
    config.downloadUrlAndroid = res.downloadUrlAndroid || '';
    config.updateMessage = res.updateMessage || '';
    config.maintenanceMode = res.maintenanceMode || false;
    config.maintenanceMessage = res.maintenanceMessage || '';
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  try {
    await apiPut('/admin/app/config', config);
    MessagePlugin.success('保存成功');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

onMounted(loadConfig);
</script>

<style scoped>
:deep(.t-card) {
  border-radius: 12px;
  border: 1px solid #e4e4e7;
  box-shadow: none;
}

:deep(.t-card__title) {
  font-weight: 600;
}

:deep(.t-divider__inner-text) {
  font-size: 13px;
  font-weight: 500;
  color: #71717a;
}

:deep(.t-form__label) {
  font-weight: 500;
  color: #52525b;
}

:deep(.t-input),
:deep(.t-textarea__inner) {
  border-radius: 8px;
}

:deep(.t-switch.t-is-checked) {
  background-color: #16a34a;
}
</style>
