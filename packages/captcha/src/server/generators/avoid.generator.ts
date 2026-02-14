import { randomBytes } from 'crypto';
import { createCanvas, loadImage } from 'canvas';
import type {
  CaptchaGenerator,
  CaptchaStore,
  CaptchaVerifyResult,
  AvoidCaptchaConfig,
  AvoidCaptchaData,
} from '../../types';
import { MemoryCaptchaStore } from '../stores/memory.store';

// 网络背景图源
const BG_IMAGE_SOURCES = [
  (w: number, h: number) => `https://picsum.photos/${w}/${h}?random=${Date.now()}`,
  () => `https://api.ixiaowai.cn/gqapi/gqapi.php?${Date.now()}`,
];

// 备用渐变背景主题
const BG_THEMES = [
  { colors: ['#667eea', '#764ba2'] },
  { colors: ['#4facfe', '#00f2fe'] },
  { colors: ['#43e97b', '#38f9d7'] },
  { colors: ['#2193b0', '#6dd5ed'] },
  { colors: ['#134e5e', '#71b280'] },
];

// 拖动对象样式 - 使用矢量图形
const OBJECT_STYLES = [
  { color: '#3b82f6', name: '蓝色星星', type: 'star' },
  { color: '#ef4444', name: '红色爱心', type: 'heart' },
  { color: '#10b981', name: '绿色钻石', type: 'diamond' },
  { color: '#f59e0b', name: '金色太阳', type: 'sun' },
  { color: '#8b5cf6', name: '紫色月亮', type: 'moon' },
];

// 障碍物样式 - 使用矢量图形
const OBSTACLE_TYPES = [
  { type: 'rock', color: '#78716c', name: '岩石' },
  { type: 'tree', color: '#22c55e', name: '树木' },
  { type: 'water', color: '#0ea5e9', name: '水波' },
  { type: 'fire', color: '#f97316', name: '火焰' },
  { type: 'crystal', color: '#a855f7', name: '水晶' },
  { type: 'spike', color: '#6b7280', name: '尖刺' },
];

const DEFAULT_CONFIG: Required<AvoidCaptchaConfig> = {
  bgWidth: 320,
  bgHeight: 160,
  obstacleCount: 3,
  expiresIn: 5 * 60 * 1000,
  bgImages: [],
};

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  obstacleType: typeof OBSTACLE_TYPES[0];
}

interface PathData {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  obstacles: Obstacle[];
  objectStyle: typeof OBJECT_STYLES[0];
}

/**
 * 躲避障碍验证码生成器
 * 用户需要拖动对象躲避障碍物到达目标位置
 */
export class AvoidCaptchaGenerator implements CaptchaGenerator<AvoidCaptchaData> {
  private config: Required<AvoidCaptchaConfig>;
  private store: CaptchaStore;

  constructor(config?: AvoidCaptchaConfig, store?: CaptchaStore) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.store = store ?? new MemoryCaptchaStore();
  }

  /**
   * 生成躲避障碍验证码
   */
  async generate(ip?: string): Promise<AvoidCaptchaData> {
    const token = randomBytes(32).toString('hex');
    const { bgWidth, bgHeight, obstacleCount, expiresIn } = this.config;

    // 选择对象样式
    const objectStyle = OBJECT_STYLES[Math.floor(Math.random() * OBJECT_STYLES.length)];

    // 生成路径数据
    const pathData = this.generatePathData(bgWidth, bgHeight, obstacleCount, objectStyle);

    // 生成背景图片
    const bgImage = await this.generateBgImage(pathData, bgWidth, bgHeight);
    
    // 生成拖动对象图片
    const objectImage = this.generateObjectImage(objectStyle);

    const expiresAt = new Date(Date.now() + expiresIn);

    // 保存答案（目标位置和障碍物位置）
    await this.store.save(token, {
      type: 'avoid',
      answer: JSON.stringify({
        endX: pathData.endX,
        endY: pathData.endY,
        obstacles: pathData.obstacles.map(o => ({
          x: o.x,
          y: o.y,
          width: o.width,
          height: o.height,
        })),
        objectRadius: 8,
      }),
      ip,
      verified: false,
      expiresAt,
    }, expiresAt);

    return {
      token,
      bgImage,
      objectImage,
      startPosition: { x: pathData.startX, y: pathData.startY },
      tip: `拖动${objectStyle.name}到绿色靶心，躲避障碍物`,
    };
  }

  /**
   * 验证路径
   */
  async verify(token: string, path: Array<{ x: number; y: number }>): Promise<CaptchaVerifyResult> {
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

    const answer = JSON.parse(data.answer) as {
      endX: number;
      endY: number;
      obstacles: Array<{ x: number; y: number; width: number; height: number }>;
      objectRadius: number;
    };

    if (!Array.isArray(path) || path.length < 2) {
      return { valid: false, message: 'captcha_invalid' };
    }

    // 检查是否到达终点
    const endPoint = path[path.length - 1];
    const distanceToEnd = Math.sqrt(
      Math.pow(endPoint.x - answer.endX, 2) + Math.pow(endPoint.y - answer.endY, 2)
    );

    if (distanceToEnd > 40) {
      return { valid: false, message: 'captcha_invalid' };
    }

    // 检查路径是否碰撞障碍物
    const hasCollision = this.checkPathCollision(path, answer.obstacles, answer.objectRadius);
    
    if (hasCollision) {
      return { valid: false, message: 'captcha_invalid' };
    }

    await this.store.markVerified(token);
    return { valid: true };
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
   * 检查路径是否与障碍物碰撞
   * 对路径降采样（每隔几个点检测一次），并使用缩小后的碰撞区域，
   * 允许轻微擦边通过以提升体验。
   */
  private checkPathCollision(
    path: Array<{ x: number; y: number }>,
    obstacles: Array<{ x: number; y: number; width: number; height: number }>,
    objectRadius: number
  ): boolean {
    // 碰撞膨胀量为 objectRadius 的 60%，允许轻微擦边
    const padding = objectRadius * 0.6;
    // 降采样：每隔 sampleStep 个点检测一次（首尾必检）
    const sampleStep = 3;
    let collisionCount = 0;
    const threshold = 2; // 允许最多 1 个采样点擦边

    for (let i = 0; i < path.length; i += sampleStep) {
      const point = path[i];
      for (const obstacle of obstacles) {
        const expandedLeft = obstacle.x - padding;
        const expandedRight = obstacle.x + obstacle.width + padding;
        const expandedTop = obstacle.y - padding;
        const expandedBottom = obstacle.y + obstacle.height + padding;

        if (
          point.x >= expandedLeft &&
          point.x <= expandedRight &&
          point.y >= expandedTop &&
          point.y <= expandedBottom
        ) {
          collisionCount++;
          if (collisionCount >= threshold) return true;
        }
      }
    }
    return false;
  }

  /**
   * 生成路径数据
   */
  private generatePathData(
    width: number,
    height: number,
    obstacleCount: number,
    objectStyle: typeof OBJECT_STYLES[0]
  ): PathData {
    const padding = 30;
    const objectRadius = 15;
    const safeZone = padding + objectRadius;

    // 将画布划分为边缘区域，起点和终点随机分配到不同区域
    // 确保起点和终点之间有足够距离
    const zones = [
      { // 左上
        x: safeZone + Math.floor(Math.random() * 40),
        y: safeZone + Math.floor(Math.random() * 30),
      },
      { // 右上
        x: width - safeZone - Math.floor(Math.random() * 40),
        y: safeZone + Math.floor(Math.random() * 30),
      },
      { // 左下
        x: safeZone + Math.floor(Math.random() * 40),
        y: height - safeZone - Math.floor(Math.random() * 30),
      },
      { // 右下
        x: width - safeZone - Math.floor(Math.random() * 40),
        y: height - safeZone - Math.floor(Math.random() * 30),
      },
      { // 左中
        x: safeZone + Math.floor(Math.random() * 30),
        y: Math.floor(height * 0.3 + Math.random() * height * 0.4),
      },
      { // 右中
        x: width - safeZone - Math.floor(Math.random() * 30),
        y: Math.floor(height * 0.3 + Math.random() * height * 0.4),
      },
    ];

    // 随机选择起点区域
    const startIdx = Math.floor(Math.random() * zones.length);
    const startZone = zones[startIdx];

    // 终点选择离起点最远的几个区域之一
    const endCandidates = zones
      .map((z, i) => ({
        ...z,
        idx: i,
        dist: Math.sqrt(Math.pow(z.x - startZone.x, 2) + Math.pow(z.y - startZone.y, 2)),
      }))
      .filter(z => z.idx !== startIdx)
      .sort((a, b) => b.dist - a.dist);

    // 从最远的 3 个中随机选一个
    const pickFrom = Math.min(3, endCandidates.length);
    const endZone = endCandidates[Math.floor(Math.random() * pickFrom)];

    const startX = startZone.x;
    const startY = startZone.y;
    const endX = endZone.x;
    const endY = endZone.y;

    // 生成障碍物 — 散布在起点和终点之间的路径区域
    const obstacles: Obstacle[] = [];
    const obstacleSize = 24;
    
    for (let i = 0; i < obstacleCount; i++) {
      let attempts = 0;
      while (attempts < 50) {
        const x = padding + Math.floor(Math.random() * (width - padding * 2 - obstacleSize));
        const y = padding + Math.floor(Math.random() * (height - padding * 2 - obstacleSize));

        const distToStart = Math.sqrt(Math.pow(x - startX, 2) + Math.pow(y - startY, 2));
        const distToEnd = Math.sqrt(Math.pow(x - endX, 2) + Math.pow(y - endY, 2));

        // 障碍物之间保持间距，确保通道
        const overlapsExisting = obstacles.some(obs => {
          return Math.abs(x - obs.x) < obstacleSize + 15 && Math.abs(y - obs.y) < obstacleSize + 15;
        });

        // 确保不堵住起终点附近 & 不堵住直线路径中点附近
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;
        const distToMid = Math.sqrt(Math.pow(x + obstacleSize / 2 - midX, 2) + Math.pow(y + obstacleSize / 2 - midY, 2));

        if (distToStart > 55 && distToEnd > 55 && !overlapsExisting && distToMid > 35) {
          obstacles.push({
            x,
            y,
            width: obstacleSize,
            height: obstacleSize,
            obstacleType: OBSTACLE_TYPES[Math.floor(Math.random() * OBSTACLE_TYPES.length)],
          });
          break;
        }
        attempts++;
      }
    }

    // 可解性验证：确保存在一条从起点到终点的无碰撞路径
    // 如果不可解，逐个移除离直线路径最近的障碍物
    while (!this.hasFreePath(startX, startY, endX, endY, obstacles, obstacleSize, objectRadius) && obstacles.length > 1) {
      // 找到离起终点连线最近的障碍物并移除
      let closestIdx = 0;
      let closestDist = Infinity;
      for (let i = 0; i < obstacles.length; i++) {
        const cx = obstacles[i].x + obstacles[i].width / 2;
        const cy = obstacles[i].y + obstacles[i].height / 2;
        const dist = this.distPointToLine(cx, cy, startX, startY, endX, endY);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      }
      obstacles.splice(closestIdx, 1);
    }

    return { startX, startY, endX, endY, obstacles, objectStyle };
  }

  /**
   * 生成背景图片
   */
  private async generateBgImage(pathData: PathData, width: number, height: number): Promise<string> {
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
      
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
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

      // 装饰
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + Math.random() * 0.1})`;
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, 20 + Math.random() * 30, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 绘制终点目标 - 精美的靶心
    this.drawTarget(ctx, pathData.endX, pathData.endY);

    // 绘制障碍物
    for (const obstacle of pathData.obstacles) {
      const cx = obstacle.x + obstacle.width / 2;
      const cy = obstacle.y + obstacle.height / 2;
      const size = obstacle.width;
      
      ctx.save();
      ctx.translate(cx, cy);
      
      ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
      
      this.drawObstacle(ctx, obstacle.obstacleType, size);
      
      ctx.restore();
    }

    return canvas.toDataURL('image/png');
  }

  /**
   * 绘制靶心目标
   */
  private drawTarget(ctx: any, x: number, y: number): void {
    // 外圈发光
    const glowGradient = ctx.createRadialGradient(x, y, 5, x, y, 25);
    glowGradient.addColorStop(0, 'rgba(16, 185, 129, 0.8)');
    glowGradient.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(x, y, 25, 0, Math.PI * 2);
    ctx.fill();

    // 外圈
    ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, Math.PI * 2);
    ctx.fill();
    
    // 中圈
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    
    // 内圈
    ctx.fillStyle = 'rgba(16, 185, 129, 1)';
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();

    // 中心点
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * 绘制障碍物
   */
  private drawObstacle(ctx: any, obstacleType: typeof OBSTACLE_TYPES[0], size: number): void {
    const s = size / 2;
    const color = obstacleType.color;
    
    switch (obstacleType.type) {
      case 'rock':
        this.drawRock(ctx, s, color);
        break;
      case 'tree':
        this.drawTree(ctx, s, color);
        break;
      case 'water':
        this.drawWater(ctx, s, color);
        break;
      case 'fire':
        this.drawFire(ctx, s, color);
        break;
      case 'crystal':
        this.drawCrystal(ctx, s, color);
        break;
      case 'spike':
        this.drawSpike(ctx, s, color);
        break;
    }
  }

  private drawRock(ctx: any, s: number, color: string): void {
    const gradient = ctx.createRadialGradient(-s * 0.2, -s * 0.2, 0, 0, 0, s);
    gradient.addColorStop(0, this.lightenColor(color, 30));
    gradient.addColorStop(1, this.darkenColor(color, 20));
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, -s * 0.4, -s * 0.6);
    ctx.quadraticCurveTo(0, -s * 0.9, s * 0.5, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.9, -s * 0.2, s * 0.7, s * 0.4);
    ctx.quadraticCurveTo(s * 0.3, s * 0.7, -s * 0.3, s * 0.6);
    ctx.closePath();
    ctx.fill();
    
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.ellipse(-s * 0.25, -s * 0.25, s * 0.15, s * 0.1, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawTree(ctx: any, s: number, color: string): void {
    const gradient = ctx.createRadialGradient(0, -s * 0.2, 0, 0, 0, s);
    gradient.addColorStop(0, this.lightenColor(color, 20));
    gradient.addColorStop(1, this.darkenColor(color, 30));
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.quadraticCurveTo(s * 0.8, -s * 0.3, s * 0.5, s * 0.3);
    ctx.quadraticCurveTo(0, s * 0.5, -s * 0.5, s * 0.3);
    ctx.quadraticCurveTo(-s * 0.8, -s * 0.3, 0, -s * 0.9);
    ctx.fill();
    
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(-s * 0.15, s * 0.2, s * 0.3, s * 0.5);
  }

  private drawWater(ctx: any, s: number, color: string): void {
    const gradient = ctx.createLinearGradient(0, -s, 0, s);
    gradient.addColorStop(0, this.lightenColor(color, 30));
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.8, 0, Math.PI * 2);
    ctx.fill();
    
    // 波纹
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawFire(ctx: any, s: number, color: string): void {
    const gradient = ctx.createRadialGradient(0, s * 0.2, 0, 0, 0, s);
    gradient.addColorStop(0, '#fff176');
    gradient.addColorStop(0.4, color);
    gradient.addColorStop(1, '#dc2626');
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.quadraticCurveTo(s * 0.3, -s * 0.5, s * 0.5, -s * 0.2);
    ctx.quadraticCurveTo(s * 0.7, s * 0.3, s * 0.3, s * 0.7);
    ctx.quadraticCurveTo(0, s * 0.5, -s * 0.3, s * 0.7);
    ctx.quadraticCurveTo(-s * 0.7, s * 0.3, -s * 0.5, -s * 0.2);
    ctx.quadraticCurveTo(-s * 0.3, -s * 0.5, 0, -s * 0.9);
    ctx.fill();
    
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.15, -s * 0.2, s * 0.2, s * 0.1);
    ctx.quadraticCurveTo(0, s * 0.3, -s * 0.2, s * 0.1);
    ctx.quadraticCurveTo(-s * 0.15, -s * 0.2, 0, -s * 0.5);
    ctx.fill();
  }

  private drawCrystal(ctx: any, s: number, color: string): void {
    const gradient = ctx.createLinearGradient(-s, -s, s, s);
    gradient.addColorStop(0, this.lightenColor(color, 50));
    gradient.addColorStop(0.5, color);
    gradient.addColorStop(1, this.darkenColor(color, 30));
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.lineTo(s * 0.5, -s * 0.2);
    ctx.lineTo(s * 0.3, s * 0.7);
    ctx.lineTo(-s * 0.3, s * 0.7);
    ctx.lineTo(-s * 0.5, -s * 0.2);
    ctx.closePath();
    ctx.fill();
    
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.1, -s * 0.6);
    ctx.lineTo(s * 0.15, -s * 0.3);
    ctx.lineTo(-s * 0.1, 0);
    ctx.lineTo(-s * 0.25, -s * 0.3);
    ctx.closePath();
    ctx.fill();
  }

  private drawSpike(ctx: any, s: number, color: string): void {
    const gradient = ctx.createLinearGradient(0, -s, 0, s);
    gradient.addColorStop(0, this.lightenColor(color, 20));
    gradient.addColorStop(1, this.darkenColor(color, 20));
    ctx.fillStyle = gradient;
    
    const spikes = 5;
    for (let i = 0; i < spikes; i++) {
      const angle = (i / spikes) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.9);
      ctx.lineTo(s * 0.15, -s * 0.3);
      ctx.lineTo(-s * 0.15, -s * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    
    ctx.fillStyle = this.darkenColor(color, 30);
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * 生成拖动对象图片
   */
  private generateObjectImage(objectStyle: typeof OBJECT_STYLES[0]): string {
    const size = 40;
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    const s = size / 2;
    const color = objectStyle.color;

    ctx.translate(s, s);
    
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    
    switch (objectStyle.type) {
      case 'star':
        this.drawObjectStar(ctx, s * 0.8, color);
        break;
      case 'heart':
        this.drawObjectHeart(ctx, s * 0.8, color);
        break;
      case 'diamond':
        this.drawObjectDiamond(ctx, s * 0.8, color);
        break;
      case 'sun':
        this.drawObjectSun(ctx, s * 0.8, color);
        break;
      case 'moon':
        this.drawObjectMoon(ctx, s * 0.8, color);
        break;
    }

    return canvas.toDataURL('image/png');
  }

  private drawObjectStar(ctx: any, s: number, color: string): void {
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, s);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.3, this.lightenColor(color, 20));
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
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
    ctx.closePath();
    ctx.fill();
  }

  private drawObjectHeart(ctx: any, s: number, color: string): void {
    const gradient = ctx.createRadialGradient(-s * 0.2, -s * 0.2, 0, 0, 0, s);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.3, this.lightenColor(color, 30));
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.moveTo(0, s * 0.3);
    ctx.bezierCurveTo(-s * 0.5, -s * 0.4, -s, s * 0.1, 0, s * 0.85);
    ctx.bezierCurveTo(s, s * 0.1, s * 0.5, -s * 0.4, 0, s * 0.3);
    ctx.fill();
  }

  private drawObjectDiamond(ctx: any, s: number, color: string): void {
    const gradient = ctx.createLinearGradient(-s, -s, s, s);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.3, this.lightenColor(color, 40));
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.9);
    ctx.lineTo(s * 0.7, 0);
    ctx.lineTo(0, s * 0.9);
    ctx.lineTo(-s * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-s * 0.35, 0);
    ctx.lineTo(0, -s * 0.45);
    ctx.lineTo(s * 0.35, 0);
    ctx.stroke();
  }

  private drawObjectSun(ctx: any, s: number, color: string): void {
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.5);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.5, this.lightenColor(color, 30));
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.55);
      ctx.lineTo(s * 0.08, -s * 0.85);
      ctx.lineTo(-s * 0.08, -s * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawObjectMoon(ctx: any, s: number, color: string): void {
    const gradient = ctx.createLinearGradient(-s, -s, s, s);
    gradient.addColorStop(0, '#fff');
    gradient.addColorStop(0.3, this.lightenColor(color, 30));
    gradient.addColorStop(1, color);
    ctx.fillStyle = gradient;
    
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.8, 0.5, Math.PI * 2 - 0.5);
    ctx.arc(s * 0.4, 0, s * 0.55, Math.PI * 1.5, Math.PI * 0.5, true);
    ctx.closePath();
    ctx.fill();
  }

  /**
   * 检查是否存在一条从起点到终点的无碰撞路径
   * 简单策略：沿直线采样多个点，检查是否有可通行的“走廊”
   */
  private hasFreePath(
    sx: number, sy: number, ex: number, ey: number,
    obstacles: Obstacle[], obstacleSize: number, objectRadius: number
  ): boolean {
    const padding = objectRadius * 0.6;
    const steps = 20;
    // 尝试直线路径和小幅偏移路径
    const offsets = [0, -30, 30, -60, 60];
    const dx = ex - sx;
    const dy = ey - sy;
    const len = Math.sqrt(dx * dx + dy * dy);
    // 法向量（垂直于起终点连线）
    const nx = -dy / len;
    const ny = dx / len;

    for (const offset of offsets) {
      let blocked = false;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = sx + dx * t + nx * offset * Math.sin(t * Math.PI);
        const py = sy + dy * t + ny * offset * Math.sin(t * Math.PI);

        for (const obs of obstacles) {
          if (
            px >= obs.x - padding &&
            px <= obs.x + obs.width + padding &&
            py >= obs.y - padding &&
            py <= obs.y + obs.height + padding
          ) {
            blocked = true;
            break;
          }
        }
        if (blocked) break;
      }
      if (!blocked) return true;
    }
    return false;
  }

  /**
   * 点到线段的距离
   */
  private distPointToLine(
    px: number, py: number,
    x1: number, y1: number, x2: number, y2: number
  ): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);
  }

  /**
   * 变亮颜色
   */
  private lightenColor(hex: string, percent: number): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.min((num >> 16) + amt, 255);
    const G = Math.min((num >> 8 & 0x00FF) + amt, 255);
    const B = Math.min((num & 0x0000FF) + amt, 255);
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
  }

  /**
   * 加深颜色
   */
  private darkenColor(hex: string, percent: number): string {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max((num >> 16) - amt, 0);
    const G = Math.max((num >> 8 & 0x00FF) - amt, 0);
    const B = Math.max((num & 0x0000FF) - amt, 0);
    return '#' + (0x1000000 + R * 0x10000 + G * 0x100 + B).toString(16).slice(1);
  }
}
