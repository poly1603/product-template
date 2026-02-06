// 生成器
export { SliderCaptchaGenerator } from './generators/slider.generator';
export { TextClickCaptchaGenerator } from './generators/text-click.generator';
export { AvoidCaptchaGenerator } from './generators/avoid.generator';
export { WordGroupCaptchaGenerator } from './generators/word-group.generator';
export { IconClickCaptchaGenerator } from './generators/icon-click.generator';

// 存储
export { MemoryCaptchaStore } from './stores/memory.store';
export { createPrismaCaptchaStore } from './stores/prisma.store';

// NestJS 模块
export { CaptchaModule, type CaptchaModuleOptions } from './nestjs/captcha.module';
export { CaptchaService } from './nestjs/captcha.service';

// 类型
export type {
  CaptchaType,
  CaptchaStore,
  CaptchaStoreData,
  CaptchaGenerator,
  CaptchaVerifyResult,
  SliderCaptchaConfig,
  SliderCaptchaData,
  TextClickCaptchaConfig,
  TextClickCaptchaData,
  AvoidCaptchaConfig,
  AvoidCaptchaData,
  WordGroupCaptchaConfig,
  WordGroupCaptchaData,
  IconClickCaptchaConfig,
  IconClickCaptchaData,
} from '../types';
