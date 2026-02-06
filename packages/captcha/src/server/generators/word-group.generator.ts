import { randomBytes } from 'crypto';
import { createCanvas, loadImage } from 'canvas';
import type {
  CaptchaGenerator,
  CaptchaStore,
  CaptchaVerifyResult,
  WordGroupCaptchaConfig,
  WordGroupCaptchaData,
} from '../../types';
import { MemoryCaptchaStore } from '../stores/memory.store';

// 常用成语库
const IDIOMS = [
  '一心一意', '三心二意', '五颜六色', '七上八下', '十全十美',
  '百发百中', '千军万马', '万紫千红', '龙飞凤舞', '虎头蛇尾',
  '马到成功', '狐假虎威', '鸡飞蛋打', '狗急跳墙', '鹤立鸡群',
  '画龙点睛', '守株待兔', '刻舟求剑', '掩耳盗铃', '亡羊补牢',
  '杯弓蛇影', '风和日丽', '春暖花开', '秋高气爽', '冬暖夏凉',
  '山清水秀', '鸟语花香', '姹紫嫫红', '万象更新', '欣欣向荣',
  '生龙活虎', '龙马精神', '神采奕奕', '精神抖擞', '容光焕发',
  '心旷神怡', '喜气洋洋', '笑逐颜开', '满面春风', '眉开眼笑',
];

// 干扰文字库
const DISTRACTOR_CHARS = '东西南北前后左右大小多少高低长短新旧快慢明暗轻重远近深浅宽窄厚薄肥瘦美丑善恶真假对错空满忙闲';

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

const DEFAULT_CONFIG: Required<WordGroupCaptchaConfig> = {
  bgWidth: 320,
  bgHeight: 160,
  tolerance: 25,
  expiresIn: 5 * 60 * 1000,
  bgImages: [],
};

interface WordPosition {
  char: string;
  x: number;
  y: number;
  fontSize: number;
  rotation: number;
  index: number; // 在成语中的位置，-1 表示干扰项
  isDistractor: boolean; // 是否是干扰项
}

/**
 * 语序选词验证码生成器
 * 图片中显示重叠的文字，用户需要按顺序点击组成成语
 */
export class WordGroupCaptchaGenerator implements CaptchaGenerator<WordGroupCaptchaData> {
  private config: Required<WordGroupCaptchaConfig>;
  private store: CaptchaStore;

  constructor(config?: WordGroupCaptchaConfig, store?: CaptchaStore) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.store = store ?? new MemoryCaptchaStore();
  }

  /**
   * 生成语序选词验证码
   */
  async generate(ip?: string): Promise<WordGroupCaptchaData> {
    const token = randomBytes(32).toString('hex');
    const { bgWidth, bgHeight, expiresIn } = this.config;

    // 随机选择一个成语
    const idiom = IDIOMS[Math.floor(Math.random() * IDIOMS.length)];
    const chars = idiom.split('');

    // 为每个字生成随机位置（允许部分重叠）
    const charPositions = this.generateOverlappingPositions(chars, bgWidth, bgHeight);

    // 生成图片
    const bgImage = await this.generateImage(charPositions, bgWidth, bgHeight);

    // 保存答案（按顺序的字符位置，排除干扰项）
    const answerPositions = charPositions
      .filter(p => !p.isDistractor) // 排除干扰项
      .sort((a, b) => a.index - b.index)
      .map(p => ({ x: p.x, y: p.y }));
    
    const expiresAt = new Date(Date.now() + expiresIn);

    await this.store.save(token, {
      type: 'wordGroup',
      answer: JSON.stringify(answerPositions),
      ip,
      verified: false,
      expiresAt,
    }, expiresAt);

    return {
      token,
      bgImage,
      targetCount: chars.length,
      tip: `请点击两下"叠加的文字"，组成成语`,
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
   * 生成分散的文字位置，包含干扰项
   */
  private generateOverlappingPositions(chars: string[], width: number, height: number): WordPosition[] {
    const positions: WordPosition[] = [];
    const padding = 35;
    const minDistance = 40; // 文字之间的最小距离
    
    // 生成 2-3 个干扰文字
    const distractorCount = 2 + Math.floor(Math.random() * 2);
    const distractors = this.selectRandomDistractors(distractorCount, chars);
    
    // 合并所有文字
    const allChars = [
      ...chars.map((char, i) => ({ char, index: i, isDistractor: false })),
      ...distractors.map(char => ({ char, index: -1, isDistractor: true })),
    ];
    
    // 打乱顺序
    for (let i = allChars.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [allChars[i], allChars[j]] = [allChars[j], allChars[i]];
    }

    // 为每个文字生成随机位置
    for (const item of allChars) {
      let x: number, y: number;
      let attempts = 0;
      
      do {
        // 在整个画布范围内随机分布
        x = padding + Math.random() * (width - padding * 2);
        y = padding + Math.random() * (height - padding * 2);
        
        attempts++;
      } while (
        attempts < 100 && 
        positions.some(p => {
          const dist = Math.sqrt(Math.pow(x - p.x, 2) + Math.pow(y - p.y, 2));
          return dist < minDistance;
        })
      );
      
      // 随机字体大小和旋转
      const fontSize = item.isDistractor 
        ? 26 + Math.floor(Math.random() * 10) // 干扰项稍小
        : 32 + Math.floor(Math.random() * 14); // 目标文字稍大
      const rotation = (Math.random() - 0.5) * 0.8;

      positions.push({
        char: item.char,
        x,
        y,
        fontSize,
        rotation,
        index: item.index,
        isDistractor: item.isDistractor,
      });
    }

    return positions;
  }

  /**
   * 随机选择干扰文字
   */
  private selectRandomDistractors(count: number, excludeChars: string[]): string[] {
    const available = DISTRACTOR_CHARS.split('').filter(c => !excludeChars.includes(c));
    const result: string[] = [];
    while (result.length < count && available.length > 0) {
      const index = Math.floor(Math.random() * available.length);
      result.push(available[index]);
      available.splice(index, 1);
    }
    return result;
  }

  /**
   * 生成图片
   */
  private async generateImage(charPositions: WordPosition[], width: number, height: number): Promise<string> {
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
      
      // 添加半透明遮罩
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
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

      // 添加装饰
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + Math.random() * 0.1})`;
        ctx.beginPath();
        ctx.arc(Math.random() * width, Math.random() * height, 15 + Math.random() * 35, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 目标文字颜色（鲜艳高对比度）
    const targetColors = ['#dc2626', '#7c3aed', '#059669', '#d97706', '#0891b2', '#db2777'];
    // 干扰文字颜色（较淡）
    const distractorColors = ['#9ca3af', '#a1a1aa', '#a3a3a3'];

    // 绘制文字（按随机顺序绘制）
    const shuffledPositions = [...charPositions].sort(() => Math.random() - 0.5);
    
    for (const pos of shuffledPositions) {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pos.rotation);
      
      const isDistractor = pos.isDistractor;
      
      // 文字阴影
      ctx.shadowColor = isDistractor ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = isDistractor ? 3 : 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;

      // 选择颜色
      if (isDistractor) {
        ctx.fillStyle = distractorColors[Math.floor(Math.random() * distractorColors.length)];
      } else {
        ctx.fillStyle = targetColors[pos.index % targetColors.length];
      }
      
      ctx.font = `bold ${pos.fontSize}px "Microsoft YaHei", "PingFang SC", "Hiragino Sans GB", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pos.char, 0, 0);
      
      // 文字描边
      ctx.strokeStyle = isDistractor ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = isDistractor ? 1.5 : 2;
      ctx.strokeText(pos.char, 0, 0);
      
      ctx.restore();
    }

    // 添加轻微干扰点
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = `rgba(${Math.random() * 100 + 100}, ${Math.random() * 100 + 100}, ${Math.random() * 100 + 100}, 0.3)`;
      ctx.beginPath();
      ctx.arc(Math.random() * width, Math.random() * height, 1 + Math.random() * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    return canvas.toDataURL('image/png');
  }
}
