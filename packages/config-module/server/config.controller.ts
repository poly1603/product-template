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
import { JwtAuthGuard } from '@product/server-common';
import { ConfigService, UpdateSiteConfigDto } from './config.service';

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

  // Login Config
  @Get('login')
  async getLoginConfig() {
    return this.configService.getLoginConfig();
  }

  @Put('login')
  async updateLoginConfig(@Body() data: Record<string, any>) {
    return this.configService.updateLoginConfig(data);
  }
}

// Public endpoints (no auth required)
@Controller('public/config')
export class PublicConfigController {
  constructor(private readonly configService: ConfigService) {}

  @Get('login')
  async getLoginConfig() {
    const config = await this.configService.getLoginConfig();
    return {
      captchaEnabled: config.captchaEnabled,
      captchaType: config.captchaType || 'slider',
    };
  }
}
