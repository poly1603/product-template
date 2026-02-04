import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// DTO interfaces
export interface UpdateSiteConfigDto {
  key: string;
  value: string;
  description?: string;
}

export interface UpdatePortalConfigDto {
  heroTitle?: string;
  heroSubtitle?: string;
  heroButtonText?: string;
  heroButtonLink?: string;
  features?: any;
  aboutTitle?: string;
  aboutContent?: string;
  footerText?: string;
  footerLinks?: any;
}

export interface UpdateAppConfigDto {
  appName?: string;
  appDescription?: string;
  currentVersion?: string;
  minVersion?: string;
  downloadUrlIos?: string;
  downloadUrlAndroid?: string;
  updateMessage?: string;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
}

@Injectable()
export class ConfigService {
  constructor(private readonly prisma: PrismaService) {}

  // ================= Site Config =================

  async getAllSiteConfigs() {
    return this.prisma.siteConfig.findMany({
      orderBy: { key: 'asc' }
    });
  }

  async getSiteConfig(key: string) {
    const config = await this.prisma.siteConfig.findUnique({
      where: { key }
    });
    if (!config) {
      throw new NotFoundException(`Config key "${key}" not found`);
    }
    return config;
  }

  async updateSiteConfig(dto: UpdateSiteConfigDto) {
    return this.prisma.siteConfig.upsert({
      where: { key: dto.key },
      update: { value: dto.value, description: dto.description },
      create: { key: dto.key, value: dto.value, description: dto.description }
    });
  }

  async deleteSiteConfig(key: string) {
    const config = await this.prisma.siteConfig.findUnique({
      where: { key }
    });
    if (!config) {
      throw new NotFoundException(`Config key "${key}" not found`);
    }
    await this.prisma.siteConfig.delete({ where: { key } });
    return { success: true };
  }

  async batchUpdateSiteConfigs(configs: UpdateSiteConfigDto[]) {
    const results = await Promise.all(
      configs.map(dto => this.updateSiteConfig(dto))
    );
    return results;
  }

  // ================= Portal Config =================
  private getDefaultPortalConfig() {
    return {
      id: null,
      heroTitle: '产品门户',
      heroSubtitle: '一个干净、现代、可扩展的全栈应用模板',
      heroButtonText: '立即体验',
      heroButtonLink: '#',
      features: [
        { icon: 'Zap', title: '高性能', desc: '基于 NestJS + Vue 3，快速响应' },
        { icon: 'Shield', title: '安全可靠', desc: 'JWT 认证，完善的权限控制' },
        { icon: 'Rocket', title: '开箱即用', desc: '集成常用功能，快速启动项目' }
      ],
      aboutTitle: '关于我们',
      aboutContent: '这是一个现代化的全栈应用模板，包含 API、Admin 后台和 Portal 门户。',
      footerText: '© 2024 Product Template',
      footerLinks: []
    };
  }

  async getPortalConfig() {
    // Return defaults if database not connected
    if (!this.prisma.isConnected) {
      return this.getDefaultPortalConfig();
    }

    try {
      const config = await this.prisma.portalConfig.findFirst();
      if (!config) {
        return this.getDefaultPortalConfig();
      }

      // Parse JSON fields
      let features = [];
      let footerLinks = [];
      try {
        features = config.featuresData ? JSON.parse(config.featuresData) : [];
      } catch { features = []; }
      try {
        footerLinks = config.footerLinks ? JSON.parse(config.footerLinks) : [];
      } catch { footerLinks = []; }

      return {
        id: config.id,
        heroTitle: config.heroTitle,
        heroSubtitle: config.heroSubtitle || '',
        heroButtonText: config.heroPrimaryBtn,
        heroButtonLink: config.heroPrimaryUrl,
        features,
        aboutTitle: config.aboutTitle,
        aboutContent: config.aboutContent || '',
        footerText: config.footerText,
        footerLinks
      };
    } catch {
      return this.getDefaultPortalConfig();
    }
  }

  async updatePortalConfig(dto: UpdatePortalConfigDto) {
    const existing = await this.prisma.portalConfig.findFirst();

    const data: any = {};
    if (dto.heroTitle !== undefined) data.heroTitle = dto.heroTitle;
    if (dto.heroSubtitle !== undefined) data.heroSubtitle = dto.heroSubtitle;
    if (dto.heroButtonText !== undefined) data.heroPrimaryBtn = dto.heroButtonText;
    if (dto.heroButtonLink !== undefined) data.heroPrimaryUrl = dto.heroButtonLink;
    if (dto.features !== undefined) data.featuresData = JSON.stringify(dto.features);
    if (dto.aboutTitle !== undefined) data.aboutTitle = dto.aboutTitle;
    if (dto.aboutContent !== undefined) data.aboutContent = dto.aboutContent;
    if (dto.footerText !== undefined) data.footerText = dto.footerText;
    if (dto.footerLinks !== undefined) data.footerLinks = JSON.stringify(dto.footerLinks);

    if (existing) {
      await this.prisma.portalConfig.update({
        where: { id: existing.id },
        data
      });
    } else {
      await this.prisma.portalConfig.create({
        data: {
          heroTitle: dto.heroTitle ?? 'Welcome',
          heroSubtitle: dto.heroSubtitle,
          heroPrimaryBtn: dto.heroButtonText ?? 'Get Started',
          heroPrimaryUrl: dto.heroButtonLink ?? '#',
          featuresData: JSON.stringify(dto.features ?? []),
          aboutTitle: dto.aboutTitle ?? 'About',
          aboutContent: dto.aboutContent,
          footerText: dto.footerText ?? '© 2024 Product Template',
          footerLinks: JSON.stringify(dto.footerLinks ?? [])
        }
      });
    }

    return this.getPortalConfig();
  }

  // ================= App Config =================
  private getDefaultAppConfig() {
    return {
      id: null,
      appName: 'App',
      appDescription: '移动应用程序',
      currentVersion: '1.0.0',
      minVersion: '1.0.0',
      downloadUrlIos: '',
      downloadUrlAndroid: '',
      updateMessage: '',
      maintenanceMode: false,
      maintenanceMessage: ''
    };
  }

  async getAppConfig() {
    if (!this.prisma.isConnected) {
      return this.getDefaultAppConfig();
    }

    try {
      const config = await this.prisma.appConfig.findFirst();
      if (!config) {
        return this.getDefaultAppConfig();
      }

      return {
        id: config.id,
        appName: config.appName,
        appDescription: config.appDescription || '',
        currentVersion: config.currentVersion,
        minVersion: config.minVersion,
        downloadUrlIos: config.iosUrl || '',
        downloadUrlAndroid: config.androidUrl || '',
        updateMessage: config.updateMessage || '',
        maintenanceMode: config.maintenanceMode,
        maintenanceMessage: config.maintenanceMsg || ''
      };
    } catch {
      return this.getDefaultAppConfig();
    }
  }

  async updateAppConfig(dto: UpdateAppConfigDto) {
    const existing = await this.prisma.appConfig.findFirst();

    const data: any = {};
    if (dto.appName !== undefined) data.appName = dto.appName;
    if (dto.appDescription !== undefined) data.appDescription = dto.appDescription;
    if (dto.currentVersion !== undefined) data.currentVersion = dto.currentVersion;
    if (dto.minVersion !== undefined) data.minVersion = dto.minVersion;
    if (dto.downloadUrlIos !== undefined) data.iosUrl = dto.downloadUrlIos;
    if (dto.downloadUrlAndroid !== undefined) data.androidUrl = dto.downloadUrlAndroid;
    if (dto.updateMessage !== undefined) data.updateMessage = dto.updateMessage;
    if (dto.maintenanceMode !== undefined) data.maintenanceMode = dto.maintenanceMode;
    if (dto.maintenanceMessage !== undefined) data.maintenanceMsg = dto.maintenanceMessage;

    if (existing) {
      await this.prisma.appConfig.update({
        where: { id: existing.id },
        data
      });
    } else {
      await this.prisma.appConfig.create({
        data: {
          appName: dto.appName ?? 'App',
          appDescription: dto.appDescription,
          currentVersion: dto.currentVersion ?? '1.0.0',
          minVersion: dto.minVersion ?? '1.0.0',
          iosUrl: dto.downloadUrlIos,
          androidUrl: dto.downloadUrlAndroid,
          updateMessage: dto.updateMessage,
          maintenanceMode: dto.maintenanceMode ?? false,
          maintenanceMsg: dto.maintenanceMessage
        }
      });
    }

    return this.getAppConfig();
  }

  // ================= App Releases =================

  async getAllReleases() {
    return this.prisma.appRelease.findMany({
      orderBy: { publishedAt: 'desc' }
    });
  }

  async getLatestRelease(platform?: string) {
    const where: any = { isLatest: true };
    if (platform) where.platform = platform;
    return this.prisma.appRelease.findFirst({ where });
  }

  async createRelease(data: {
    version: string;
    platform: string;
    downloadUrl: string;
    fileSize?: string;
    releaseNote: string;
    isLatest?: boolean;
    isForced?: boolean;
  }) {
    // If this is marked as latest, unset previous latest for same platform
    if (data.isLatest) {
      await this.prisma.appRelease.updateMany({
        where: { platform: data.platform, isLatest: true },
        data: { isLatest: false }
      });
    }
    return this.prisma.appRelease.create({ data });
  }

  async updateRelease(id: string, data: {
    version?: string;
    platform?: string;
    downloadUrl?: string;
    fileSize?: string;
    releaseNote?: string;
    isLatest?: boolean;
    isForced?: boolean;
  }) {
    // If setting as latest, unset previous
    if (data.isLatest) {
      const release = await this.prisma.appRelease.findUnique({ where: { id } });
      if (release) {
        await this.prisma.appRelease.updateMany({
          where: { platform: release.platform, isLatest: true, id: { not: id } },
          data: { isLatest: false }
        });
      }
    }
    return this.prisma.appRelease.update({ where: { id }, data });
  }

  async deleteRelease(id: string) {
    await this.prisma.appRelease.delete({ where: { id } });
    return { success: true };
  }

  // ================= Doc Pages =================

  async getAllDocs(includeUnpublished = false) {
    const where = includeUnpublished ? {} : { isPublished: true };
    return this.prisma.docPage.findMany({
      where,
      orderBy: { sortOrder: 'asc' },
      select: { id: true, slug: true, title: true, sortOrder: true, isPublished: true, updatedAt: true }
    });
  }

  async getDocBySlug(slug: string) {
    const doc = await this.prisma.docPage.findUnique({ where: { slug } });
    if (!doc) throw new NotFoundException(`Document "${slug}" not found`);
    return doc;
  }

  async createDoc(data: {
    slug: string;
    title: string;
    content: string;
    sortOrder?: number;
    isPublished?: boolean;
  }) {
    return this.prisma.docPage.create({ data });
  }

  async updateDoc(id: string, data: {
    slug?: string;
    title?: string;
    content?: string;
    sortOrder?: number;
    isPublished?: boolean;
  }) {
    return this.prisma.docPage.update({ where: { id }, data });
  }

  async deleteDoc(id: string) {
    await this.prisma.docPage.delete({ where: { id } });
    return { success: true };
  }

  // ================= Nav Menu =================

  async getAllMenus(includeDisabled = false) {
    const where = includeDisabled ? {} : { isEnabled: true };
    return this.prisma.navMenu.findMany({
      where,
      orderBy: { sortOrder: 'asc' }
    });
  }

  async createMenu(data: {
    label: string;
    url: string;
    target?: string;
    sortOrder?: number;
    isEnabled?: boolean;
  }) {
    return this.prisma.navMenu.create({ data });
  }

  async updateMenu(id: string, data: {
    label?: string;
    url?: string;
    target?: string;
    sortOrder?: number;
    isEnabled?: boolean;
  }) {
    return this.prisma.navMenu.update({ where: { id }, data });
  }

  async deleteMenu(id: string) {
    await this.prisma.navMenu.delete({ where: { id } });
    return { success: true };
  }

  // ================= Public API (no auth) =================

  async getPublicPortalConfig() {
    const config = await this.getPortalConfig();
    const menus = await this.getAllMenus(false);
    return { ...config, menus };
  }

  async getPublicAppConfig() {
    return this.getAppConfig();
  }

  async getPublicReleases() {
    if (!this.prisma.isConnected) return [];
    try {
      return this.prisma.appRelease.findMany({
        orderBy: { publishedAt: 'desc' },
        take: 20
      });
    } catch { return []; }
  }

  async getPublicDocs() {
    if (!this.prisma.isConnected) return [];
    try {
      return this.prisma.docPage.findMany({
        where: { isPublished: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, slug: true, title: true, sortOrder: true, updatedAt: true }
      });
    } catch { return []; }
  }

  async getPublicDocBySlug(slug: string) {
    if (!this.prisma.isConnected) return null;
    try {
      return this.prisma.docPage.findFirst({
        where: { slug, isPublished: true }
      });
    } catch { return null; }
  }

  // ================= System Config =================

  async getSystemConfig(category: string, key: string): Promise<string | null> {
    if (!this.prisma.isConnected) return null;
    try {
      const config = await this.prisma.systemConfig.findUnique({
        where: { category_key: { category, key } }
      });
      return config?.value ?? null;
    } catch { return null; }
  }

  async setSystemConfig(category: string, key: string, value: string, options?: {
    type?: string;
    label?: string;
    description?: string;
  }) {
    if (!this.prisma.isConnected) return null;
    return this.prisma.systemConfig.upsert({
      where: { category_key: { category, key } },
      update: { value, ...options },
      create: { category, key, value, ...options }
    });
  }

  async getSystemConfigsByCategory(category: string) {
    if (!this.prisma.isConnected) return [];
    return this.prisma.systemConfig.findMany({
      where: { category },
      orderBy: { key: 'asc' }
    });
  }

  async getAllSystemConfigs() {
    if (!this.prisma.isConnected) return [];
    return this.prisma.systemConfig.findMany({
      orderBy: [{ category: 'asc' }, { key: 'asc' }]
    });
  }

  async deleteSystemConfig(category: string, key: string) {
    if (!this.prisma.isConnected) return { success: false };
    await this.prisma.systemConfig.delete({
      where: { category_key: { category, key } }
    });
    return { success: true };
  }

  // ================= Login Config Helpers =================

  async getLoginConfig() {
    const configs = await this.getSystemConfigsByCategory('login');
    const result: Record<string, any> = {
      mode: 'multi',              // single, multi, limited
      maxSessions: 5,             // 最大同时登录数
      tokenExpiry: 3600,          // token有效期(秒)
      refreshExpiry: 604800,      // refresh token有效期(秒)
      captchaEnabled: true,       // 是否启用验证码
      maxFailures: 5,             // 最大失败次数
      lockDuration: 1800,         // 锁定时长(秒)
    };
    for (const config of configs) {
      if (config.type === 'number') {
        result[config.key] = parseInt(config.value, 10);
      } else if (config.type === 'boolean') {
        result[config.key] = config.value === 'true';
      } else {
        result[config.key] = config.value;
      }
    }
    return result;
  }

  async updateLoginConfig(data: Record<string, any>) {
    const updates = Object.entries(data).map(([key, value]) => {
      const type = typeof value === 'number' ? 'number' : 
                   typeof value === 'boolean' ? 'boolean' : 'string';
      return this.setSystemConfig('login', key, String(value), { type });
    });
    await Promise.all(updates);
    return this.getLoginConfig();
  }
}
