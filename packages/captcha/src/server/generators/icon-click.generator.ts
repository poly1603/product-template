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

// ========== 扁平 SVG 风格图标库 ==========
// 每个图标使用简洁的 canvas 矢量绘制，扁平填充 + 描边轮廓

type IconDef = { name: string; draw: (ctx: any, s: number, fill: string, stroke: string) => void };

const ICONS: IconDef[] = [
  { name: '星星', draw: drawStar },
  { name: '心形', draw: drawHeart },
  { name: '月亮', draw: drawMoon },
  { name: '云朵', draw: drawCloud },
  { name: '房屋', draw: drawHouse },
  { name: '钻石', draw: drawDiamond },
  { name: '闪电', draw: drawBolt },
  { name: '树叶', draw: drawLeaf },
  { name: '盾牌', draw: drawShield },
  { name: '铃铛', draw: drawBell },
  { name: '火焰', draw: drawFlame },
  { name: '皇冠', draw: drawCrown },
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
      targetIcons: selectedIcons.map(i => i.name),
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

    // 绘制图标 — 扁平 SVG 风格：纯色填充 + 深色描边 + 投影
    const PALETTE = [
      { fill: '#3b82f6', stroke: '#1d4ed8' },  // 蓝
      { fill: '#ef4444', stroke: '#b91c1c' },  // 红
      { fill: '#10b981', stroke: '#047857' },  // 绿
      { fill: '#f59e0b', stroke: '#b45309' },  // 橙
      { fill: '#8b5cf6', stroke: '#6d28d9' },  // 紫
      { fill: '#06b6d4', stroke: '#0e7490' },  // 青
      { fill: '#ec4899', stroke: '#be185d' },  // 粉
      { fill: '#14b8a6', stroke: '#0f766e' },  // 碧
    ];
    
    // 打乱颜色，确保每个图标颜色不同
    const shuffledColors = [...PALETTE].sort(() => Math.random() - 0.5);

    for (let i = 0; i < iconPositions.length; i++) {
      const pos = iconPositions[i];
      const { fill, stroke } = shuffledColors[i % shuffledColors.length];

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pos.rotation);
      
      // 投影
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;

      pos.icon.draw(ctx, pos.size / 2, fill, stroke);
      
      ctx.restore();
    }

    return canvas.toDataURL('image/png');
  }
}

// ========== 扁平 SVG 风格图标绘制 ==========
// 统一风格：纯色填充 + 深色描边轮廓，无渐变无发光

/** 通用样式设置 */
function applyStyle(ctx: any, fill: string, stroke: string, lineWidth = 1.5) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
}

function drawStar(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? s * 0.9 : s * 0.36;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
    else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawHeart(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  const h = s * 0.85;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.9);
  ctx.bezierCurveTo(-h, h * 0.1, -h, -h * 0.5, 0, -h * 0.1);
  ctx.bezierCurveTo(h, -h * 0.5, h, h * 0.1, 0, h * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawMoon(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.75, 0.4, Math.PI * 2 - 0.4);
  ctx.arc(s * 0.35, -s * 0.1, s * 0.52, Math.PI * 1.45, Math.PI * 0.55, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawCloud(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  ctx.arc(-s * 0.3, s * 0.1, s * 0.38, 0, Math.PI * 2);
  ctx.arc(s * 0.15, -s * 0.1, s * 0.35, 0, Math.PI * 2);
  ctx.arc(s * 0.5, s * 0.15, s * 0.24, 0, Math.PI * 2);
  ctx.arc(0, s * 0.3, s * 0.28, 0, Math.PI * 2);
  ctx.fill();
  // 描边用单独的轮廓
  ctx.beginPath();
  ctx.arc(-s * 0.3, s * 0.1, s * 0.38, Math.PI * 0.9, Math.PI * 1.9);
  ctx.arc(s * 0.15, -s * 0.1, s * 0.35, Math.PI * 1.3, Math.PI * 0.3);
  ctx.arc(s * 0.5, s * 0.15, s * 0.24, Math.PI * 1.5, Math.PI * 0.5);
  ctx.stroke();
}

function drawHouse(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  // 墙体
  ctx.fillRect(-s * 0.6, -s * 0.05, s * 1.2, s * 0.85);
  ctx.strokeRect(-s * 0.6, -s * 0.05, s * 1.2, s * 0.85);
  // 屋顶
  ctx.beginPath();
  ctx.moveTo(-s * 0.8, -s * 0.05);
  ctx.lineTo(0, -s * 0.75);
  ctx.lineTo(s * 0.8, -s * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 门 — 用白色
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = stroke;
  ctx.fillRect(-s * 0.12, s * 0.3, s * 0.24, s * 0.5);
  ctx.strokeRect(-s * 0.12, s * 0.3, s * 0.24, s * 0.5);
  // 窗户 — 用白色
  ctx.fillRect(-s * 0.45, s * 0.12, s * 0.2, s * 0.18);
  ctx.strokeRect(-s * 0.45, s * 0.12, s * 0.2, s * 0.18);
  ctx.fillRect(s * 0.25, s * 0.12, s * 0.2, s * 0.18);
  ctx.strokeRect(s * 0.25, s * 0.12, s * 0.2, s * 0.18);
}

function drawDiamond(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.9);
  ctx.lineTo(s * 0.7, 0);
  ctx.lineTo(0, s * 0.9);
  ctx.lineTo(-s * 0.7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 内部折线
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-s * 0.35, 0);
  ctx.lineTo(0, -s * 0.45);
  ctx.lineTo(s * 0.35, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-s * 0.7, 0);
  ctx.lineTo(s * 0.7, 0);
  ctx.stroke();
}

function drawBolt(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  ctx.moveTo(s * 0.1, -s * 0.85);
  ctx.lineTo(-s * 0.4, -s * 0.05);
  ctx.lineTo(-s * 0.05, -s * 0.05);
  ctx.lineTo(-s * 0.25, s * 0.85);
  ctx.lineTo(s * 0.35, s * 0.05);
  ctx.lineTo(s * 0.05, s * 0.05);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawLeaf(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.85);
  ctx.bezierCurveTo(s * 0.75, -s * 0.5, s * 0.75, s * 0.3, 0, s * 0.85);
  ctx.bezierCurveTo(-s * 0.75, s * 0.3, -s * 0.75, -s * 0.5, 0, -s * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 叶脉
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.6);
  ctx.lineTo(0, s * 0.6);
  ctx.stroke();
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const y = -s * 0.3 + i * s * 0.3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(s * 0.3, y - s * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(-s * 0.3, y - s * 0.08);
    ctx.stroke();
  }
}

function drawShield(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.85);
  ctx.lineTo(s * 0.7, -s * 0.5);
  ctx.lineTo(s * 0.7, s * 0.1);
  ctx.quadraticCurveTo(s * 0.7, s * 0.6, 0, s * 0.9);
  ctx.quadraticCurveTo(-s * 0.7, s * 0.6, -s * 0.7, s * 0.1);
  ctx.lineTo(-s * 0.7, -s * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 中心对勾
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, s * 0.05);
  ctx.lineTo(-s * 0.05, s * 0.3);
  ctx.lineTo(s * 0.3, -s * 0.2);
  ctx.stroke();
}

function drawBell(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  // 铃身
  ctx.beginPath();
  ctx.moveTo(-s * 0.55, s * 0.4);
  ctx.quadraticCurveTo(-s * 0.55, -s * 0.2, -s * 0.35, -s * 0.5);
  ctx.quadraticCurveTo(-s * 0.15, -s * 0.8, 0, -s * 0.8);
  ctx.quadraticCurveTo(s * 0.15, -s * 0.8, s * 0.35, -s * 0.5);
  ctx.quadraticCurveTo(s * 0.55, -s * 0.2, s * 0.55, s * 0.4);
  ctx.lineTo(-s * 0.55, s * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 底部横杠
  ctx.fillRect(-s * 0.7, s * 0.4, s * 1.4, s * 0.12);
  ctx.strokeRect(-s * 0.7, s * 0.4, s * 1.4, s * 0.12);
  // 铃锤
  ctx.beginPath();
  ctx.arc(0, s * 0.65, s * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 顶部小环
  ctx.beginPath();
  ctx.arc(0, -s * 0.85, s * 0.08, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFlame(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  // 外焰
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.9);
  ctx.bezierCurveTo(s * 0.15, -s * 0.6, s * 0.6, -s * 0.2, s * 0.5, s * 0.3);
  ctx.bezierCurveTo(s * 0.45, s * 0.7, s * 0.2, s * 0.9, 0, s * 0.9);
  ctx.bezierCurveTo(-s * 0.2, s * 0.9, -s * 0.45, s * 0.7, -s * 0.5, s * 0.3);
  ctx.bezierCurveTo(-s * 0.6, -s * 0.2, -s * 0.15, -s * 0.6, 0, -s * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 内焰 — 浅色
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.3);
  ctx.bezierCurveTo(s * 0.08, -s * 0.15, s * 0.25, s * 0.1, s * 0.18, s * 0.4);
  ctx.bezierCurveTo(s * 0.1, s * 0.6, -s * 0.1, s * 0.6, -s * 0.18, s * 0.4);
  ctx.bezierCurveTo(-s * 0.25, s * 0.1, -s * 0.08, -s * 0.15, 0, -s * 0.3);
  ctx.closePath();
  ctx.fill();
}

function drawCrown(ctx: any, s: number, fill: string, stroke: string): void {
  applyStyle(ctx, fill, stroke);
  ctx.beginPath();
  ctx.moveTo(-s * 0.7, s * 0.5);
  ctx.lineTo(-s * 0.7, -s * 0.1);
  ctx.lineTo(-s * 0.35, s * 0.15);
  ctx.lineTo(0, -s * 0.7);
  ctx.lineTo(s * 0.35, s * 0.15);
  ctx.lineTo(s * 0.7, -s * 0.1);
  ctx.lineTo(s * 0.7, s * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 三颗宝石
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-s * 0.35, s * 0.3, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, s * 0.3, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(s * 0.35, s * 0.3, s * 0.07, 0, Math.PI * 2);
  ctx.fill();
}
