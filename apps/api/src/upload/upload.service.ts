import { Injectable, BadRequestException } from '@nestjs/common';
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'fs';
import { join, extname } from 'path';
import { randomBytes } from 'crypto';

interface UploadOptions {
  allowedTypes?: string[];
  maxSize?: number; // bytes
  directory?: string;
}

@Injectable()
export class UploadService {
  private readonly uploadDir: string;

  constructor() {
    this.uploadDir = join(process.cwd(), 'uploads');
    this.ensureDirectory(this.uploadDir);
  }

  /**
   * 上传文件
   */
  async uploadFile(
    file: { buffer: Buffer; mimetype: string; originalname: string; size: number },
    options: UploadOptions = {}
  ): Promise<{ url: string; filename: string; size: number }> {
    const {
      allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxSize = 5 * 1024 * 1024, // 5MB
      directory = 'general'
    } = options;

    // 验证文件类型
    if (!allowedTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `不支持的文件类型: ${file.mimetype}. 允许的类型: ${allowedTypes.join(', ')}`
      );
    }

    // 验证文件大小
    if (file.size > maxSize) {
      throw new BadRequestException(
        `文件过大: ${(file.size / 1024 / 1024).toFixed(2)}MB. 最大允许: ${(maxSize / 1024 / 1024).toFixed(2)}MB`
      );
    }

    // 生成文件名
    const ext = extname(file.originalname) || this.getExtFromMime(file.mimetype);
    const filename = `${Date.now()}-${randomBytes(8).toString('hex')}${ext}`;

    // 确保目录存在
    const targetDir = join(this.uploadDir, directory);
    this.ensureDirectory(targetDir);

    // 保存文件
    const filePath = join(targetDir, filename);
    writeFileSync(filePath, file.buffer);

    // 返回相对URL
    const url = `/uploads/${directory}/${filename}`;

    return {
      url,
      filename,
      size: file.size
    };
  }

  /**
   * 上传头像（Base64）
   */
  async uploadAvatarBase64(
    base64Data: string,
    userId: string
  ): Promise<{ url: string }> {
    // 解析 base64 数据
    const matches = base64Data.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) {
      throw new BadRequestException('无效的 Base64 图片格式');
    }

    const [, ext, data] = matches;
    const buffer = Buffer.from(data, 'base64');

    // 验证大小 (2MB)
    if (buffer.length > 2 * 1024 * 1024) {
      throw new BadRequestException('头像图片不能超过 2MB');
    }

    // 确保目录存在
    const avatarDir = join(this.uploadDir, 'avatars');
    this.ensureDirectory(avatarDir);

    // 生成文件名
    const filename = `${userId}-${Date.now()}.${ext}`;
    const filePath = join(avatarDir, filename);

    // 保存文件
    writeFileSync(filePath, buffer);

    return {
      url: `/uploads/avatars/${filename}`
    };
  }

  /**
   * 删除文件
   */
  async deleteFile(url: string): Promise<boolean> {
    if (!url || !url.startsWith('/uploads/')) {
      return false;
    }

    const filePath = join(process.cwd(), url);
    if (existsSync(filePath)) {
      try {
        unlinkSync(filePath);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  /**
   * 确保目录存在
   */
  private ensureDirectory(dir: string): void {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }

  /**
   * 从 MIME 类型获取扩展名
   */
  private getExtFromMime(mime: string): string {
    const map: Record<string, string> = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'image/svg+xml': '.svg',
    };
    return map[mime] || '.bin';
  }
}
