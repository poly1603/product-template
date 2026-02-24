<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card title="门户配置" :loading="loading">
      <template #actions>
        <t-button theme="primary" :loading="saving" @click="save">保存配置</t-button>
      </template>

      <t-tabs v-model="activeTab">
        <t-tab-panel value="hero" label="首页横幅">
          <div class="form-section">
            <t-form :data="config" label-width="120px">
              <t-form-item label="标题">
                <t-input v-model="config.heroTitle" placeholder="首页大标题" />
              </t-form-item>
              <t-form-item label="副标题">
                <t-textarea v-model="config.heroSubtitle" placeholder="副标题描述" :autosize="false" :rows="2" />
              </t-form-item>
              <t-form-item label="按钮文字">
                <t-input v-model="config.heroButtonText" placeholder="如：立即体验" />
              </t-form-item>
              <t-form-item label="按钮链接">
                <t-input v-model="config.heroButtonLink" placeholder="如：/download" />
              </t-form-item>
            </t-form>
          </div>
        </t-tab-panel>

        <t-tab-panel value="features" label="特性卡片">
          <div class="form-section">
            <div class="features-header">
              <span>配置首页展示的特性卡片</span>
              <t-button size="small" @click="addFeature">
                <template #icon><PlusIcon class="icon" /></template>
                添加
              </t-button>
            </div>
            <div v-for="(f, i) in features" :key="i" class="feature-item">
              <t-input v-model="f.icon" placeholder="图标名(如 Zap)" style="width: 100px" />
              <t-input v-model="f.title" placeholder="标题" style="width: 150px" />
              <t-input v-model="f.desc" placeholder="描述" style="flex: 1" />
              <t-button theme="danger" variant="text" size="small" @click="removeFeature(i)">
                <TrashIcon class="icon" />
              </t-button>
            </div>
            <t-alert v-if="features.length === 0" theme="info" message="暂无特性卡片，点击添加按钮新增" />
          </div>
        </t-tab-panel>

        <t-tab-panel value="about" label="关于我们">
          <div class="form-section">
            <t-form :data="config" label-width="120px">
              <t-form-item label="标题">
                <t-input v-model="config.aboutTitle" placeholder="关于页面标题" />
              </t-form-item>
              <t-form-item label="内容">
                <t-textarea v-model="config.aboutContent" placeholder="关于页面内容" :autosize="false" :rows="4" />
              </t-form-item>
            </t-form>
          </div>
        </t-tab-panel>

        <t-tab-panel value="footer" label="页脚">
          <div class="form-section">
            <t-form :data="config" label-width="120px">
              <t-form-item label="版权文字">
                <t-input v-model="config.footerText" placeholder="如：© 2024 Company Name" />
              </t-form-item>
            </t-form>

            <div class="features-header" style="margin-top: 16px">
              <span>页脚链接</span>
              <t-button size="small" @click="addFooterLink">
                <template #icon><PlusIcon class="icon" /></template>
                添加
              </t-button>
            </div>
            <div v-for="(link, i) in footerLinks" :key="i" class="feature-item">
              <t-input v-model="link.text" placeholder="链接文字" style="width: 150px" />
              <t-input v-model="link.url" placeholder="链接地址" style="flex: 1" />
              <t-button theme="danger" variant="text" size="small" @click="removeFooterLink(i)">
                <TrashIcon class="icon" />
              </t-button>
            </div>
          </div>
        </t-tab-panel>
      </t-tabs>
    </t-card>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import { Plus, Trash2 } from 'lucide-vue-next';
import { apiGet, apiPut } from '@product/admin-common';

const PlusIcon = Plus;
const TrashIcon = Trash2;

interface Feature {
  icon: string;
  title: string;
  desc: string;
}

interface FooterLink {
  text: string;
  url: string;
}

interface PortalConfig {
  heroTitle: string;
  heroSubtitle: string;
  heroButtonText: string;
  heroButtonLink: string;
  features: Feature[];
  aboutTitle: string;
  aboutContent: string;
  footerText: string;
  footerLinks: FooterLink[];
}

const loading = ref(false);
const saving = ref(false);
const activeTab = ref('hero');

const config = reactive({
  heroTitle: '',
  heroSubtitle: '',
  heroButtonText: '',
  heroButtonLink: '',
  aboutTitle: '',
  aboutContent: '',
  footerText: ''
});

const features = ref<Feature[]>([]);
const footerLinks = ref<FooterLink[]>([]);

async function loadConfig() {
  loading.value = true;
  try {
    const res = await apiGet<PortalConfig>('/admin/cms/portal');
    config.heroTitle = res.heroTitle || '';
    config.heroSubtitle = res.heroSubtitle || '';
    config.heroButtonText = res.heroButtonText || '';
    config.heroButtonLink = res.heroButtonLink || '';
    config.aboutTitle = res.aboutTitle || '';
    config.aboutContent = res.aboutContent || '';
    config.footerText = res.footerText || '';
    features.value = Array.isArray(res.features) ? res.features : [];
    footerLinks.value = Array.isArray(res.footerLinks) ? res.footerLinks : [];
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  try {
    await apiPut('/admin/cms/portal', {
      ...config,
      features: features.value,
      footerLinks: footerLinks.value
    });
    MessagePlugin.success('保存成功');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

function addFeature() {
  features.value.push({ icon: '', title: '', desc: '' });
}

function removeFeature(index: number) {
  features.value.splice(index, 1);
}

function addFooterLink() {
  footerLinks.value.push({ text: '', url: '' });
}

function removeFooterLink(index: number) {
  footerLinks.value.splice(index, 1);
}

onMounted(loadConfig);
</script>

<style scoped>
.form-section {
  padding: 16px 0;
}

.features-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
  font-weight: 500;
  color: #18181b;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  padding: 12px;
  background: #f9fafb;
  border-radius: 8px;
}

.icon {
  width: 16px;
  height: 16px;
}

:deep(.t-card) {
  border-radius: 12px;
  border: 1px solid #e4e4e7;
  box-shadow: none;
}

:deep(.t-card__title) {
  font-weight: 600;
}

:deep(.t-tabs__nav-item) {
  font-weight: 500;
}

:deep(.t-tabs__nav-item.t-is-active) {
  color: #18181b;
}

:deep(.t-form__label) {
  font-weight: 500;
  color: #52525b;
}

:deep(.t-input),
:deep(.t-textarea__inner) {
  border-radius: 8px;
}
</style>
