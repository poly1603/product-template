import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { randomBytes } from 'crypto';
import { createCanvas, loadImage, CanvasRenderingContext2D } from 'canvas';

export interface SliderCaptcha {
  token: string;
  bgImage: string;
  sliderImage: string;
  y: number;
}

@Injectable()
export class CaptchaService {
  private readonly bgWidth = 320;
  private readonly bgHeight = 160;
  private readonly pieceSize = 42;
  private readonly radius = 9;

  private readonly bgImages = [
    'https://picsum.photos/320/160?random=1',
    'https://picsum.photos/320/160?random=2',
    'https://picsum.photos/320/160?random=3',
    'https://picsum.photos/320/160?random=4',
    'https://picsum.photos/320/160?random=5',
  ];

  constructor(private readonly prisma: PrismaService) {}

  async generateSlider(ip?: string): Promise<SliderCaptcha> {
    const token = randomBytes(32).toString('hex');
    
    const totalPieceWidth = this.pieceSize + this.radius;
    const x = Math.floor(Math.random() * (this.bgWidth - totalPieceWidth - 80)) + 80;
    const y = Math.floor(Math.random() * (this.bgHeight - this.pieceSize - this.radius - 20)) + 10;
    
    const { bgImage, sliderImage } = await this.generatePuzzleImages(x, y);
    
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    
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

    return { token, bgImage, sliderImage, y };
  }

  async verifySlider(token: string, x: number, tolerance = 5): Promise<boolean> {
    if (!this.prisma.isConnected) return true;

    const captcha = await this.prisma.captcha.findUnique({ where: { token } });
    if (!captcha) return false;
    if (new Date() > captcha.expiresAt) {
      await this.prisma.captcha.delete({ where: { token } });
      return false;
    }
    if (captcha.verified) return false;

    const correctX = parseInt(captcha.answer, 10);
    const isValid = Math.abs(x - correctX) <= tolerance;

    if (isValid) {
      await this.prisma.captcha.update({
        where: { token },
        data: { verified: true },
      });
    }
    return isValid;
  }

  async isVerified(token: string): Promise<boolean> {
    if (!this.prisma.isConnected) return true;
    const captcha = await this.prisma.captcha.findUnique({ where: { token } });
    if (!captcha || new Date() > captcha.expiresAt) return false;
    return captcha.verified;
  }

  async cleanupExpired(): Promise<number> {
    if (!this.prisma.isConnected) return 0;
    const result = await this.prisma.captcha.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
    return result.count;
  }

  private async generatePuzzleImages(x: number, y: number): Promise<{ bgImage: string; sliderImage: string }> {
    try {
      const bgUrl = this.bgImages[Math.floor(Math.random() * this.bgImages.length)];
      const img = await loadImage(bgUrl + '&t=' + Date.now());
      
      const bgCanvas = createCanvas(this.bgWidth, this.bgHeight);
      const bgCtx = bgCanvas.getContext('2d');
      bgCtx.drawImage(img, 0, 0, this.bgWidth, this.bgHeight);
      
      // 拼图块画布需要额外空间容纳凸起和凹槽
      const padding = Math.ceil(this.radius * 1.2);
      const canvasSize = this.pieceSize + padding * 2;
      const pieceCanvas = createCanvas(canvasSize, canvasSize);
      const pieceCtx = pieceCanvas.getContext('2d');
      
      // 绘制拼图块并裁剪
      pieceCtx.save();
      this.drawPuzzlePath(pieceCtx, padding, padding);
      pieceCtx.clip();
      pieceCtx.drawImage(
        img,
        x - padding, y - padding, canvasSize, canvasSize,
        0, 0, canvasSize, canvasSize
      );
      pieceCtx.restore();
      
      // 拼图块边框 + 阴影
      pieceCtx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      pieceCtx.shadowBlur = 3;
      pieceCtx.shadowOffsetX = 1;
      pieceCtx.shadowOffsetY = 1;
      this.drawPuzzlePath(pieceCtx, padding, padding);
      pieceCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      pieceCtx.lineWidth = 2;
      pieceCtx.stroke();
      
      // 背景缺口
      bgCtx.save();
      this.drawPuzzlePath(bgCtx, x, y);
      bgCtx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      bgCtx.fill();
      bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      bgCtx.lineWidth = 1;
      bgCtx.stroke();
      bgCtx.restore();
      
      return {
        bgImage: bgCanvas.toDataURL('image/png'),
        sliderImage: pieceCanvas.toDataURL('image/png'),
      };
    } catch {
      return this.generateFallbackImages(x, y);
    }
  }

  /**
   * 绘制复杂拼图块路径 - 四边都有凸起/凹槽
   */
  private drawPuzzlePath(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const s = this.pieceSize;
    const r = this.radius;
    
    ctx.beginPath();
    ctx.moveTo(x, y);
    
    // 上边 - 带凸起
    ctx.lineTo(x + (s - r * 2) / 2, y);
    ctx.bezierCurveTo(
      x + s / 2 - r, y - r * 0.8,
      x + s / 2 + r, y - r * 0.8,
      x + (s + r * 2) / 2, y
    );
    ctx.lineTo(x + s, y);
    
    // 右边 - 带凸起
    ctx.lineTo(x + s, y + (s - r * 2) / 2);
    ctx.bezierCurveTo(
      x + s + r * 0.8, y + s / 2 - r,
      x + s + r * 0.8, y + s / 2 + r,
      x + s, y + (s + r * 2) / 2
    );
    ctx.lineTo(x + s, y + s);
    
    // 下边 - 带凹槽
    ctx.lineTo(x + (s + r * 2) / 2, y + s);
    ctx.bezierCurveTo(
      x + s / 2 + r, y + s + r * 0.8,
      x + s / 2 - r, y + s + r * 0.8,
      x + (s - r * 2) / 2, y + s
    );
    ctx.lineTo(x, y + s);
    
    // 左边 - 带凹槽
    ctx.lineTo(x, y + (s + r * 2) / 2);
    ctx.bezierCurveTo(
      x - r * 0.8, y + s / 2 + r,
      x - r * 0.8, y + s / 2 - r,
      x, y + (s - r * 2) / 2
    );
    ctx.lineTo(x, y);
    
    ctx.closePath();
  }

  private generateFallbackImages(x: number, y: number): { bgImage: string; sliderImage: string } {
    const colors = [
      ['#667eea', '#764ba2'],
      ['#f093fb', '#f5576c'],
      ['#4facfe', '#00f2fe'],
      ['#43e97b', '#38f9d7'],
    ];
    const [c1, c2] = colors[Math.floor(Math.random() * colors.length)];
    
    const bgCanvas = createCanvas(this.bgWidth, this.bgHeight);
    const bgCtx = bgCanvas.getContext('2d');
    
    const gradient = bgCtx.createLinearGradient(0, 0, this.bgWidth, this.bgHeight);
    gradient.addColorStop(0, c1);
    gradient.addColorStop(1, c2);
    bgCtx.fillStyle = gradient;
    bgCtx.fillRect(0, 0, this.bgWidth, this.bgHeight);
    
    // 网格
    bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    bgCtx.lineWidth = 1;
    for (let i = 0; i < this.bgWidth; i += 20) {
      bgCtx.beginPath();
      bgCtx.moveTo(i, 0);
      bgCtx.lineTo(i, this.bgHeight);
      bgCtx.stroke();
    }
    for (let i = 0; i < this.bgHeight; i += 20) {
      bgCtx.beginPath();
      bgCtx.moveTo(0, i);
      bgCtx.lineTo(this.bgWidth, i);
      bgCtx.stroke();
    }
    
    // 装饰圆
    for (let i = 0; i < 6; i++) {
      const cx = Math.random() * this.bgWidth;
      const cy = Math.random() * this.bgHeight;
      const rr = 20 + Math.random() * 50;
      bgCtx.fillStyle = `rgba(255, 255, 255, ${0.03 + Math.random() * 0.07})`;
      bgCtx.beginPath();
      bgCtx.arc(cx, cy, rr, 0, Math.PI * 2);
      bgCtx.fill();
    }
    
    // 缺口
    this.drawPuzzlePath(bgCtx, x, y);
    bgCtx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    bgCtx.fill();
    bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    bgCtx.lineWidth = 1.5;
    bgCtx.stroke();
    
    // 拼图块
    const canvasSize = this.pieceSize + this.radius * 2;
    const pieceCanvas = createCanvas(canvasSize, canvasSize);
    const pieceCtx = pieceCanvas.getContext('2d');
    
    const pieceGradient = pieceCtx.createLinearGradient(0, 0, canvasSize, canvasSize);
    pieceGradient.addColorStop(0, c1);
    pieceGradient.addColorStop(1, c2);
    
    this.drawPuzzlePath(pieceCtx, this.radius, this.radius);
    pieceCtx.fillStyle = pieceGradient;
    pieceCtx.fill();
    pieceCtx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    pieceCtx.lineWidth = 2;
    pieceCtx.stroke();
    
    return {
      bgImage: bgCanvas.toDataURL('image/png'),
      sliderImage: pieceCanvas.toDataURL('image/png'),
    };
  }
}
