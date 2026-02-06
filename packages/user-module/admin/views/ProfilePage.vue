<template>
  <div class="profile-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1>个人中心</h1>
      <p>管理您的账号信息和安全设置</p>
    </div>

    <div class="profile-grid">
      <!-- 左侧：个人信息 -->
      <div class="profile-main">
        <!-- 基本信息卡片 -->
        <div class="card">
          <div class="card-header">
            <UserIcon class="card-icon" />
            <h3>基本信息</h3>
            <button class="btn-text" @click="editMode = !editMode">
              {{ editMode ? '取消' : '编辑' }}
            </button>
          </div>

          <div class="profile-avatar-section">
            <div class="avatar-wrapper">
              <img v-if="profile?.avatar" :src="profile.avatar" alt="头像" class="avatar-img" />
              <div v-else class="avatar-placeholder">
                {{ getInitials(profile?.name || profile?.email) }}
              </div>
              <button class="avatar-edit" @click="triggerAvatarUpload">
                <CameraIcon />
              </button>
              <input 
                ref="avatarInput" 
                type="file" 
                accept="image/*" 
                style="display: none" 
                @change="handleAvatarChange"
              />
            </div>
            <div class="avatar-info">
              <div class="user-name">{{ profile?.name || '未设置昵称' }}</div>
              <div class="user-role">
                <span class="role-badge">{{ profile?.role === 'ADMIN' ? '管理员' : '普通用户' }}</span>
              </div>
            </div>
          </div>

          <form v-if="editMode" class="profile-form" @submit.prevent="saveProfile">
            <div class="form-group">
              <label>昵称</label>
              <t-input v-model="form.name" placeholder="请输入昵称" />
            </div>
            <div class="form-group">
              <label>手机号</label>
              <t-input v-model="form.phone" placeholder="请输入手机号" />
            </div>
            <div class="form-group">
              <label>性别</label>
              <t-radio-group v-model="form.gender">
                <t-radio value="MALE"></t-radio>
                <t-radio value="FEMALE"></t-radio>
                <t-radio value="UNKNOWN">保密</t-radio>
              </t-radio-group>
            </div>
            <div class="form-group">
              <label>生日</label>
              <t-date-picker v-model="form.birthday" placeholder="请选择生日" />
            </div>
            <div class="form-group">
              <label>个人简介</label>
              <t-textarea v-model="form.bio" placeholder="介绍一下自己" :maxlength="200" />
            </div>
            <div class="form-actions">
              <t-button theme="primary" type="submit" :loading="saving">保存修改</t-button>
              <t-button theme="default" @click="editMode = false">取消</t-button>
            </div>
          </form>

          <div v-else class="profile-info">
            <div class="info-item">
              <MailIcon class="info-icon" />
              <div class="info-content">
                <div class="info-label">邮箱</div>
                <div class="info-value">{{ profile?.email || '-' }}</div>
              </div>
            </div>
            <div class="info-item">
              <PhoneIcon class="info-icon" />
              <div class="info-content">
                <div class="info-label">手机号</div>
                <div class="info-value">{{ profile?.phone || '未绑定' }}</div>
              </div>
            </div>
            <div class="info-item">
              <CalendarIcon class="info-icon" />
              <div class="info-content">
                <div class="info-label">生日</div>
                <div class="info-value">{{ formatDate(profile?.birthday) || '未设置' }}</div>
              </div>
            </div>
            <div class="info-item">
              <BuildingIcon class="info-icon" />
              <div class="info-content">
                <div class="info-label">所属组织</div>
                <div class="info-value">{{ profile?.organization?.name || '未分配' }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 修改密码卡片 -->
        <div class="card">
          <div class="card-header">
            <LockIcon class="card-icon" />
            <h3>修改密码</h3>
          </div>
          <form class="password-form" @submit.prevent="changePassword">
            <div class="form-group">
              <label>当前密码</label>
              <t-input v-model="passwordForm.oldPassword" type="password" placeholder="请输入当前密码" />
            </div>
            <div class="form-group">
              <label>新密码</label>
              <t-input v-model="passwordForm.newPassword" type="password" placeholder="请输入新密码（至少6位）" />
            </div>
            <div class="form-group">
              <label>确认新密码</label>
              <t-input v-model="passwordForm.confirmPassword" type="password" placeholder="请再次输入新密码" />
            </div>
            <div class="form-actions">
              <t-button theme="primary" type="submit" :loading="changingPassword">修改密码</t-button>
            </div>
          </form>
        </div>
      </div>

      <!-- 右侧：安全信息 -->
      <div class="profile-sidebar">
        <!-- 账号安全 -->
        <div class="card">
          <div class="card-header">
            <ShieldIcon class="card-icon" />
            <h3>账号安全</h3>
          </div>
          <div class="security-items">
            <div class="security-item">
              <div class="security-info">
                <CheckCircleIcon v-if="security?.hasEmail" class="security-ok" />
                <AlertCircleIcon v-else class="security-warn" />
                <span>邮箱绑定</span>
              </div>
              <span :class="['security-status', security?.hasEmail ? 'bound' : 'unbound']">
                {{ security?.hasEmail ? '已绑定' : '未绑定' }}
              </span>
            </div>
            <div class="security-item">
              <div class="security-info">
                <CheckCircleIcon v-if="security?.hasPhone" class="security-ok" />
                <AlertCircleIcon v-else class="security-warn" />
                <span>手机绑定</span>
              </div>
              <span :class="['security-status', security?.hasPhone ? 'bound' : 'unbound']">
                {{ security?.hasPhone ? '已绑定' : '未绑定' }}
              </span>
            </div>
            <div class="security-item">
              <div class="security-info">
                <ClockIcon class="security-icon" />
                <span>上次登录</span>
              </div>
              <span class="security-value">{{ formatDateTime(security?.lastLoginAt) }}</span>
            </div>
            <div class="security-item">
              <div class="security-info">
                <ActivityIcon class="security-icon" />
                <span>登录次数</span>
              </div>
              <span class="security-value">{{ security?.loginCount || 0 }} </span>
            </div>
          </div>
        </div>

        <!-- 登录设备 -->
        <div class="card">
          <div class="card-header">
            <MonitorIcon class="card-icon" />
            <h3>登录设备</h3>
            <span class="badge">{{ sessions.length }}</span>
          </div>
          <div class="sessions-list">
            <div v-for="session in sessions" :key="session.id" class="session-item">
              <div class="session-device">
                <SmartphoneIcon v-if="session.device === 'Mobile'" />
                <TabletIcon v-else-if="session.device === 'Tablet'" />
                <MonitorIcon v-else />
              </div>
              <div class="session-info">
                <div class="session-name">{{ session.deviceName || '未知设备' }}</div>
                <div class="session-meta">{{ session.ip }} · {{ formatDateTime(session.lastActiveAt) }}</div>
              </div>
              <button class="btn-danger-text" @click="revokeSession(session.token)">下线</button>
            </div>
            <div v-if="sessions.length === 0" class="empty-state">
              暂无登录设备
            </div>
          </div>
        </div>

        <!-- 最近登录 -->
        <div class="card">
          <div class="card-header">
            <HistoryIcon class="card-icon" />
            <h3>登录历史</h3>
          </div>
          <div class="login-logs">
            <div v-for="log in loginLogs" :key="log.id" class="log-item">
              <div :class="['log-status', log.status === 'SUCCESS' ? 'success' : 'fail']">
                <CheckIcon v-if="log.status === 'SUCCESS'" />
                <XIcon v-else />
              </div>
              <div class="log-info">
                <div class="log-time">{{ formatDateTime(log.loginAt) }}</div>
                <div class="log-meta">{{ log.ip }} · {{ log.browser }} · {{ log.os }}</div>
              </div>
            </div>
            <div v-if="loginLogs.length === 0" class="empty-state">
              暂无登录记录
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue';
import { MessagePlugin } from 'tdesign-vue-next';
import {
  User, Camera, Mail, Phone, Calendar, Building2, Lock, Shield,
  CheckCircle, AlertCircle, Clock, Activity, Monitor, Smartphone,
  Tablet, History, Check, X
} from 'lucide-vue-next';
import { apiGet, apiPatch, apiPost, apiDelete, getErrorMessage } from '@product/admin-common';

const UserIcon = User;
const CameraIcon = Camera;
const MailIcon = Mail;
const PhoneIcon = Phone;
const CalendarIcon = Calendar;
const BuildingIcon = Building2;
const LockIcon = Lock;
const ShieldIcon = Shield;
const CheckCircleIcon = CheckCircle;
const AlertCircleIcon = AlertCircle;
const ClockIcon = Clock;
const ActivityIcon = Activity;
const MonitorIcon = Monitor;
const SmartphoneIcon = Smartphone;
const TabletIcon = Tablet;
const HistoryIcon = History;
const CheckIcon = Check;
const XIcon = X;

interface Profile {
  id: string;
  email: string;
  name?: string;
  avatar?: string;
  phone?: string;
  gender?: string;
  birthday?: string;
  bio?: string;
  role: string;
  organization?: { id: string; name: string };
}

interface SecurityInfo {
  hasEmail: boolean;
  hasPhone: boolean;
  lastLoginAt?: string;
  loginCount?: number;
  activeSessions: number;
}

interface Session {
  id: string;
  token: string;
  device?: string;
  deviceName?: string;
  ip?: string;
  lastActiveAt?: string;
}

interface LoginLog {
  id: string;
  status: string;
  loginAt: string;
  ip?: string;
  browser?: string;
  os?: string;
}

const avatarInput = ref<HTMLInputElement | null>(null);
const profile = ref<Profile | null>(null);
const security = ref<SecurityInfo | null>(null);
const sessions = ref<Session[]>([]);
const loginLogs = ref<LoginLog[]>([]);

const editMode = ref(false);
const saving = ref(false);
const changingPassword = ref(false);

const form = reactive({
  name: '',
  phone: '',
  gender: 'UNKNOWN',
  birthday: '',
  bio: ''
});

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
});

function getInitials(str?: string): string {
  if (!str) return 'U';
  return str.charAt(0).toUpperCase();
}

function formatDate(date?: string): string {
  if (!date) return '';
  return new Date(date).toLocaleDateString('zh-CN');
}

function formatDateTime(date?: string): string {
  if (!date) return '-';
  return new Date(date).toLocaleString('zh-CN');
}

async function loadProfile() {
  try {
    profile.value = await apiGet<Profile>('/auth/me');
    // 同步表单数据
    form.name = profile.value.name || '';
    form.phone = profile.value.phone || '';
    form.gender = profile.value.gender || 'UNKNOWN';
    form.birthday = profile.value.birthday || '';
    form.bio = profile.value.bio || '';
  } catch (e) {
    MessagePlugin.error(getErrorMessage(e));
  }
}

async function loadSecurity() {
  try {
    security.value = await apiGet<SecurityInfo>('/auth/security');
  } catch {}
}

async function loadSessions() {
  try {
    sessions.value = await apiGet<Session[]>('/auth/sessions');
  } catch {}
}

async function loadLoginLogs() {
  try {
    loginLogs.value = await apiGet<LoginLog[]>('/auth/login-logs');
  } catch {}
}

function triggerAvatarUpload() {
  avatarInput.value?.click();
}

async function handleAvatarChange(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;

  // TODO: 实现上传逻辑
  MessagePlugin.info('头像上传功能开发中');
}

async function saveProfile() {
  saving.value = true;
  try {
    await apiPatch('/auth/profile', form);
    MessagePlugin.success('保存成功');
    editMode.value = false;
    await loadProfile();
  } catch (e) {
    MessagePlugin.error(getErrorMessage(e));
  } finally {
    saving.value = false;
  }
}

async function changePassword() {
  if (!passwordForm.oldPassword || !passwordForm.newPassword) {
    MessagePlugin.warning('请填写完整');
    return;
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    MessagePlugin.warning('两次输入的密码不一致');
    return;
  }
  if (passwordForm.newPassword.length < 6) {
    MessagePlugin.warning('新密码长度至少为6位');
    return;
  }

  changingPassword.value = true;
  try {
    await apiPost('/auth/change-password', {
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword
    });
    MessagePlugin.success('密码修改成功');
    passwordForm.oldPassword = '';
    passwordForm.newPassword = '';
    passwordForm.confirmPassword = '';
  } catch (e) {
    MessagePlugin.error(getErrorMessage(e));
  } finally {
    changingPassword.value = false;
  }
}

async function revokeSession(token: string) {
  try {
    await apiDelete(`/auth/sessions/${encodeURIComponent(token)}`);
    MessagePlugin.success('已下线');
    await loadSessions();
  } catch (e) {
    MessagePlugin.error(getErrorMessage(e));
  }
}

onMounted(() => {
  loadProfile();
  loadSecurity();
  loadSessions();
  loadLoginLogs();
});
</script>

<style scoped>
.profile-page {
  max-width: 1200px;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 24px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0 0 4px 0;
}

.page-header p {
  color: var(--text-secondary);
  margin: 0;
  font-size: 14px;
}

.profile-grid {
  display: grid;
  grid-template-columns: 1fr 380px;
  gap: 24px;
}

.card {
  background: var(--bg-container);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 20px;
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 20px;
}

.card-header h3 {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}

.card-icon {
  width: 20px;
  height: 20px;
  color: var(--admin-primary-color);
}

.badge {
  background: var(--admin-primary-color);
  color: #fff;
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
}

.btn-text {
  background: none;
  border: none;
  color: var(--admin-primary-color);
  cursor: pointer;
  font-size: 14px;
}

.btn-text:hover {
  text-decoration: underline;
}

/* 头像区域 */
.profile-avatar-section {
  display: flex;
  align-items: center;
  gap: 20px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border-color);
  margin-bottom: 20px;
}

.avatar-wrapper {
  position: relative;
}

.avatar-img,
.avatar-placeholder {
  width: 80px;
  height: 80px;
  border-radius: 16px;
}

.avatar-img {
  object-fit: cover;
}

.avatar-placeholder {
  background: linear-gradient(135deg, var(--admin-primary-color) 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 28px;
  font-weight: 600;
}

.avatar-edit {
  position: absolute;
  bottom: -4px;
  right: -4px;
  width: 28px;
  height: 28px;
  background: var(--bg-container);
  border: 2px solid var(--border-color);
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
  transition: all 0.2s;
}

.avatar-edit:hover {
  color: var(--admin-primary-color);
  border-color: var(--admin-primary-color);
}

.avatar-edit svg {
  width: 14px;
  height: 14px;
}

.avatar-info {
  flex: 1;
}

.user-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 6px;
}

.role-badge {
  display: inline-block;
  padding: 4px 10px;
  background: rgba(var(--admin-primary-rgb), 0.1);
  color: var(--admin-primary-color);
  border-radius: 4px;
  font-size: 12px;
}

/* 信息列表 */
.profile-info {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.info-item {
  display: flex;
  align-items: center;
  gap: 12px;
}

.info-icon {
  width: 18px;
  height: 18px;
  color: var(--text-secondary);
}

.info-label {
  font-size: 12px;
  color: var(--text-secondary);
}

.info-value {
  font-size: 14px;
  color: var(--text-primary);
}

/* 表单 */
.profile-form,
.password-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-group label {
  font-size: 13px;
  color: var(--text-secondary);
}

.form-actions {
  display: flex;
  gap: 12px;
  margin-top: 8px;
}

/* 安全信息 */
.security-items {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.security-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  background: var(--bg-page);
  border-radius: 8px;
}

.security-info {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-primary);
  font-size: 14px;
}

.security-ok {
  width: 18px;
  height: 18px;
  color: #10b981;
}

.security-warn {
  width: 18px;
  height: 18px;
  color: #f59e0b;
}

.security-icon {
  width: 18px;
  height: 18px;
  color: var(--text-secondary);
}

.security-status {
  font-size: 12px;
  padding: 4px 8px;
  border-radius: 4px;
}

.security-status.bound {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.security-status.unbound {
  background: rgba(245, 158, 11, 0.1);
  color: #f59e0b;
}

.security-value {
  font-size: 13px;
  color: var(--text-secondary);
}

/* 会话列表 */
.sessions-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.session-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: var(--bg-page);
  border-radius: 8px;
}

.session-device {
  width: 36px;
  height: 36px;
  background: var(--bg-container);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-secondary);
}

.session-device svg {
  width: 18px;
  height: 18px;
}

.session-info {
  flex: 1;
}

.session-name {
  font-size: 14px;
  color: var(--text-primary);
}

.session-meta {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.btn-danger-text {
  background: none;
  border: none;
  color: #ef4444;
  cursor: pointer;
  font-size: 13px;
}

.btn-danger-text:hover {
  text-decoration: underline;
}

/* 登录日志 */
.login-logs {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 300px;
  overflow-y: auto;
}

.log-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.log-status {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.log-status svg {
  width: 14px;
  height: 14px;
}

.log-status.success {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}

.log-status.fail {
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
}

.log-time {
  font-size: 13px;
  color: var(--text-primary);
}

.log-meta {
  font-size: 12px;
  color: var(--text-secondary);
  margin-top: 2px;
}

.empty-state {
  text-align: center;
  padding: 20px;
  color: var(--text-secondary);
  font-size: 14px;
}

@media (max-width: 1024px) {
  .profile-grid {
    grid-template-columns: 1fr;
  }
}
</style>
