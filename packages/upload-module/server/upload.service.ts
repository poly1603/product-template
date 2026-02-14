import { Injectable } from '@nestjs/common';
import { BusinessException } from '@product/core';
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

  async uploadFile(
    file: { buffer: Buffer; mimetype: string; originalname: string; size: number },
    options: UploadOptions = {}
  ): Promise<{ url: string; filename: string; size: number }> {
    const {
      allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
      maxSize = 5 * 1024 * 1024,
      directory = 'general'
    } = options;

    if (!allowedTypes.includes(file.mimetype)) {
      throw BusinessException.badRequest(
        `不支持的文件类型: ${file.mimetype}. 允许的类型: ${allowedTypes.join(', ')}`
      );
    }

    if (file.size > maxSize) {
      throw BusinessException.badRequest(
        `文件过大: ${(file.size / 1024 / 1024).toFixed(2)}MB. 最大允许: ${(maxSize / 1024 / 1024).toFixed(2)}MB`
      );
    }

    const ext = extname(file.originalname) || this.getExtFromMime(file.mimetype);
    const filename = `${Date.now()}-${randomBytes(8).toString('hex')}${ext}`;

    const targetDir = join(this.uploadDir, directory);
    this.ensureDirectory(targetDir);

    const filePath = join(targetDir, filename);
    writeFileSync(filePath, file.buffer);

    const url = `/uploads/${directory}/${filename}`;

    return { url, filename, size: file.size };
  }

  async uploadAvatarBase64(
    base64Data: string,
    userId: string
  ): Promise<{ url: string }> {
    const matches = base64Data.match(/^data:image\/(\w+);base64,(.+)$/);
    if (!matches) {
      throw BusinessException.badRequest('无效的 Base64 图片格式');
    }

    const [, ext, data] = matches;
    const buffer = Buffer.from(data, 'base64');

    if (buffer.length > 2 * 1024 * 1024) {
      throw BusinessException.badRequest('头像图片不能超过 2MB');
    }

    const avatarDir = join(this.uploadDir, 'avatars');
    this.ensureDirectory(avatarDir);

    const filename = `${userId}-${Date.now()}.${ext}`;
    const filePath = join(avatarDir, filename);

    writeFileSync(filePath, buffer);

    return { url: `/uploads/avatars/${filename}` };
  }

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

  private ensureDirectory(dir: string): void {
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }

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
