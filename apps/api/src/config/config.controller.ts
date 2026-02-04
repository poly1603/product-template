import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  ConfigService,
  UpdateSiteConfigDto,
  UpdatePortalConfigDto,
  UpdateAppConfigDto
} from './config.service';

// Admin endpoints (require auth)
@Controller('admin/config')
@UseGuards(JwtAuthGuard)
export class AdminConfigController {
  constructor(private readonly configService: ConfigService) {}

  // Site Config
  @Get('site')
  async getAllSiteConfigs() {
    return this.configService.getAllSiteConfigs();
  }

  @Get('site/:key')
  async getSiteConfig(@Param('key') key: string) {
    return this.configService.getSiteConfig(key);
  }

  @Put('site')
  async updateSiteConfig(@Body() dto: UpdateSiteConfigDto) {
    return this.configService.updateSiteConfig(dto);
  }

  @Post('site/batch')
  async batchUpdateSiteConfigs(@Body() configs: UpdateSiteConfigDto[]) {
    return this.configService.batchUpdateSiteConfigs(configs);
  }

  @Delete('site/:key')
  async deleteSiteConfig(@Param('key') key: string) {
    return this.configService.deleteSiteConfig(key);
  }

  // Portal Config
  @Get('portal')
  async getPortalConfig() {
    return this.configService.getPortalConfig();
  }

  @Put('portal')
  async updatePortalConfig(@Body() dto: UpdatePortalConfigDto) {
    return this.configService.updatePortalConfig(dto);
  }

  // App Config
  @Get('app')
  async getAppConfig() {
    return this.configService.getAppConfig();
  }

  @Put('app')
  async updateAppConfig(@Body() dto: UpdateAppConfigDto) {
    return this.configService.updateAppConfig(dto);
  }

  // Releases
  @Get('releases')
  async getAllReleases() {
    return this.configService.getAllReleases();
  }

  @Post('releases')
  async createRelease(@Body() data: any) {
    return this.configService.createRelease(data);
  }

  @Put('releases/:id')
  async updateRelease(@Param('id') id: string, @Body() data: any) {
    return this.configService.updateRelease(id, data);
  }

  @Delete('releases/:id')
  async deleteRelease(@Param('id') id: string) {
    return this.configService.deleteRelease(id);
  }

  // Docs
  @Get('docs')
  async getAllDocs() {
    return this.configService.getAllDocs(true);
  }

  @Get('docs/:slug')
  async getDoc(@Param('slug') slug: string) {
    return this.configService.getDocBySlug(slug);
  }

  @Post('docs')
  async createDoc(@Body() data: any) {
    return this.configService.createDoc(data);
  }

  @Put('docs/:id')
  async updateDoc(@Param('id') id: string, @Body() data: any) {
    return this.configService.updateDoc(id, data);
  }

  @Delete('docs/:id')
  async deleteDoc(@Param('id') id: string) {
    return this.configService.deleteDoc(id);
  }

  // Menus
  @Get('menus')
  async getAllMenus() {
    return this.configService.getAllMenus(true);
  }

  @Post('menus')
  async createMenu(@Body() data: any) {
    return this.configService.createMenu(data);
  }

  @Put('menus/:id')
  async updateMenu(@Param('id') id: string, @Body() data: any) {
    return this.configService.updateMenu(id, data);
  }

  @Delete('menus/:id')
  async deleteMenu(@Param('id') id: string) {
    return this.configService.deleteMenu(id);
  }
}

// Public endpoints (no auth required)
@Controller('public/config')
export class PublicConfigController {
  constructor(private readonly configService: ConfigService) {}

  @Get('portal')
  async getPortalConfig() {
    return this.configService.getPublicPortalConfig();
  }

  @Get('app')
  async getAppConfig() {
    return this.configService.getPublicAppConfig();
  }

  @Get('releases')
  async getReleases() {
    return this.configService.getPublicReleases();
  }

  @Get('docs')
  async getDocs() {
    return this.configService.getPublicDocs();
  }

  @Get('docs/:slug')
  async getDocBySlug(@Param('slug') slug: string) {
    return this.configService.getPublicDocBySlug(slug);
  }
}
