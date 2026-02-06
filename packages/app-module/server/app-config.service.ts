import { Injectable } from '@nestjs/common';
import { PrismaService } from '@product/server-common';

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
export class AppConfigService {
  constructor(private readonly prisma: PrismaService) {}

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

  // ================= Public API =================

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
}
