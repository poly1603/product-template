import { randomBytes } from 'crypto';
import { createCanvas, loadImage } from 'canvas';
import type {
  CaptchaGenerator,
  CaptchaStore,
  CaptchaVerifyResult,
  IconClickCaptchaConfig,
  IconClickCaptchaData,
} from '../../types';
import { MemoryCaptchaStore } from '../stores/memory.store';

// 图标库 - 使用矢量绘制的美观图标
const ICONS = [
  { name: '星星', label: '☆', draw: drawStar },
  { name: '心形', label: '♥', draw: drawHeart },
  { name: '太阳', label: '☼', draw: drawSun },
  { name: '月亮', label: '☽', draw: drawMoon },
  { name: '云朵', label: '☁', draw: drawCloud },
  { name: '房屋', label: '⌂', draw: drawHouse },
  { name: '钻石', label: '◇', draw: drawDiamond },
  { name: '三角', label: '△', draw: drawTriangle },
  { name: '花朵', label: '✿', draw: drawFlower },
  { name: '圆环', label: '○', draw: drawRing },
  { name: '闪电', label: '⚡', draw: drawBolt },
  { name: '树叶', label: '☘', draw: drawLeaf },
];

// 网络背景图源
const BG_IMAGE_SOURCES = [
  (w: number, h: number) => `https://picsum.photos/${w}/${h}?random=${Date.now()}`,
  () => `https://api.ixiaowai.cn/gqapi/gqapi.php?${Date.now()}`,
];

// 备用渐变背景主题
const BG_THEMES = [
  { colors: ['#667eea', '#764ba2'] },
  { colors: ['#f093fb', '#f5576c'] },
  { colors: ['#4facfe', '#00f2fe'] },
  { colors: ['#43e97b', '#38f9d7'] },
  { colors: ['#fa709a', '#fee140'] },
];

const DEFAULT_CONFIG: Required<IconClickCaptchaConfig> = {
  bgWidth: 320,
  bgHeight: 160,
  iconCount: 4,
  tolerance: 20,
  expiresIn: 5 * 60 * 1000,
  bgImages: [],
};

interface IconPosition {
  icon: typeof ICONS[0];
  x: number;
  y: number;
  size: number;
  rotation: number;
  index: number;
}

/**
 * 图标点选验证码生成器
 * 用户需要按顺序点击指定的图标
 */
export class IconClickCaptchaGenerator implements CaptchaGenerator<IconClickCaptchaData> {
  private config: Required<IconClickCaptchaConfig>;
  private store: CaptchaStore;

  constructor(config?: IconClickCaptchaConfig, store?: CaptchaStore) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.store = store ?? new MemoryCaptchaStore();
  }

  /**
   * 生成图标点选验证码
   */
  async generate(ip?: string): Promise<IconClickCaptchaData> {
    const token = randomBytes(32).toString('hex');
    const { bgWidth, bgHeight, iconCount, expiresIn } = this.config;

    // 随机选择目标图标
    const selectedIcons = this.selectRandomIcons(iconCount);
    // 随机选择干扰图标
    const distractorIcons = this.selectRandomIcons(2, selectedIcons.map(i => i.name));
    
    // 所有图标
    const allIcons = [...selectedIcons, ...distractorIcons];
    
    // 为每个图标生成随机位置
    const iconPositions = this.generateIconPositions(allIcons, bgWidth, bgHeight);

    // 生成图片
    const bgImage = await this.generateImage(iconPositions, bgWidth, bgHeight);

    // 保存答案
    const answerPositions = iconPositions
      .filter(p => selectedIcons.includes(p.icon))
      .sort((a, b) => selectedIcons.indexOf(a.icon) - selectedIcons.indexOf(b.icon))
      .map(p => ({ x: p.x, y: p.y }));
    
    const expiresAt = new Date(Date.now() + expiresIn);

    await this.store.save(token, {
      type: 'iconClick',
      answer: JSON.stringify(answerPositions),
      ip,
      verified: false,
      expiresAt,
    }, expiresAt);

    return {
      token,
      bgImage,
      targetIcons: selectedIcons.map(i => i.label),
      targetNames: selectedIcons.map(i => i.name),
      tip: `请依次点击：${selectedIcons.map(i => i.name).join(' → ')}`,
    };
  }

  /**
   * 验证点击位置
   */
  async verify(token: string, clicks: Array<{ x: number; y: number }>): Promise<CaptchaVerifyResult> {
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

    const answerPositions = JSON.parse(data.answer) as Array<{ x: number; y: number }>;
    
    if (!Array.isArray(clicks) || clicks.length !== answerPositions.length) {
      return { valid: false, message: 'captcha_invalid' };
    }

    const isValid = answerPositions.every((pos, index) => {
      const click = clicks[index];
      if (!click) return false;
      const distance = Math.sqrt(
        Math.pow(click.x - pos.x, 2) + Math.pow(click.y - pos.y, 2)
      );
      return distance <= this.config.tolerance;
    });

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
   * 随机选择不重复的图标
   */
  private selectRandomIcons(count: number, excludeNames: string[] = []): typeof ICONS {
    const available = ICONS.filter(i => !excludeNames.includes(i.name));
    const result: typeof ICONS = [];
    while (result.length < count && available.length > 0) {
      const index = Math.floor(Math.random() * available.length);
      result.push(available[index]);
      available.splice(index, 1);
    }
    return result;
  }

  /**
   * 生成图标位置
   */
  private generateIconPositions(icons: typeof ICONS, width: number, height: number): IconPosition[] {
    const positions: IconPosition[] = [];
    const padding = 35;
    const minDistance = 50;

    for (let i = 0; i < icons.length; i++) {
      let attempts = 0;
      let position: IconPosition | null = null;

      while (attempts < 100) {
        const size = 32 + Math.floor(Math.random() * 12);
        const x = padding + Math.floor(Math.random() * (width - padding * 2));
        const y = padding + Math.floor(Math.random() * (height - padding * 2));
        const rotation = (Math.random() - 0.5) * 0.4;

        const overlaps = positions.some(p => {
          const distance = Math.sqrt(Math.pow(x - p.x, 2) + Math.pow(y - p.y, 2));
          return distance < minDistance;
        });

        if (!overlaps) {
          position = { icon: icons[i], x, y, size, rotation, index: i };
          break;
        }
        attempts++;
      }

      if (position) {
        positions.push(position);
      }
    }

    return positions;
  }

  /**
   * 生成图片
   */
  private async generateImage(iconPositions: IconPosition[], width: number, height: number): Promise<string> {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // 尝试加载网络背景
    let bgLoaded = false;
    try {
      const sourceIndex = Math.floor(Math.random() * BG_IMAGE_SOURCES.length);
      const getUrl = BG_IMAGE_SOURCES[sourceIndex];
      const bgUrl = getUrl(width, height);
      
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      
      const img = await loadImage(bgUrl);
      clearTimeout(timeout);
      
      ctx.drawImage(img, 0, 0, width, height);
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(0, 0, width, height);
      bgLoaded = true;
    } catch {
      // 使用渐变背景
    }

    if (!bgLoaded) {
      const theme = BG_THEMES[Math.floor(Math.random() * BG_THEMES.length)];
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, theme.colors[0]);
      gradient.addColorStop(1, theme.colors[1]);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + Math.random() * 0.1})`;
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, 15 + Math.random() * 35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 绘制图标
    const colors = ['#1e40af', '#7c3aed', '#dc2626', '#059669', '#d97706', '#0891b2'];
    
    for (const pos of iconPositions) {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pos.rotation);
      
      // 图标阴影
      ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;

      const color = colors[Math.floor(Math.random() * colors.length)];
      pos.icon.draw(ctx, pos.size, color);
      
      ctx.restore();
    }

    return canvas.toDataURL('image/png');
  }
}

// ========== 美观的矢量图标绘制函数 ==========

function drawStar(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 外圈发光效果
  ctx.fillStyle = color + '40';
  ctx.beginPath();
  drawStarPath(ctx, s * 1.15);
  ctx.fill();
  
  // 主体
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
  gradient.addColorStop(0, lightenColor(color, 30));
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  drawStarPath(ctx, s);
  ctx.fill();
  
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(-s * 0.2, -s * 0.2, s * 0.15, 0, Math.PI * 2);
  ctx.fill();
}

function drawStarPath(ctx: any, s: number): void {
  const spikes = 5;
  const outerRadius = s;
  const innerRadius = s * 0.4;
  let rot = Math.PI / 2 * 3;
  const step = Math.PI / spikes;
  
  ctx.moveTo(0, -outerRadius);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(Math.cos(rot) * outerRadius, Math.sin(rot) * outerRadius);
    rot += step;
    ctx.lineTo(Math.cos(rot) * innerRadius, Math.sin(rot) * innerRadius);
    rot += step;
  }
  ctx.lineTo(0, -outerRadius);
  ctx.closePath();
}

function drawHeart(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 外圈发光
  ctx.fillStyle = color + '30';
  ctx.beginPath();
  drawHeartPath(ctx, s * 1.1, 0, s * 0.1);
  ctx.fill();
  
  // 主体渐变
  const gradient = ctx.createRadialGradient(-s * 0.2, -s * 0.1, 0, 0, 0, s);
  gradient.addColorStop(0, lightenColor(color, 40));
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  drawHeartPath(ctx, s, 0, s * 0.1);
  ctx.fill();
  
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.35, -s * 0.15, s * 0.12, s * 0.18, -0.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawHeartPath(ctx: any, s: number, cx: number, cy: number): void {
  ctx.moveTo(cx, cy + s * 0.3);
  ctx.bezierCurveTo(cx - s * 0.5, cy - s * 0.4, cx - s, cy + s * 0.1, cx, cy + s * 0.85);
  ctx.bezierCurveTo(cx + s, cy + s * 0.1, cx + s * 0.5, cy - s * 0.4, cx, cy + s * 0.3);
}

function drawSun(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 外圈光晕
  const glowGradient = ctx.createRadialGradient(0, 0, s * 0.3, 0, 0, s);
  glowGradient.addColorStop(0, color + '60');
  glowGradient.addColorStop(1, color + '00');
  ctx.fillStyle = glowGradient;
  ctx.beginPath();
  ctx.arc(0, 0, s, 0, Math.PI * 2);
  ctx.fill();
  
  // 光芒
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * s * 0.55, Math.sin(angle) * s * 0.55);
    ctx.lineTo(Math.cos(angle) * s * 0.85, Math.sin(angle) * s * 0.85);
    ctx.stroke();
  }
  
  // 中心圆
  const centerGradient = ctx.createRadialGradient(-s * 0.1, -s * 0.1, 0, 0, 0, s * 0.45);
  centerGradient.addColorStop(0, '#fff');
  centerGradient.addColorStop(0.3, lightenColor(color, 40));
  centerGradient.addColorStop(1, color);
  ctx.fillStyle = centerGradient;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoon(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 外圈光晕
  ctx.fillStyle = color + '30';
  ctx.beginPath();
  ctx.arc(-s * 0.1, 0, s * 0.95, 0, Math.PI * 2);
  ctx.fill();
  
  // 主体
  const gradient = ctx.createLinearGradient(-s, -s, s, s);
  gradient.addColorStop(0, lightenColor(color, 30));
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(-s * 0.1, 0, s * 0.8, 0.5, Math.PI * 2 - 0.5);
  ctx.arc(s * 0.3, -s * 0.1, s * 0.55, Math.PI * 1.5, Math.PI * 0.5, true);
  ctx.closePath();
  ctx.fill();
  
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.4, -s * 0.2, s * 0.08, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloud(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 阴影
  ctx.fillStyle = 'rgba(0,0,0,0.1)';
  ctx.beginPath();
  ctx.arc(-s * 0.25 + 2, s * 0.05 + 2, s * 0.4, 0, Math.PI * 2);
  ctx.arc(s * 0.25 + 2, -s * 0.05 + 2, s * 0.35, 0, Math.PI * 2);
  ctx.arc(s * 0.55 + 2, s * 0.15 + 2, s * 0.25, 0, Math.PI * 2);
  ctx.arc(0 + 2, s * 0.25 + 2, s * 0.3, 0, Math.PI * 2);
  ctx.fill();
  
  // 主体
  const gradient = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.5);
  gradient.addColorStop(0, '#fff');
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(-s * 0.25, s * 0.05, s * 0.4, 0, Math.PI * 2);
  ctx.arc(s * 0.25, -s * 0.05, s * 0.35, 0, Math.PI * 2);
  ctx.arc(s * 0.55, s * 0.15, s * 0.25, 0, Math.PI * 2);
  ctx.arc(0, s * 0.25, s * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawHouse(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 房身阴影
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(-s * 0.6 + 2, -s * 0.1 + 2, s * 1.2, s * 0.9);
  
  // 房身
  const wallGradient = ctx.createLinearGradient(-s * 0.6, 0, s * 0.6, 0);
  wallGradient.addColorStop(0, lightenColor(color, 20));
  wallGradient.addColorStop(1, color);
  ctx.fillStyle = wallGradient;
  ctx.fillRect(-s * 0.6, -s * 0.1, s * 1.2, s * 0.9);
  
  // 屋顶
  const roofGradient = ctx.createLinearGradient(0, -s * 0.8, 0, -s * 0.1);
  roofGradient.addColorStop(0, darkenColor(color, 20));
  roofGradient.addColorStop(1, darkenColor(color, 10));
  ctx.fillStyle = roofGradient;
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, -s * 0.1);
  ctx.lineTo(0, -s * 0.75);
  ctx.lineTo(s * 0.8, -s * 0.1);
  ctx.closePath();
  ctx.fill();
  
  // 门
  ctx.fillStyle = '#8B5A2B';
  ctx.fillRect(-s * 0.12, s * 0.2, s * 0.24, s * 0.6);
  
  // 窗户
  ctx.fillStyle = '#87CEEB';
  ctx.fillRect(-s * 0.45, s * 0.1, s * 0.2, s * 0.2);
  ctx.fillRect(s * 0.25, s * 0.1, s * 0.2, s * 0.2);
  
  // 窗框
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1;
  ctx.strokeRect(-s * 0.45, s * 0.1, s * 0.2, s * 0.2);
  ctx.strokeRect(s * 0.25, s * 0.1, s * 0.2, s * 0.2);
}

function drawDiamond(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 外圈发光
  ctx.fillStyle = color + '40';
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.05);
  ctx.lineTo(s * 0.95, 0);
  ctx.lineTo(0, s * 1.05);
  ctx.lineTo(-s * 0.95, 0);
  ctx.closePath();
  ctx.fill();
  
  // 主体渐变
  const gradient = ctx.createLinearGradient(-s, -s, s, s);
  gradient.addColorStop(0, lightenColor(color, 50));
  gradient.addColorStop(0.5, color);
  gradient.addColorStop(1, darkenColor(color, 20));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.9);
  ctx.lineTo(s * 0.8, 0);
  ctx.lineTo(0, s * 0.9);
  ctx.lineTo(-s * 0.8, 0);
  ctx.closePath();
  ctx.fill();
  
  // 内部线条
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-s * 0.4, 0);
  ctx.lineTo(0, -s * 0.5);
  ctx.lineTo(s * 0.4, 0);
  ctx.stroke();
  
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.1);
  ctx.lineTo(-s * 0.1, -s * 0.4);
  ctx.lineTo(s * 0.1, -s * 0.1);
  ctx.closePath();
  ctx.fill();
}

function drawTriangle(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 阴影
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.moveTo(2, -s * 0.75 + 2);
  ctx.lineTo(s * 0.85 + 2, s * 0.55 + 2);
  ctx.lineTo(-s * 0.85 + 2, s * 0.55 + 2);
  ctx.closePath();
  ctx.fill();
  
  // 主体
  const gradient = ctx.createLinearGradient(0, -s * 0.8, 0, s * 0.6);
  gradient.addColorStop(0, lightenColor(color, 30));
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.75);
  ctx.lineTo(s * 0.85, s * 0.55);
  ctx.lineTo(-s * 0.85, s * 0.55);
  ctx.closePath();
  ctx.fill();
  
  // 边框
  ctx.strokeStyle = darkenColor(color, 20);
  ctx.lineWidth = 2;
  ctx.stroke();
  
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.5);
  ctx.lineTo(s * 0.25, s * 0.1);
  ctx.lineTo(-s * 0.25, s * 0.1);
  ctx.closePath();
  ctx.fill();
}

function drawFlower(ctx: any, size: number, color: string): void {
  const s = size / 2;
  const petalCount = 6;
  
  // 花瓣
  for (let i = 0; i < petalCount; i++) {
    const angle = (i * Math.PI * 2) / petalCount;
    ctx.save();
    ctx.rotate(angle);
    
    const gradient = ctx.createRadialGradient(0, -s * 0.5, 0, 0, -s * 0.5, s * 0.35);
    gradient.addColorStop(0, lightenColor(color, 40));
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.5, s * 0.25, s * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  
  // 花心
  const centerGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.25);
  centerGradient.addColorStop(0, '#FFD700');
  centerGradient.addColorStop(1, '#FFA500');
  ctx.fillStyle = centerGradient;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

function drawRing(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 外圈发光
  ctx.fillStyle = color + '30';
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.95, 0, Math.PI * 2);
  ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2, true);
  ctx.fill();
  
  // 主体
  const gradient = ctx.createLinearGradient(-s, -s, s, s);
  gradient.addColorStop(0, lightenColor(color, 30));
  gradient.addColorStop(0.5, color);
  gradient.addColorStop(1, darkenColor(color, 20));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.85, 0, Math.PI * 2);
  ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2, true);
  ctx.fill();
  
  // 高光
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.7, -Math.PI * 0.7, -Math.PI * 0.2);
  ctx.stroke();
}

function drawBolt(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 外圈发光
  ctx.fillStyle = color + '40';
  ctx.beginPath();
  drawBoltPath(ctx, s * 1.1, 0, 0);
  ctx.fill();
  
  // 主体
  const gradient = ctx.createLinearGradient(0, -s, 0, s);
  gradient.addColorStop(0, lightenColor(color, 40));
  gradient.addColorStop(0.5, color);
  gradient.addColorStop(1, darkenColor(color, 10));
  ctx.fillStyle = gradient;
  ctx.beginPath();
  drawBoltPath(ctx, s, 0, 0);
  ctx.fill();
  
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(-s * 0.1, -s * 0.6);
  ctx.lineTo(s * 0.05, -s * 0.1);
  ctx.lineTo(-s * 0.15, -s * 0.1);
  ctx.closePath();
  ctx.fill();
}

function drawBoltPath(ctx: any, s: number, cx: number, cy: number): void {
  ctx.moveTo(cx + s * 0.1, cy - s * 0.9);
  ctx.lineTo(cx - s * 0.4, cy - s * 0.05);
  ctx.lineTo(cx - s * 0.05, cy - s * 0.05);
  ctx.lineTo(cx - s * 0.25, cy + s * 0.9);
  ctx.lineTo(cx + s * 0.35, cy + s * 0.05);
  ctx.lineTo(cx + s * 0.05, cy + s * 0.05);
  ctx.closePath();
}

function drawLeaf(ctx: any, size: number, color: string): void {
  const s = size / 2;
  
  // 主体
  const gradient = ctx.createLinearGradient(-s * 0.5, 0, s * 0.5, 0);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.5, lightenColor(color, 20));
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.9);
  ctx.bezierCurveTo(s * 0.8, -s * 0.5, s * 0.8, s * 0.3, 0, s * 0.9);
  ctx.bezierCurveTo(-s * 0.8, s * 0.3, -s * 0.8, -s * 0.5, 0, -s * 0.9);
  ctx.fill();
  
  // 叶脉
  ctx.strokeStyle = darkenColor(color, 30);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.7);
  ctx.lineTo(0, s * 0.7);
  ctx.stroke();
  
  // 侧脉
  ctx.lineWidth = 1;
  for (let i = 0; i < 4; i++) {
    const y = -s * 0.4 + i * s * 0.3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(s * 0.25, y - s * 0.1, s * 0.4, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(-s * 0.25, y - s * 0.1, -s * 0.4, y);
    ctx.stroke();
  }
}

// 颜色工具函数
function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.min((num >> 16) + amt, 255);
  const G = Math.min((num >> 8 & 0x00FF) + amt, 255);
  const B = Math.min((num & 0x0000FF) + amt, 255);
  return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
}

function darkenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max((num >> 16) - amt, 0);
  const G = Math.max((num >> 8 & 0x00FF) - amt, 0);
  const B = Math.max((num & 0x0000FF) - amt, 0);
  return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
}
