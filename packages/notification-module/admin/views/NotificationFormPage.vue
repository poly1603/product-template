<template>
  <t-space direction="vertical" size="large" style="width: 100%">
    <t-card>
      <div class="form-header">
        <t-button variant="text" @click="$router.push('/notifications')">
          <template #icon><ArrowLeftIcon class="icon" /></template>
          返回
        </t-button>
        <h3 class="form-title">{{ isEdit ? '编辑通知' : '创建通知' }}</h3>
        <div class="spacer"></div>
        <t-space>
          <t-button :loading="saving" @click="saveDraft">保存草稿</t-button>
          <t-button theme="primary" :loading="publishing" @click="saveAndPublish">
            <template #icon><SendIcon class="icon" /></template>
            {{ isEdit && detail?.isPublished ? '更新' : '发布' }}
          </t-button>
        </t-space>
      </div>
    </t-card>

    <div class="form-grid">
      <!-- Left: Main Content -->
      <t-card class="form-main">
        <t-form :data="form" label-width="0" class="content-form">
          <t-form-item name="title">
            <t-input
              v-model="form.title"
              placeholder="通知标题"
              size="large"
              :maxlength="200"
            />
          </t-form-item>
          <t-form-item name="content">
            <t-textarea
              v-model="form.content"
              placeholder="通知内容..."
              :autosize="{ minRows: 10, maxRows: 30 }"
            />
          </t-form-item>
        </t-form>
      </t-card>

      <!-- Right: Settings -->
      <div class="form-sidebar">
        <t-card>
          <template #header>通知设置</template>
          <t-form :data="form" label-width="80px">
            <t-form-item label="类型" name="type">
              <t-select v-model="form.type">
                <t-option value="SYSTEM" label="系统通知" />
                <t-option value="PERSONAL" label="个人通知" />
                <t-option value="ANNOUNCEMENT" label="公告" />
              </t-select>
            </t-form-item>
            <t-form-item label="优先级" name="priority">
              <t-select v-model="form.priority">
                <t-option value="LOW" label="低" />
                <t-option value="NORMAL" label="普通" />
                <t-option value="HIGH" label="高" />
                <t-option value="URGENT" label="紧急" />
              </t-select>
            </t-form-item>
            <t-form-item label="目标范围" name="scope">
              <t-select v-model="form.scope">
                <t-option value="ALL" label="全体用户" />
                <t-option value="ROLE" label="按角色" />
                <t-option value="USER" label="指定用户" />
              </t-select>
            </t-form-item>

            <!-- Scope Target: ROLE -->
            <t-form-item v-if="form.scope === 'ROLE'" label="目标角色" name="scopeTarget">
              <t-select
                v-model="form.scopeTarget"
                multiple
                placeholder="选择角色"
              >
                <t-option value="ADMIN" label="管理员" />
                <t-option value="USER" label="普通用户" />
              </t-select>
            </t-form-item>

            <!-- Scope Target: USER -->
            <t-form-item v-if="form.scope === 'USER'" label="目标用户" name="scopeTarget">
              <t-select
                v-model="form.scopeTarget"
                multiple
                filterable
                placeholder="搜索并选择用户"
                :loading="usersLoading"
                @search="searchUsers"
              >
                <t-option
                  v-for="user in userOptions"
                  :key="user.id"
                  :value="user.id"
                  :label="user.name || user.email"
                />
              </t-select>
            </t-form-item>

            <t-form-item label="过期时间" name="expiresAt">
              <t-date-picker
                v-model="form.expiresAt"
                enable-time-picker
                placeholder="可选，不填则永不过期"
                style="width: 100%"
                clearable
              />
            </t-form-item>
          </t-form>
        </t-card>

        <t-card>
          <template #header>扩展配置</template>
          <t-form :data="metadata" label-width="80px">
            <t-form-item label="跳转链接">
              <t-input v-model="metadata.link" placeholder="可选跳转 URL" />
            </t-form-item>
            <t-form-item label="图标">
              <t-input v-model="metadata.icon" placeholder="可选图标名称" />
            </t-form-item>
          </t-form>
        </t-card>
      </div>
    </div>
  </t-space>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { MessagePlugin } from 'tdesign-vue-next';
import { ArrowLeft, Send } from 'lucide-vue-next';
import { apiGet, apiPost, apiPut } from '@product/admin-common';

const ArrowLeftIcon = ArrowLeft;
const SendIcon = Send;

const router = useRouter();
const route = useRoute();
const isEdit = computed(() => route.params.id && route.params.id !== 'create');

const saving = ref(false);
const publishing = ref(false);
const usersLoading = ref(false);
const userOptions = ref<{ id: string; name: string; email: string }[]>([]);
const detail = ref<any>(null);

const form = reactive({
  title: '',
  content: '',
  type: 'SYSTEM' as string,
  priority: 'NORMAL' as string,
  scope: 'ALL' as string,
  scopeTarget: [] as string[],
  expiresAt: '' as string,
});

const metadata = reactive({
  link: '',
  icon: '',
});

async function loadDetail() {
  if (!isEdit.value) return;
  try {
    const res = await apiGet<any>(`/admin/notifications/${route.params.id}`);
    detail.value = res;
    form.title = res.title;
    form.content = res.content;
    form.type = res.type;
    form.priority = res.priority;
    form.scope = res.scope;
    form.scopeTarget = res.scopeTarget || [];
    form.expiresAt = res.expiresAt || '';
    if (res.metadata) {
      metadata.link = res.metadata.link || '';
      metadata.icon = res.metadata.icon || '';
    }
  } catch (e: any) {
    MessagePlugin.error(e?.message || '加载失败');
    router.push('/notifications');
  }
}

function buildPayload(publish = false) {
  if (!form.title.trim()) {
    MessagePlugin.warning('请填写通知标题');
    return null;
  }
  if (!form.content.trim()) {
    MessagePlugin.warning('请填写通知内容');
    return null;
  }
  if (form.scope !== 'ALL' && form.scopeTarget.length === 0) {
    MessagePlugin.warning('请选择通知目标');
    return null;
  }

  const meta: Record<string, any> = {};
  if (metadata.link) meta.link = metadata.link;
  if (metadata.icon) meta.icon = metadata.icon;

  return {
    title: form.title,
    content: form.content,
    type: form.type,
    priority: form.priority,
    scope: form.scope,
    scopeTarget: form.scope === 'ALL' ? undefined : form.scopeTarget,
    expiresAt: form.expiresAt || undefined,
    metadata: Object.keys(meta).length > 0 ? meta : undefined,
    publish,
  };
}

async function saveDraft() {
  const payload = buildPayload(false);
  if (!payload) return;

  saving.value = true;
  try {
    if (isEdit.value) {
      await apiPut(`/admin/notifications/${route.params.id}`, payload);
      MessagePlugin.success('已保存');
    } else {
      const res = await apiPost<any>('/admin/notifications', payload);
      MessagePlugin.success('已创建草稿');
      router.replace(`/notifications/${res.id}`);
    }
  } catch (e: any) {
    MessagePlugin.error(e?.message || '保存失败');
  } finally {
    saving.value = false;
  }
}

async function saveAndPublish() {
  const payload = buildPayload(true);
  if (!payload) return;

  publishing.value = true;
  try {
    if (isEdit.value) {
      // 先保存再发布
      if (!detail.value?.isPublished) {
        await apiPut(`/admin/notifications/${route.params.id}`, payload);
        await apiPost(`/admin/notifications/${route.params.id}/publish`);
      } else {
        // 已发布状态，先撤回再更新再发布
        await apiPost(`/admin/notifications/${route.params.id}/unpublish`);
        await apiPut(`/admin/notifications/${route.params.id}`, payload);
        await apiPost(`/admin/notifications/${route.params.id}/publish`);
      }
      MessagePlugin.success('发布成功');
    } else {
      await apiPost('/admin/notifications', payload);
      MessagePlugin.success('发布成功');
    }
    router.push('/notifications');
  } catch (e: any) {
    MessagePlugin.error(e?.message || '发布失败');
  } finally {
    publishing.value = false;
  }
}

let searchTimer: ReturnType<typeof setTimeout> | null = null;
async function searchUsers(keyword: string) {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(async () => {
    if (!keyword) return;
    usersLoading.value = true;
    try {
      const res = await apiGet<any>(`/admin/users?search=${encodeURIComponent(keyword)}&pageSize=20`);
      userOptions.value = (res.items || res).map((u: any) => ({
        id: u.id,
        name: u.name || u.username || u.email,
        email: u.email,
      }));
    } catch {
      // silent
    } finally {
      usersLoading.value = false;
    }
  }, 300);
}

onMounted(() => {
  loadDetail();
});
</script>

<style scoped>
.form-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.form-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0;
}

.spacer {
  flex: 1;
}

.icon {
  width: 16px;
  height: 16px;
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 360px;
  gap: 16px;
  align-items: start;
}

.form-sidebar {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.content-form :deep(.t-input) {
  font-size: 16px;
}

.content-form :deep(.t-textarea__inner) {
  font-size: 14px;
  line-height: 1.7;
}

:deep(.t-card) {
  border-radius: 12px;
  border: 1px solid #e4e4e7;
  box-shadow: none;
}

:deep(.t-card__header) {
  font-weight: 600;
  font-size: 14px;
  padding-bottom: 8px;
}

:deep(.t-button--variant-text) {
  font-weight: 500;
}
</style>
