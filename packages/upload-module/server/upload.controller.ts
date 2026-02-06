import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFile,
  Inject,
  Optional,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { USER_SERVICE, type IUserService } from '@product/core';
import { JwtAuthGuard } from '@product/server-common';
import { UploadService } from './upload.service';
import 'multer';

@Controller('upload')
export class UploadController {
  constructor(
    private readonly upload: UploadService,
    @Optional() @Inject(USER_SERVICE) private readonly userService: IUserService | null,
  ) {}

  /**
   * 上传头像 (Base64)
   */
  @UseGuards(JwtAuthGuard)
  @Post('avatar')
  async uploadAvatar(
    @Req() req: any,
    @Body() body: { image: string }
  ) {
    const { url } = await this.upload.uploadAvatarBase64(body.image, req.user.id);

    // 更新用户头像（如果用户服务可用）
    if (this.userService) {
      await (this.userService as any).updateProfile?.(req.user.id, { avatar: url });
    }

    return { url };
  }

  /**
   * 上传头像 (文件)
   */
  @UseGuards(JwtAuthGuard)
  @Post('avatar/file')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAvatarFile(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File
  ) {
    const result = await this.upload.uploadFile(file, {
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxSize: 2 * 1024 * 1024,
      directory: 'avatars'
    });

    if (this.userService) {
      await (this.userService as any).updateProfile?.(req.user.id, { avatar: result.url });
    }

    return result;
  }

  /**
   * 上传通用文件
   */
  @UseGuards(JwtAuthGuard)
  @Post('file')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    return this.upload.uploadFile(file);
  }
}
