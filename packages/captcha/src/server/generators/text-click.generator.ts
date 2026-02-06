import { randomBytes } from 'crypto';
import { createCanvas, loadImage, type CanvasRenderingContext2D } from 'canvas';
import type {
  CaptchaGenerator,
  CaptchaStore,
  CaptchaVerifyResult,
  TextClickCaptchaConfig,
  TextClickCaptchaData,
} from '../../types';
import { MemoryCaptchaStore } from '../stores/memory.store';

// 常用汉字库
const CHINESE_CHARS = '的一是了我不人在他有这个上们来到时大地为子中你说生国年着就那和要她出也得里后自以会家可下而过天去能对小多然于心学么之都好看起发当没成只如事把还用第样道想作种开美总从无情己面最女但现前些所同日手又行意动方期它头经长儿回位分爱老因很给名法间斯知世什两次使身者被高已亲其进此话常与活正感见明问力理尔点文几定本公特做外孩相西果走将月十实向声车全信重三机工物气每并别真打太新比才便夫再书部水像眼少家经';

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
  { colors: ['#0c3483', '#6076b0'] },
  { colors: ['#c471f5', '#fa71cd'] },
  { colors: ['#ff6a00', '#ee0979'] },
  { colors: ['#2193b0', '#6dd5ed'] },
  { colors: ['#134e5e', '#71b280'] },
];

const DEFAULT_CONFIG: Required<TextClickCaptchaConfig> = {
  bgWidth: 320,
  bgHeight: 160,
  charCount: 3,
  tolerance: 20,
  expiresIn: 5 * 60 * 1000,
  bgImages: [],
};

interface CharPosition {
  char: string;
  x: number;
  y: number;
  fontSize: number;
  rotation: number;
}

/**
 * 文字点选验证码生成器
 * 用户需要按顺序点击图片中的指定文字
 */
export class TextClickCaptchaGenerator implements CaptchaGenerator<TextClickCaptchaData> {
  private config: Required<TextClickCaptchaConfig>;
  private store: CaptchaStore;

  constructor(config?: TextClickCaptchaConfig, store?: CaptchaStore) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.store = store ?? new MemoryCaptchaStore();
  }

  /**
   * 生成文字点选验证码
   */
  async generate(ip?: string): Promise<TextClickCaptchaData> {
    const token = randomBytes(32).toString('hex');
    const { bgWidth, bgHeight, charCount, expiresIn } = this.config;

    // 随机选择目标文字
    const targetChars = this.selectRandomChars(charCount);
    // 随机选择干扰文字
    const distractorChars = this.selectRandomChars(charCount + 2, targetChars);
    
    // 所有文字
    const allChars = [...targetChars, ...distractorChars];
    
    // 为每个文字生成随机位置
    const charPositions = this.generateCharPositions(allChars, bgWidth, bgHeight);

    // 生成图片
    const bgImage = await this.generateImage(charPositions, bgWidth, bgHeight);

    // 保存答案（目标文字的位置信息）
    const answerPositions = charPositions
      .filter(p => targetChars.includes(p.char))
      .sort((a, b) => targetChars.indexOf(a.char) - targetChars.indexOf(b.char));
    
    const expiresAt = new Date(Date.now() + expiresIn);

    await this.store.save(token, {
      type: 'textClick',
      answer: JSON.stringify(answerPositions.map(p => ({ x: p.x, y: p.y }))),
      ip,
      verified: false,
      expiresAt,
    }, expiresAt);

    return {
      token,
      bgImage,
      targetChars,
      tip: `请依次点击 "${targetChars.join('" "')}"`,
    };
  }

  /**
   * 验证点击位置
   * @param token 验证令牌
   * @param clicks 用户点击的位置数组 [{x, y}, ...]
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
    
    // 检查点击数量是否匹配
    if (!Array.isArray(clicks) || clicks.length !== answerPositions.length) {
      return { valid: false, message: 'captcha_invalid' };
    }

    // 检查每个点击是否在容差范围内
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
   * 随机选择不重复的汉字
   */
  private selectRandomChars(count: number, exclude: string[] = []): string[] {
    const available = CHINESE_CHARS.split('').filter(c => !exclude.includes(c));
    const result: string[] = [];
    while (result.length < count && available.length > 0) {
      const index = Math.floor(Math.random() * available.length);
      result.push(available[index]);
      available.splice(index, 1);
    }
    return result;
  }

  /**
   * 为每个文字生成随机位置，使用网格分区确保均匀分布
   */
  private generateCharPositions(chars: string[], width: number, height: number): CharPosition[] {
    const positions: CharPosition[] = [];
    const padding = 35;
    const minDistance = 55;
    
    // 将画布划分成网格区域，确保文字分布均匀
    const cols = 4;
    const rows = 2;
    const cellWidth = (width - padding * 2) / cols;
    const cellHeight = (height - padding * 2) / rows;
    
    // 生成所有可用的网格单元
    const cells: Array<{col: number; row: number}> = [];
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        cells.push({ col, row });
      }
    }
    
    // 随机打乱网格顺序
    for (let i = cells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    for (let i = 0; i < chars.length; i++) {
      const char = chars[i];
      let position: CharPosition | null = null;
      
      if (i < cells.length) {
        // 使用网格分区
        const cell = cells[i];
        const fontSize = 26 + Math.floor(Math.random() * 14);
        
        // 在网格单元内随机位置，添加一些抖动
        const jitterX = (Math.random() - 0.5) * cellWidth * 0.6;
        const jitterY = (Math.random() - 0.5) * cellHeight * 0.5;
        const x = padding + cell.col * cellWidth + cellWidth / 2 + jitterX;
        const y = padding + cell.row * cellHeight + cellHeight / 2 + jitterY;
        const rotation = (Math.random() - 0.5) * 0.8; // 更大的旋转范围
        
        position = { char, x, y, fontSize, rotation };
      } else {
        // 如果文字数量超过网格数量，使用随机位置
        let attempts = 0;
        while (attempts < 100) {
          const fontSize = 26 + Math.floor(Math.random() * 14);
          const x = padding + Math.floor(Math.random() * (width - padding * 2));
          const y = padding + fontSize / 2 + Math.floor(Math.random() * (height - padding * 2 - fontSize));
          const rotation = (Math.random() - 0.5) * 0.8;

          const overlaps = positions.some(p => {
            const distance = Math.sqrt(Math.pow(x - p.x, 2) + Math.pow(y - p.y, 2));
            return distance < minDistance;
          });

          if (!overlaps) {
            position = { char, x, y, fontSize, rotation };
            break;
          }
          attempts++;
        }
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
  private async generateImage(charPositions: CharPosition[], width: number, height: number): Promise<string> {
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
      
      // 添加半透明遮罩使文字更清晰
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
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

      // 添加装饰元素
      this.drawDecoration(ctx, width, height);
    }

    // 文字样式配置
    const textStyles = [
      { fill: '#1e40af', stroke: '#bfdbfe', shadow: '#1e3a8a' }, // 蓝色
      { fill: '#7c3aed', stroke: '#ddd6fe', shadow: '#5b21b6' }, // 紫色
      { fill: '#dc2626', stroke: '#fecaca', shadow: '#991b1b' }, // 红色
      { fill: '#059669', stroke: '#a7f3d0', shadow: '#047857' }, // 绿色
      { fill: '#d97706', stroke: '#fde68a', shadow: '#b45309' }, // 橙色
      { fill: '#0891b2', stroke: '#a5f3fc', shadow: '#0e7490' }, // 青色
      { fill: '#be185d', stroke: '#fbcfe8', shadow: '#9d174d' }, // 粉色
    ];

    // 绘制文字
    for (const pos of charPositions) {
      const style = textStyles[Math.floor(Math.random() * textStyles.length)];
      
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pos.rotation);
      
      // 随机缩放增加多样性
      const scale = 0.9 + Math.random() * 0.2;
      ctx.scale(scale, scale);
      
      ctx.font = `bold ${pos.fontSize}px "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // 外发光效果
      ctx.shadowColor = style.shadow;
      ctx.shadowBlur = 8;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = style.fill;
      ctx.fillText(pos.char, 0, 0);
      
      // 重置阴影，绘制描边
      ctx.shadowBlur = 0;
      ctx.strokeStyle = style.stroke;
      ctx.lineWidth = 2;
      ctx.strokeText(pos.char, 0, 0);
      
      // 高光效果
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillText(pos.char, -1, -1);
      
      ctx.restore();
    }

    // 添加干扰线
    this.drawInterferenceLines(ctx, width, height);

    return canvas.toDataURL('image/png');
  }

  /**
   * 绘制装饰元素
   */
  private drawDecoration(ctx: any, width: number, height: number): void {
    // 绘制随机圆形
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + Math.random() * 0.1})`;
      ctx.beginPath();
      ctx.arc(
        Math.random() * width,
        Math.random() * height,
        20 + Math.random() * 40,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  /**
   * 绘制干扰线
   */
  private drawInterferenceLines(ctx: any, width: number, height: number): void {
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = `rgba(${Math.random() * 100}, ${Math.random() * 100}, ${Math.random() * 100}, 0.3)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.random() * width, Math.random() * height);
      ctx.bezierCurveTo(
        Math.random() * width, Math.random() * height,
        Math.random() * width, Math.random() * height,
        Math.random() * width, Math.random() * height
      );
      ctx.stroke();
    }
  }
}
