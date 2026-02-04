const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function main() {
  const prisma = new PrismaClient();

  // Create admin user
  const email = 'admin@local';
  const passwordHash = await bcrypt.hash('admin123', 10);

  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, name: 'Admin', role: 'ADMIN' },
    create: { email, passwordHash, name: 'Admin', role: 'ADMIN' }
  });

  // Create default site config
  const siteConfigs = [
    { key: 'site_name', value: 'Product Template', description: '站点名称' },
    { key: 'site_logo', value: '', description: '站点 Logo URL' },
    { key: 'site_description', value: '一个现代化的全栈项目模板', description: '站点描述' },
    { key: 'site_keywords', value: 'template,fullstack,vue,nestjs', description: 'SEO 关键词' },
    { key: 'contact_email', value: 'contact@example.com', description: '联系邮箱' },
  ];

  for (const config of siteConfigs) {
    await prisma.siteConfig.upsert({
      where: { key: config.key },
      update: { value: config.value, description: config.description },
      create: config
    });
  }

  // Create default portal config
  const defaultFeatures = JSON.stringify([
    { icon: 'Zap', title: '快速开发', description: '开箱即用的项目模板，快速启动你的项目' },
    { icon: 'Shield', title: '安全可靠', description: '内置认证授权，JWT 令牌管理' },
    { icon: 'Layers', title: '现代架构', description: 'NestJS + Vue3 + TDesign 技术栈' },
    { icon: 'Cloud', title: '云原生', description: '支持 Docker 和多种云平台部署' },
  ]);

  const existingPortal = await prisma.portalConfig.findFirst();
  if (!existingPortal) {
    await prisma.portalConfig.create({
      data: {
        heroTitle: '构建现代化应用',
        heroSubtitle: '一个干净、现代、可扩展的全栈项目模板。包含 API、管理后台和用户门户。',
        heroPrimaryBtn: '开始使用',
        heroPrimaryUrl: '#features',
        heroSecondaryBtn: '查看文档',
        heroSecondaryUrl: '/docs',
        featuresEnabled: true,
        featuresTitle: '核心特性',
        featuresData: defaultFeatures,
        aboutEnabled: true,
        aboutTitle: '关于我们',
        aboutContent: '这是一个现代化的全栈项目模板，旨在帮助开发者快速启动新项目。我们提供了完整的前后端解决方案，包括用户认证、权限管理、配置中心等核心功能。',
        footerText: '© 2024 Product Template. All rights reserved.',
        footerLinks: JSON.stringify([
          { text: 'GitHub', url: 'https://github.com' },
          { text: '文档', url: '/docs' },
          { text: '关于', url: '/about' },
        ])
      }
    });
  }

  // Create default app config
  const existingApp = await prisma.appConfig.findFirst();
  if (!existingApp) {
    await prisma.appConfig.create({
      data: {
        appName: 'Product App',
        appDescription: '官方移动应用',
        currentVersion: '1.0.0',
        minVersion: '1.0.0',
        forceUpdate: false,
        updateMessage: '发现新版本，请更新以获得最佳体验',
        maintenanceMode: false,
        maintenanceMsg: '系统维护中，请稍后再试',
      }
    });
  }

  // Create default navigation menus
  const existingMenus = await prisma.navMenu.findFirst();
  if (!existingMenus) {
    const menus = [
      { label: '首页', url: '/', sortOrder: 1, isEnabled: true },
      { label: '下载', url: '/download', sortOrder: 2, isEnabled: true },
      { label: '文档', url: '/docs', sortOrder: 3, isEnabled: true },
      { label: 'API文档', url: '/api/docs', target: '_blank', sortOrder: 4, isEnabled: true },
    ];
    for (const menu of menus) {
      await prisma.navMenu.create({ data: menu });
    }
  }

  // Create default documentation pages
  const existingDocs = await prisma.docPage.findFirst();
  if (!existingDocs) {
    const docs = [
      {
        slug: 'getting-started',
        title: '快速开始',
        content: `# 快速开始

欢迎使用 Product Template！本文档将帮助你快速上手。

## 环境要求

- Node.js 18+
- MySQL 8.0+
- Redis 6+

## 安装步骤

1. 克隆项目
2. 安装依赖：\`pnpm install\`
3. 配置环境变量
4. 运行开发服务器：\`pnpm dev\`

## 项目结构

\`\`\`
apps/
  api/      # NestJS 后端
  admin/    # 管理后台
  portal/   # 用户门户
\`\`\``,
        sortOrder: 1,
        isPublished: true
      },
      {
        slug: 'api-reference',
        title: 'API 参考',
        content: `# API 参考

## 认证

所有 API 请求需要在 Header 中携带 JWT Token。

\`\`\`
Authorization: Bearer <token>
\`\`\`

## 登录接口

**POST** \`/auth/login\`

请求体：
\`\`\`json
{
  "email": "admin@local",
  "password": "admin123"
}
\`\`\`

响应：
\`\`\`json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": "...", "email": "..." }
}
\`\`\``,
        sortOrder: 2,
        isPublished: true
      },
      {
        slug: 'deployment',
        title: '部署指南',
        content: `# 部署指南

## Docker 部署

使用 Docker Compose 一键部署：

\`\`\`bash
docker compose up -d
\`\`\`

## 生产环境配置

1. 设置环境变量 \`DEPLOY_MODE=production\`
2. 配置数据库连接
3. 配置 Redis 连接
4. 运行构建：\`pnpm build\`
5. 启动服务：\`pnpm start:prod\``,
        sortOrder: 3,
        isPublished: true
      }
    ];
    for (const doc of docs) {
      await prisma.docPage.create({ data: doc });
    }
  }

  // Create default user groups
  const existingGroups = await prisma.userGroup.findFirst();
  if (!existingGroups) {
    const groups = [
      { code: 'SUPER_ADMIN', name: '超级管理员', description: '系统最高权限', isSystem: true, sortOrder: 1 },
      { code: 'ADMIN', name: '管理员', description: '管理后台管理员', isSystem: true, sortOrder: 2 },
      { code: 'USER', name: '普通用户', description: '普通注册用户', isSystem: true, sortOrder: 3 },
      { code: 'GUEST', name: '访客', description: '未登录访客', isSystem: true, sortOrder: 4 },
    ];
    for (const group of groups) {
      await prisma.userGroup.create({ data: group });
    }
  }

  // Create default login config
  const existingLoginConfig = await prisma.systemConfig.findFirst({ where: { category: 'login' } });
  if (!existingLoginConfig) {
    const loginConfigs = [
      { category: 'login', key: 'mode', value: 'multi', type: 'string', label: '登录模式', description: 'single=单点登录, multi=多点登录, limited=限制数量' },
      { category: 'login', key: 'maxSessions', value: '5', type: 'number', label: '最大会话数', description: 'limited模式下的最大同时登录数' },
      { category: 'login', key: 'tokenExpiry', value: '3600', type: 'number', label: 'Token有效期', description: '访问Token有效期(秒)' },
      { category: 'login', key: 'refreshExpiry', value: '604800', type: 'number', label: '刷新Token有效期', description: '刷新Token有效期(秒)' },
      { category: 'login', key: 'captchaEnabled', value: 'false', type: 'boolean', label: '启用验证码', description: '登录时是否需要验证码' },
      { category: 'login', key: 'maxFailures', value: '5', type: 'number', label: '最大失败次数', description: '连续失败次数达到后锁定账号' },
      { category: 'login', key: 'lockDuration', value: '1800', type: 'number', label: '锁定时长', description: '账号锁定时长(秒)' },
    ];
    for (const config of loginConfigs) {
      await prisma.systemConfig.create({ data: config });
    }
  }

  console.log('Seed completed!');
  await prisma.$disconnect();
}

main().catch((e) => {
  process.stderr.write(String(e) + '\n');
  process.exit(1);
});
