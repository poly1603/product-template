import { Module, DynamicModule, Provider } from '@nestjs/common';
import { CaptchaService } from './captcha.service';
import { SliderCaptchaGenerator } from '../generators/slider.generator';
import { TextClickCaptchaGenerator } from '../generators/text-click.generator';
import { AvoidCaptchaGenerator } from '../generators/avoid.generator';
import { WordGroupCaptchaGenerator } from '../generators/word-group.generator';
import { IconClickCaptchaGenerator } from '../generators/icon-click.generator';
import { MemoryCaptchaStore } from '../stores/memory.store';
import type {
  CaptchaStore,
  CaptchaType,
  SliderCaptchaConfig,
  TextClickCaptchaConfig,
  AvoidCaptchaConfig,
  WordGroupCaptchaConfig,
  IconClickCaptchaConfig,
} from '../../types';

export interface CaptchaModuleOptions {
  /** 启用的验证码类型（默认只启用 slider） */
  types?: CaptchaType[];
  /** 滑块验证码配置 */
  slider?: SliderCaptchaConfig;
  /** 文字点选验证码配置 */
  textClick?: TextClickCaptchaConfig;
  /** 躲避障碍验证码配置 */
  avoid?: AvoidCaptchaConfig;
  /** 语序选词验证码配置 */
  wordGroup?: WordGroupCaptchaConfig;
  /** 图标点选验证码配置 */
  iconClick?: IconClickCaptchaConfig;
  /** 自定义存储（不传则使用内存存储） */
  store?: CaptchaStore;
}

export const CAPTCHA_OPTIONS = 'CAPTCHA_OPTIONS';
export const CAPTCHA_STORE = 'CAPTCHA_STORE';

@Module({})
export class CaptchaModule {
  /**
   * 同步注册
   * @example
   * // 只启用滑块验证码（默认）
   * CaptchaModule.register()
   * 
   * // 启用多种验证码类型
   * CaptchaModule.register({
   *   types: ['slider', 'textClick', 'iconClick'],
   *   slider: { tolerance: 10 },
   *   textClick: { charCount: 4 },
   * })
   */
  static register(options: CaptchaModuleOptions = {}): DynamicModule {
    const store = options.store ?? new MemoryCaptchaStore();
    const enabledTypes = options.types ?? ['slider'];
    
    const providers: Provider[] = [
      { provide: CAPTCHA_OPTIONS, useValue: options },
      { provide: CAPTCHA_STORE, useValue: store },
    ];

    const exports: any[] = [CaptchaService];

    // 滑块验证码
    if (enabledTypes.includes('slider')) {
      providers.push({
        provide: SliderCaptchaGenerator,
        useFactory: () => new SliderCaptchaGenerator(options.slider, store),
      });
      exports.push(SliderCaptchaGenerator);
    }

    // 文字点选验证码
    if (enabledTypes.includes('textClick')) {
      providers.push({
        provide: 'TEXT_CLICK_GENERATOR',
        useFactory: () => new TextClickCaptchaGenerator(options.textClick, store),
      });
      providers.push({
        provide: TextClickCaptchaGenerator,
        useExisting: 'TEXT_CLICK_GENERATOR',
      });
      exports.push(TextClickCaptchaGenerator);
    }

    // 躲避障碍验证码
    if (enabledTypes.includes('avoid')) {
      providers.push({
        provide: 'AVOID_GENERATOR',
        useFactory: () => new AvoidCaptchaGenerator(options.avoid, store),
      });
      providers.push({
        provide: AvoidCaptchaGenerator,
        useExisting: 'AVOID_GENERATOR',
      });
      exports.push(AvoidCaptchaGenerator);
    }

    // 语序选词验证码
    if (enabledTypes.includes('wordGroup')) {
      providers.push({
        provide: 'WORD_GROUP_GENERATOR',
        useFactory: () => new WordGroupCaptchaGenerator(options.wordGroup, store),
      });
      providers.push({
        provide: WordGroupCaptchaGenerator,
        useExisting: 'WORD_GROUP_GENERATOR',
      });
      exports.push(WordGroupCaptchaGenerator);
    }

    // 图标点选验证码
    if (enabledTypes.includes('iconClick')) {
      providers.push({
        provide: 'ICON_CLICK_GENERATOR',
        useFactory: () => new IconClickCaptchaGenerator(options.iconClick, store),
      });
      providers.push({
        provide: IconClickCaptchaGenerator,
        useExisting: 'ICON_CLICK_GENERATOR',
      });
      exports.push(IconClickCaptchaGenerator);
    }

    // CaptchaService
    providers.push({
      provide: CaptchaService,
      useFactory: (
        slider?: SliderCaptchaGenerator,
        textClick?: TextClickCaptchaGenerator,
        avoid?: AvoidCaptchaGenerator,
        wordGroup?: WordGroupCaptchaGenerator,
        iconClick?: IconClickCaptchaGenerator,
      ) => new CaptchaService(slider, textClick, avoid, wordGroup, iconClick),
      inject: [
        { token: SliderCaptchaGenerator, optional: true },
        { token: 'TEXT_CLICK_GENERATOR', optional: true },
        { token: 'AVOID_GENERATOR', optional: true },
        { token: 'WORD_GROUP_GENERATOR', optional: true },
        { token: 'ICON_CLICK_GENERATOR', optional: true },
      ],
    });

    return {
      module: CaptchaModule,
      providers,
      exports,
    };
  }

  /**
   * 异步注册（支持依赖注入）
   * @example
   * CaptchaModule.registerAsync({
   *   imports: [PrismaModule],
   *   useFactory: (prisma: PrismaService) => ({
   *     types: ['slider', 'textClick'],
   *     store: createPrismaCaptchaStore(prisma),
   *   }),
   *   inject: [PrismaService],
   * })
   */
  static registerAsync(options: {
    imports?: any[];
    useFactory: (...args: any[]) => Promise<CaptchaModuleOptions> | CaptchaModuleOptions;
    inject?: any[];
  }): DynamicModule {
    const optionsProvider: Provider = {
      provide: CAPTCHA_OPTIONS,
      useFactory: options.useFactory,
      inject: options.inject || [],
    };

    const storeProvider: Provider = {
      provide: CAPTCHA_STORE,
      useFactory: (opts: CaptchaModuleOptions) => opts.store ?? new MemoryCaptchaStore(),
      inject: [CAPTCHA_OPTIONS],
    };

    // 生成器 providers
    const sliderProvider: Provider = {
      provide: SliderCaptchaGenerator,
      useFactory: (opts: CaptchaModuleOptions, store: CaptchaStore) => {
        const types = opts.types ?? ['slider'];
        if (!types.includes('slider')) return undefined;
        return new SliderCaptchaGenerator(opts.slider, store);
      },
      inject: [CAPTCHA_OPTIONS, CAPTCHA_STORE],
    };

    const textClickProvider: Provider = {
      provide: 'TEXT_CLICK_GENERATOR',
      useFactory: (opts: CaptchaModuleOptions, store: CaptchaStore) => {
        const types = opts.types ?? ['slider'];
        if (!types.includes('textClick')) return undefined;
        return new TextClickCaptchaGenerator(opts.textClick, store);
      },
      inject: [CAPTCHA_OPTIONS, CAPTCHA_STORE],
    };

    const avoidProvider: Provider = {
      provide: 'AVOID_GENERATOR',
      useFactory: (opts: CaptchaModuleOptions, store: CaptchaStore) => {
        const types = opts.types ?? ['slider'];
        if (!types.includes('avoid')) return undefined;
        return new AvoidCaptchaGenerator(opts.avoid, store);
      },
      inject: [CAPTCHA_OPTIONS, CAPTCHA_STORE],
    };

    const wordGroupProvider: Provider = {
      provide: 'WORD_GROUP_GENERATOR',
      useFactory: (opts: CaptchaModuleOptions, store: CaptchaStore) => {
        const types = opts.types ?? ['slider'];
        if (!types.includes('wordGroup')) return undefined;
        return new WordGroupCaptchaGenerator(opts.wordGroup, store);
      },
      inject: [CAPTCHA_OPTIONS, CAPTCHA_STORE],
    };

    const iconClickProvider: Provider = {
      provide: 'ICON_CLICK_GENERATOR',
      useFactory: (opts: CaptchaModuleOptions, store: CaptchaStore) => {
        const types = opts.types ?? ['slider'];
        if (!types.includes('iconClick')) return undefined;
        return new IconClickCaptchaGenerator(opts.iconClick, store);
      },
      inject: [CAPTCHA_OPTIONS, CAPTCHA_STORE],
    };

    const serviceProvider: Provider = {
      provide: CaptchaService,
      useFactory: (
        slider?: SliderCaptchaGenerator,
        textClick?: TextClickCaptchaGenerator,
        avoid?: AvoidCaptchaGenerator,
        wordGroup?: WordGroupCaptchaGenerator,
        iconClick?: IconClickCaptchaGenerator,
      ) => new CaptchaService(slider, textClick, avoid, wordGroup, iconClick),
      inject: [
        { token: SliderCaptchaGenerator, optional: true },
        { token: 'TEXT_CLICK_GENERATOR', optional: true },
        { token: 'AVOID_GENERATOR', optional: true },
        { token: 'WORD_GROUP_GENERATOR', optional: true },
        { token: 'ICON_CLICK_GENERATOR', optional: true },
      ],
    };

    return {
      module: CaptchaModule,
      imports: options.imports || [],
      providers: [
        optionsProvider,
        storeProvider,
        sliderProvider,
        textClickProvider,
        avoidProvider,
        wordGroupProvider,
        iconClickProvider,
        serviceProvider,
      ],
      exports: [CaptchaService],
    };
  }
}
