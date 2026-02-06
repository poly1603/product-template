/**
 * 验证码类型
 */
export type CaptchaType = 'slider' | 'rotate' | 'click' | 'puzzle' | 'textClick' | 'avoid' | 'wordGroup' | 'iconClick';

/**
 * 滑块验证码数据
 */
export interface SliderCaptchaData {
  /** 验证令牌 */
  token: string;
  /** 背景图片 (base64) */
  bgImage: string;
  /** 滑块图片 (base64) */
  sliderImage: string;
  /** 滑块 Y 坐标 */
  y: number;
}

/**
 * 文字点选验证码数据
 */
export interface TextClickCaptchaData {
  /** 验证令牌 */
  token: string;
  /** 背景图片 (base64) */
  bgImage: string;
  /** 需要点击的文字（按顺序） */
  targetChars: string[];
  /** 提示文字 */
  tip: string;
}

/**
 * 躲避障碍验证码数据
 */
export interface AvoidCaptchaData {
  /** 验证令牌 */
  token: string;
  /** 背景图片 (base64) */
  bgImage: string;
  /** 拖动对象图片 (base64) */
  objectImage: string;
  /** 对象初始位置 */
  startPosition: { x: number; y: number };
  /** 提示文字 */
  tip: string;
}

/**
 * 语序选词验证码数据
 */
export interface WordGroupCaptchaData {
  /** 验证令牌 */
  token: string;
  /** 背景图片 (base64) */
  bgImage: string;
  /** 需要点击的词语数量 */
  targetCount: number;
  /** 提示文字 */
  tip: string;
}

/**
 * 图标点选验证码数据
 */
export interface IconClickCaptchaData {
  /** 验证令牌 */
  token: string;
  /** 背景图片 (base64) */
  bgImage: string;
  /** 需要点击的图标符号（按顺序） */
  targetIcons: string[];
  /** 需要点击的图标名称（按顺序） */
  targetNames?: string[];
  /** 提示文字 */
  tip: string;
}

/**
 * 验证码验证结果
 */
export interface CaptchaVerifyResult {
  /** 是否验证通过 */
  valid: boolean;
  /** 错误信息 */
  message?: string;
}

/**
 * 验证码存储接口
 */
export interface CaptchaStore {
  /**
   * 保存验证码数据
   * @param token 验证令牌
   * @param data 验证码数据
   * @param expiresAt 过期时间
   */
  save(token: string, data: CaptchaStoreData, expiresAt: Date): Promise<void>;

  /**
   * 获取验证码数据
   * @param token 验证令牌
   */
  get(token: string): Promise<CaptchaStoreData | null>;

  /**
   * 标记验证码已验证
   * @param token 验证令牌
   */
  markVerified(token: string): Promise<void>;

  /**
   * 删除验证码
   * @param token 验证令牌
   */
  delete(token: string): Promise<void>;

  /**
   * 清理过期验证码
   */
  cleanup(): Promise<number>;
}

/**
 * 验证码存储数据
 */
export interface CaptchaStoreData {
  type: CaptchaType;
  answer: string;
  ip?: string;
  verified: boolean;
  expiresAt: Date;
}

/**
 * 滑块验证码配置
 */
export interface SliderCaptchaConfig {
  /** 背景图宽度 */
  bgWidth?: number;
  /** 背景图高度 */
  bgHeight?: number;
  /** 拼图块大小 */
  pieceSize?: number;
  /** 凸起半径 */
  radius?: number;
  /** 验证容差 (像素) */
  tolerance?: number;
  /** 过期时间 (毫秒) */
  expiresIn?: number;
  /** 背景图片列表 */
  bgImages?: string[];
}

/**
 * 文字点选验证码配置
 */
export interface TextClickCaptchaConfig {
  /** 背景图宽度 */
  bgWidth?: number;
  /** 背景图高度 */
  bgHeight?: number;
  /** 需要点击的文字数量 */
  charCount?: number;
  /** 点击容差 (像素) */
  tolerance?: number;
  /** 过期时间 (毫秒) */
  expiresIn?: number;
  /** 背景图片列表 */
  bgImages?: string[];
}

/**
 * 躲避障碍验证码配置
 */
export interface AvoidCaptchaConfig {
  /** 背景图宽度 */
  bgWidth?: number;
  /** 背景图高度 */
  bgHeight?: number;
  /** 障碍物数量 */
  obstacleCount?: number;
  /** 过期时间 (毫秒) */
  expiresIn?: number;
  /** 背景图片列表 */
  bgImages?: string[];
}

/**
 * 语序选词验证码配置
 */
export interface WordGroupCaptchaConfig {
  /** 背景图宽度 */
  bgWidth?: number;
  /** 背景图高度 */
  bgHeight?: number;
  /** 点击容差 (像素) */
  tolerance?: number;
  /** 过期时间 (毫秒) */
  expiresIn?: number;
  /** 背景图片列表 */
  bgImages?: string[];
}

/**
 * 图标点选验证码配置
 */
export interface IconClickCaptchaConfig {
  /** 背景图宽度 */
  bgWidth?: number;
  /** 背景图高度 */
  bgHeight?: number;
  /** 需要点击的图标数量 */
  iconCount?: number;
  /** 点击容差 (像素) */
  tolerance?: number;
  /** 过期时间 (毫秒) */
  expiresIn?: number;
  /** 背景图片列表 */
  bgImages?: string[];
}

/**
 * 验证码生成器接口
 */
export interface CaptchaGenerator<T = SliderCaptchaData> {
  /**
   * 生成验证码
   * @param ip 用户 IP
   */
  generate(ip?: string): Promise<T>;

  /**
   * 验证验证码
   * @param token 验证令牌
   * @param answer 用户答案
   */
  verify(token: string, answer: unknown): Promise<CaptchaVerifyResult>;

  /**
   * 检查是否已验证
   * @param token 验证令牌
   */
  isVerified(token: string): Promise<boolean>;
}
