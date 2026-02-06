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
import { AppConfigService, UpdateAppConfigDto } from './app-config.service';

// Admin endpoints (require auth)
@Controller('admin/app')
@UseGuards(JwtAuthGuard)
export class AdminAppController {
  constructor(private readonly appConfigService: AppConfigService) {}

  @Get('config')
  async getAppConfig() {
    return this.appConfigService.getAppConfig();
  }

  @Put('config')
  async updateAppConfig(@Body() dto: UpdateAppConfigDto) {
    return this.appConfigService.updateAppConfig(dto);
  }

  @Get('releases')
  async getAllReleases() {
    return this.appConfigService.getAllReleases();
  }

  @Post('releases')
  async createRelease(@Body() data: any) {
    return this.appConfigService.createRelease(data);
  }

  @Put('releases/:id')
  async updateRelease(@Param('id') id: string, @Body() data: any) {
    return this.appConfigService.updateRelease(id, data);
  }

  @Delete('releases/:id')
  async deleteRelease(@Param('id') id: string) {
    return this.appConfigService.deleteRelease(id);
  }
}

// Public endpoints (no auth required)
@Controller('public/app')
export class PublicAppController {
  constructor(private readonly appConfigService: AppConfigService) {}

  @Get('config')
  async getAppConfig() {
    return this.appConfigService.getPublicAppConfig();
  }

  @Get('releases')
  async getReleases() {
    return this.appConfigService.getPublicReleases();
  }
}
