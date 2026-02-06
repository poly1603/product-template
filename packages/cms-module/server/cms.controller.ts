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
import { CmsService, UpdatePortalConfigDto } from './cms.service';

// Admin endpoints (require auth)
@Controller('admin/cms')
@UseGuards(JwtAuthGuard)
export class AdminCmsController {
  constructor(private readonly cmsService: CmsService) {}

  // Portal Config
  @Get('portal')
  async getPortalConfig() {
    return this.cmsService.getPortalConfig();
  }

  @Put('portal')
  async updatePortalConfig(@Body() dto: UpdatePortalConfigDto) {
    return this.cmsService.updatePortalConfig(dto);
  }

  // Docs
  @Get('docs')
  async getAllDocs() {
    return this.cmsService.getAllDocs(true);
  }

  @Get('docs/:slug')
  async getDoc(@Param('slug') slug: string) {
    return this.cmsService.getDocBySlug(slug);
  }

  @Post('docs')
  async createDoc(@Body() data: any) {
    return this.cmsService.createDoc(data);
  }

  @Put('docs/:id')
  async updateDoc(@Param('id') id: string, @Body() data: any) {
    return this.cmsService.updateDoc(id, data);
  }

  @Delete('docs/:id')
  async deleteDoc(@Param('id') id: string) {
    return this.cmsService.deleteDoc(id);
  }

  // Menus
  @Get('menus')
  async getAllMenus() {
    return this.cmsService.getAllMenus(true);
  }

  @Post('menus')
  async createMenu(@Body() data: any) {
    return this.cmsService.createMenu(data);
  }

  @Put('menus/:id')
  async updateMenu(@Param('id') id: string, @Body() data: any) {
    return this.cmsService.updateMenu(id, data);
  }

  @Delete('menus/:id')
  async deleteMenu(@Param('id') id: string) {
    return this.cmsService.deleteMenu(id);
  }
}

// Public endpoints (no auth required)
@Controller('public/cms')
export class PublicCmsController {
  constructor(private readonly cmsService: CmsService) {}

  @Get('portal')
  async getPortalConfig() {
    return this.cmsService.getPublicPortalConfig();
  }

  @Get('docs')
  async getDocs() {
    return this.cmsService.getPublicDocs();
  }

  @Get('docs/:slug')
  async getDocBySlug(@Param('slug') slug: string) {
    return this.cmsService.getPublicDocBySlug(slug);
  }
}
