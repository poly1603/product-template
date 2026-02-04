import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomBytes } from 'crypto';

interface SliderCaptcha {
  token: string;
  bgImage: string;      // 背景图 base64
  sliderImage: string;  // 滑块图 base64
  y: number;            // 滑块y坐标
}

@Injectable()
export class CaptchaService {
  // 预设的背景图片（简化版，实际可从文件读取）
  private readonly bgWidth = 300;
  private readonly bgHeight = 180;
  private readonly sliderSize = 50;

  constructor(private readonly prisma: PrismaService) {}

  /**
   * 生成滑块验证码
   */
  async generateSlider(ip?: string): Promise<SliderCaptcha> {
    const token = randomBytes(32).toString('hex');
    
    // 随机生成滑块位置（x坐标是需要验证的答案）
    const x = Math.floor(Math.random() * (this.bgWidth - this.sliderSize - 60)) + 30;
    const y = Math.floor(Math.random() * (this.bgHeight - this.sliderSize - 20)) + 10;
    
    // 生成简单的SVG图片作为验证码
    const bgImage = this.generateBgSvg(x, y);
    const sliderImage = this.generateSliderSvg();
    
    // 存储到数据库
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5分钟过期
    
    if (this.prisma.isConnected) {
      await this.prisma.captcha.create({
        data: {
          token,
          type: 'slider',
          answer: String(x),
          ip,
          expiresAt,
        },
      });
    }

    return {
      token,
      bgImage,
      sliderImage,
      y,
    };
  }

  /**
   * 验证滑块位置
   */
  async verifySlider(token: string, x: number, tolerance = 5): Promise<boolean> {
    if (!this.prisma.isConnected) {
      return true; // 数据库未连接时跳过验证
    }

    const captcha = await this.prisma.captcha.findUnique({
      where: { token },
    });

    if (!captcha) {
      return false;
    }

    // 检查是否过期
    if (new Date() > captcha.expiresAt) {
      await this.prisma.captcha.delete({ where: { token } });
      return false;
    }

    // 检查是否已验证过
    if (captcha.verified) {
      return false;
    }

    // 验证x坐标（允许一定误差）
    const correctX = parseInt(captcha.answer, 10);
    const isValid = Math.abs(x - correctX) <= tolerance;

    if (isValid) {
      // 标记为已验证
      await this.prisma.captcha.update({
        where: { token },
        data: { verified: true },
      });
    }

    return isValid;
  }

  /**
   * 检查token是否已验证通过
   */
  async isVerified(token: string): Promise<boolean> {
    if (!this.prisma.isConnected) {
      return true;
    }

    const captcha = await this.prisma.captcha.findUnique({
      where: { token },
    });

    if (!captcha || new Date() > captcha.expiresAt) {
      return false;
    }

    return captcha.verified;
  }

  /**
   * 清理过期验证码
   */
  async cleanupExpired(): Promise<number> {
    if (!this.prisma.isConnected) return 0;
    
    const result = await this.prisma.captcha.deleteMany({
      where: {
        expiresAt: { lt: new Date() },
      },
    });
    return result.count;
  }

  /**
   * 生成背景SVG（带缺口）
   */
  private generateBgSvg(x: number, y: number): string {
    // 随机渐变色
    const colors = [
      ['#667eea', '#764ba2'],
      ['#f093fb', '#f5576c'],
      ['#4facfe', '#00f2fe'],
      ['#43e97b', '#38f9d7'],
      ['#fa709a', '#fee140'],
    ];
    const [c1, c2] = colors[Math.floor(Math.random() * colors.length)];
    
    const svg = `
      <svg width="${this.bgWidth}" height="${this.bgHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:${c1};stop-opacity:1" />
            <stop offset="100%" style="stop-color:${c2};stop-opacity:1" />
          </linearGradient>
          <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg)"/>
        <rect width="100%" height="100%" fill="url(#grid)"/>
        ${this.generateRandomShapes()}
        <rect x="${x}" y="${y}" width="${this.sliderSize}" height="${this.sliderSize}" rx="8" 
              fill="rgba(0,0,0,0.4)" stroke="rgba(255,255,255,0.5)" stroke-width="2"/>
      </svg>
    `.trim();
    
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }

  /**
   * 生成滑块SVG
   */
  private generateSliderSvg(): string {
    const svg = `
      <svg width="${this.sliderSize}" height="${this.sliderSize}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" rx="8" fill="rgba(255,255,255,0.9)" 
              stroke="#667eea" stroke-width="2"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" 
              fill="#667eea" font-size="20" font-family="sans-serif">→</text>
      </svg>
    `.trim();
    
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  }

  /**
   * 生成随机装饰图形
   */
  private generateRandomShapes(): string {
    const shapes: string[] = [];
    for (let i = 0; i < 5; i++) {
      const cx = Math.random() * this.bgWidth;
      const cy = Math.random() * this.bgHeight;
      const r = 10 + Math.random() * 30;
      const opacity = 0.1 + Math.random() * 0.2;
      shapes.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="rgba(255,255,255,${opacity})"/>`);
    }
    return shapes.join('');
  }
}
