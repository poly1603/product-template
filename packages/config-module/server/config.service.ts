import { Injectable, NotFoundException } from '@nestjs/common';
import type { IConfigService, LoginConfig } from '@product/core';
import { PrismaService } from '@product/server-common';

// DTO interfaces
export interface UpdateSiteConfigDto {
  key: string;
  value: string;
  description?: string;
}

@Injectable()
export class ConfigService implements IConfigService {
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

  async getLoginConfig(): Promise<LoginConfig> {
    const configs = await this.getSystemConfigsByCategory('login');
    const result: Record<string, any> = {
      mode: 'multi',
      maxSessions: 5,
      tokenExpiry: 3600,
      refreshExpiry: 604800,
      captchaEnabled: true,
      captchaType: 'slider',
      maxFailures: 5,
      lockDuration: 1800,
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
    return result as LoginConfig;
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
