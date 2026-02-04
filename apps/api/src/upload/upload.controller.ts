import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UploadService } from './upload.service';
import { UsersService } from '../users/users.service';
import 'multer';

@Controller('upload')
export class UploadController {
  constructor(
    private readonly upload: UploadService,
    private readonly users: UsersService,
  ) {}

  /**
   * 上传头像 (Base64)
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('avatar')
  async uploadAvatar(
    @Req() req: any,
    @Body() body: { image: string }
  ) {
    const { url } = await this.upload.uploadAvatarBase64(body.image, req.user.id);
    
    // 更新用户头像
    await this.users.updateProfile(req.user.id, { avatar: url });
    
    return { url };
  }

  /**
   * 上传头像 (文件)
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('avatar/file')
  @UseInterceptors(FileInterceptor('file'))
  async uploadAvatarFile(
    @Req() req: any,
    @UploadedFile() file: Express.Multer.File
  ) {
    const result = await this.upload.uploadFile(file, {
      allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxSize: 2 * 1024 * 1024, // 2MB
      directory: 'avatars'
    });
    
    // 更新用户头像
    await this.users.updateProfile(req.user.id, { avatar: result.url });
    
    return result;
  }

  /**
   * 上传通用文件
   */
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('file')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    return this.upload.uploadFile(file);
  }
}
