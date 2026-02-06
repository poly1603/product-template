import { randomBytes } from 'crypto';
import { createCanvas, loadImage, type CanvasRenderingContext2D } from 'canvas';
import type {
  CaptchaGenerator,
  CaptchaStore,
  CaptchaVerifyResult,
  SliderCaptchaConfig,
  SliderCaptchaData,
} from '../../types';
import { MemoryCaptchaStore } from '../stores/memory.store';

// 国内快速图片 CDN （多个来源确保可用性）
const BG_IMAGE_SOURCES = [
  // LoremPicsum 国内节点
  (w: number, h: number) => `https://picsum.photos/${w}/${h}?random=${Date.now()}`,
  // 小米随机图片 API
  () => `https://api.ixiaowai.cn/gqapi/gqapi.php?${Date.now()}`,
  // 樱花随机图
  () => `https://www.dmoe.cc/random.php?${Date.now()}`,
  // 风景图
  (w: number, h: number) => `https://api.dujin.org/bing/1920.php?${Date.now()}`,
];

// 备用渐变背景主题
const BG_THEMES = [
  { colors: ['#667eea', '#764ba2'], accent: '#a855f7' },
  { colors: ['#f093fb', '#f5576c'], accent: '#ec4899' },
  { colors: ['#4facfe', '#00f2fe'], accent: '#06b6d4' },
  { colors: ['#43e97b', '#38f9d7'], accent: '#10b981' },
  { colors: ['#fa709a', '#fee140'], accent: '#f59e0b' },
  { colors: ['#0c3483', '#6076b0'], accent: '#3b82f6' },
  { colors: ['#c471f5', '#fa71cd'], accent: '#d946ef' },
  { colors: ['#ff6a00', '#ee0979'], accent: '#ef4444' },
  { colors: ['#2193b0', '#6dd5ed'], accent: '#0ea5e9' },
  { colors: ['#134e5e', '#71b280'], accent: '#22c55e' },
];

const DEFAULT_CONFIG: Required<SliderCaptchaConfig> = {
  bgWidth: 320,
  bgHeight: 160,
  pieceSize: 42,
  radius: 9,
  tolerance: 5,
  expiresIn: 5 * 60 * 1000, // 5分钟
  bgImages: [],
};

/**
 * 滑块验证码生成器
 */
export class SliderCaptchaGenerator implements CaptchaGenerator<SliderCaptchaData> {
  private config: Required<SliderCaptchaConfig>;
  private store: CaptchaStore;

  constructor(config?: SliderCaptchaConfig, store?: CaptchaStore) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.store = store ?? new MemoryCaptchaStore();
  }

  /**
   * 生成滑块验证码
   */
  async generate(ip?: string): Promise<SliderCaptchaData> {
    const token = randomBytes(32).toString('hex');
    const { bgWidth, bgHeight, pieceSize, radius, expiresIn } = this.config;

    const totalPieceWidth = pieceSize + radius;
    const x = Math.floor(Math.random() * (bgWidth - totalPieceWidth - 80)) + 80;
    const y = Math.floor(Math.random() * (bgHeight - pieceSize - radius - 20)) + 10;

    const { bgImage, sliderImage } = await this.generatePuzzleImages(x, y);

    const expiresAt = new Date(Date.now() + expiresIn);

    await this.store.save(token, {
      type: 'slider',
      answer: String(x),
      ip,
      verified: false,
      expiresAt,
    }, expiresAt);

    return { token, bgImage, sliderImage, y };
  }

  /**
   * 验证滑块位置
   */
  async verify(token: string, x: number): Promise<CaptchaVerifyResult> {
    const data = await this.store.get(token);

    if (!data) {
      return { valid: false, message: 'captcha_not_found' };
    }

    if (new Date() > data.expiresAt) {
      await this.store.delete(token);
      return { valid: false, message: 'captcha_expired' };
    }

    if (data.verified) {
      return { valid: false, message: 'captcha_already_used' };
    }

    const correctX = parseInt(data.answer, 10);
    const isValid = Math.abs(x - correctX) <= this.config.tolerance;

    if (isValid) {
      await this.store.markVerified(token);
    }

    return { valid: isValid, message: isValid ? undefined : 'captcha_invalid' };
  }

  /**
   * 检查是否已验证
   */
  async isVerified(token: string): Promise<boolean> {
    const data = await this.store.get(token);
    if (!data || new Date() > data.expiresAt) return false;
    return data.verified;
  }

  /**
   * 清理过期验证码
   */
  async cleanup(): Promise<number> {
    return this.store.cleanup();
  }

  /**
   * 生成拼图图片（优先使用网络图片，失败时使用本地渐变）
   */
  private async generatePuzzleImages(
    x: number,
    y: number
  ): Promise<{ bgImage: string; sliderImage: string }> {
    const { bgWidth, bgHeight, pieceSize, radius } = this.config;

    // 尝试加载网络图片
    try {
      const sourceIndex = Math.floor(Math.random() * BG_IMAGE_SOURCES.length);
      const getUrl = BG_IMAGE_SOURCES[sourceIndex];
      const bgUrl = getUrl(bgWidth, bgHeight);
      
      // 设置超时，避免加载太久
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      
      const img = await loadImage(bgUrl);
      clearTimeout(timeout);

      const bgCanvas = createCanvas(bgWidth, bgHeight);
      const bgCtx = bgCanvas.getContext('2d');
      bgCtx.drawImage(img, 0, 0, bgWidth, bgHeight);

      // 拼图块
      const padding = Math.ceil(radius * 1.2);
      const canvasSize = pieceSize + padding * 2;
      const pieceCanvas = createCanvas(canvasSize, canvasSize);
      const pieceCtx = pieceCanvas.getContext('2d');

      // 绘制拼图块并裁剪
      pieceCtx.save();
      this.drawPuzzlePath(pieceCtx, padding, padding);
      pieceCtx.clip();
      pieceCtx.drawImage(
        img,
        x - padding,
        y - padding,
        canvasSize,
        canvasSize,
        0,
        0,
        canvasSize,
        canvasSize
      );
      pieceCtx.restore();

      // 拼图块边框 + 阴影
      pieceCtx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      pieceCtx.shadowBlur = 5;
      pieceCtx.shadowOffsetX = 2;
      pieceCtx.shadowOffsetY = 2;
      this.drawPuzzlePath(pieceCtx, padding, padding);
      pieceCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      pieceCtx.lineWidth = 2;
      pieceCtx.stroke();

      // 背景缺口
      bgCtx.save();
      this.drawPuzzlePath(bgCtx, x, y);
      bgCtx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      bgCtx.fill();
      bgCtx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      bgCtx.shadowBlur = 4;
      bgCtx.shadowOffsetX = 2;
      bgCtx.shadowOffsetY = 2;
      bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      bgCtx.lineWidth = 1.5;
      bgCtx.stroke();
      bgCtx.restore();

      return {
        bgImage: bgCanvas.toDataURL('image/jpeg', 0.85),
        sliderImage: pieceCanvas.toDataURL('image/png'),
      };
    } catch {
      // 网络图片加载失败，使用本地渐变
      return this.generateLocalImages(x, y);
    }
  }

  /**
   * 绘制复杂拼图块路径 - 四边都有凸起/凹槽
   */
  private drawPuzzlePath(ctx: CanvasRenderingContext2D, x: number, y: number): void {
    const s = this.config.pieceSize;
    const r = this.config.radius;

    ctx.beginPath();
    ctx.moveTo(x, y);

    // 上边 - 带凸起
    ctx.lineTo(x + (s - r * 2) / 2, y);
    ctx.bezierCurveTo(
      x + s / 2 - r,
      y - r * 0.8,
      x + s / 2 + r,
      y - r * 0.8,
      x + (s + r * 2) / 2,
      y
    );
    ctx.lineTo(x + s, y);

    // 右边 - 带凸起
    ctx.lineTo(x + s, y + (s - r * 2) / 2);
    ctx.bezierCurveTo(
      x + s + r * 0.8,
      y + s / 2 - r,
      x + s + r * 0.8,
      y + s / 2 + r,
      x + s,
      y + (s + r * 2) / 2
    );
    ctx.lineTo(x + s, y + s);

    // 下边 - 带凹槽
    ctx.lineTo(x + (s + r * 2) / 2, y + s);
    ctx.bezierCurveTo(
      x + s / 2 + r,
      y + s + r * 0.8,
      x + s / 2 - r,
      y + s + r * 0.8,
      x + (s - r * 2) / 2,
      y + s
    );
    ctx.lineTo(x, y + s);

    // 左边 - 带凹槽
    ctx.lineTo(x, y + (s + r * 2) / 2);
    ctx.bezierCurveTo(
      x - r * 0.8,
      y + s / 2 + r,
      x - r * 0.8,
      y + s / 2 - r,
      x,
      y + (s - r * 2) / 2
    );
    ctx.lineTo(x, y);

    ctx.closePath();
  }

  /**
   * 生成本地背景图片（丰富的渐变效果）
   */
  private generateLocalImages(
    x: number,
    y: number
  ): { bgImage: string; sliderImage: string } {
    const { bgWidth, bgHeight, pieceSize, radius } = this.config;

    // 随机选择主题
    const theme = BG_THEMES[Math.floor(Math.random() * BG_THEMES.length)];
    const [c1, c2] = theme.colors;
    const accent = theme.accent;

    const bgCanvas = createCanvas(bgWidth, bgHeight);
    const bgCtx = bgCanvas.getContext('2d');

    // 随机选择渐变方向
    const gradientType = Math.floor(Math.random() * 4);
    let gradient;
    switch (gradientType) {
      case 0: // 对角线
        gradient = bgCtx.createLinearGradient(0, 0, bgWidth, bgHeight);
        break;
      case 1: // 水平
        gradient = bgCtx.createLinearGradient(0, 0, bgWidth, 0);
        break;
      case 2: // 垂直
        gradient = bgCtx.createLinearGradient(0, 0, 0, bgHeight);
        break;
      default: // 反对角线
        gradient = bgCtx.createLinearGradient(bgWidth, 0, 0, bgHeight);
    }
    gradient.addColorStop(0, c1);
    gradient.addColorStop(1, c2);
    bgCtx.fillStyle = gradient;
    bgCtx.fillRect(0, 0, bgWidth, bgHeight);

    // 随机选择装饰样式
    const decorStyle = Math.floor(Math.random() * 5);
    this.drawDecoration(bgCtx, bgWidth, bgHeight, decorStyle, accent);

    // 绘制缺口
    this.drawPuzzlePath(bgCtx, x, y);
    bgCtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    bgCtx.fill();
    // 内阴影效果
    bgCtx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    bgCtx.shadowBlur = 4;
    bgCtx.shadowOffsetX = 2;
    bgCtx.shadowOffsetY = 2;
    bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    bgCtx.lineWidth = 1.5;
    bgCtx.stroke();
    bgCtx.shadowColor = 'transparent';

    // 拼图块
    const padding = Math.ceil(radius * 1.2);
    const canvasSize = pieceSize + padding * 2;
    const pieceCanvas = createCanvas(canvasSize, canvasSize);
    const pieceCtx = pieceCanvas.getContext('2d');

    // 拼图块渐变
    const pieceGradient = pieceCtx.createLinearGradient(0, 0, canvasSize, canvasSize);
    pieceGradient.addColorStop(0, c1);
    pieceGradient.addColorStop(1, c2);

    // 绘制拼图块填充
    this.drawPuzzlePath(pieceCtx, padding, padding);
    pieceCtx.fillStyle = pieceGradient;
    pieceCtx.fill();

    // 在拼图块上也添加装饰
    pieceCtx.save();
    this.drawPuzzlePath(pieceCtx, padding, padding);
    pieceCtx.clip();
    this.drawDecoration(pieceCtx, canvasSize, canvasSize, decorStyle, accent);
    pieceCtx.restore();

    // 拼图块边框和阴影
    pieceCtx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    pieceCtx.shadowBlur = 5;
    pieceCtx.shadowOffsetX = 2;
    pieceCtx.shadowOffsetY = 2;
    this.drawPuzzlePath(pieceCtx, padding, padding);
    pieceCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    pieceCtx.lineWidth = 2;
    pieceCtx.stroke();

    return {
      bgImage: bgCanvas.toDataURL('image/png'),
      sliderImage: pieceCanvas.toDataURL('image/png'),
    };
  }

  /**
   * 绘制装饰图案
   */
  private drawDecoration(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    style: number,
    accent: string
  ): void {
    switch (style) {
      case 0: // 网格
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1;
        for (let i = 0; i < width; i += 20) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i, height);
          ctx.stroke();
        }
        for (let i = 0; i < height; i += 20) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(width, i);
          ctx.stroke();
        }
        // 装饰圆
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.03 + Math.random() * 0.06})`;
          ctx.beginPath();
          ctx.arc(Math.random() * width, Math.random() * height, 15 + Math.random() * 40, 0, Math.PI * 2);
          ctx.fill();
        }
        break;

      case 1: // 波浪线
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 2;
        for (let y = 20; y < height; y += 25) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          for (let x = 0; x < width; x += 5) {
            ctx.lineTo(x, y + Math.sin(x * 0.05 + y * 0.02) * 8);
          }
          ctx.stroke();
        }
        break;

      case 2: // 气泡
        for (let i = 0; i < 12; i++) {
          const cx = Math.random() * width;
          const cy = Math.random() * height;
          const r = 8 + Math.random() * 35;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.08 + Math.random() * 0.12})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        // 小点点
        for (let i = 0; i < 20; i++) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.15 + Math.random() * 0.2})`;
          ctx.beginPath();
          ctx.arc(Math.random() * width, Math.random() * height, 1 + Math.random() * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;

      case 3: // 几何图形
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1.5;
        // 三角形
        for (let i = 0; i < 4; i++) {
          const cx = Math.random() * width;
          const cy = Math.random() * height;
          const size = 15 + Math.random() * 25;
          ctx.beginPath();
          ctx.moveTo(cx, cy - size);
          ctx.lineTo(cx + size * 0.866, cy + size * 0.5);
          ctx.lineTo(cx - size * 0.866, cy + size * 0.5);
          ctx.closePath();
          ctx.stroke();
        }
        // 方块
        for (let i = 0; i < 3; i++) {
          const cx = Math.random() * width;
          const cy = Math.random() * height;
          const size = 10 + Math.random() * 20;
          ctx.strokeRect(cx - size / 2, cy - size / 2, size, size);
        }
        break;

      case 4: // 光晕效果
        const glow1 = ctx.createRadialGradient(width * 0.3, height * 0.3, 0, width * 0.3, height * 0.3, width * 0.5);
        glow1.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
        glow1.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glow1;
        ctx.fillRect(0, 0, width, height);

        const glow2 = ctx.createRadialGradient(width * 0.8, height * 0.7, 0, width * 0.8, height * 0.7, width * 0.4);
        glow2.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
        glow2.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glow2;
        ctx.fillRect(0, 0, width, height);

        // 星星点点
        for (let i = 0; i < 15; i++) {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.2 + Math.random() * 0.3})`;
          ctx.beginPath();
          ctx.arc(Math.random() * width, Math.random() * height, 0.5 + Math.random() * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
    }
  }
}
