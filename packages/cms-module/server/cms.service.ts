import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

// DTO interfaces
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

@Injectable()
export class CmsService {
  constructor(private readonly prisma: PrismaService) {}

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
    if (!this.prisma.isConnected) {
      return this.getDefaultPortalConfig();
    }

    try {
      const config = await this.prisma.portalConfig.findFirst();
      if (!config) {
        return this.getDefaultPortalConfig();
      }

      let features: any[] = [];
      let footerLinks: any[] = [];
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
}
