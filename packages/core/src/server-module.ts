/**
 * 后端产品包协议
 *
 * 每个产品包的 server/index.ts 通过 defineServerModule() 导出标准结构，
 * 由 ProductModuleLoader 在启动时自动加载。
 */

/** NestJS 类类型（避免直接依赖 @nestjs/common） */
// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface Type<T = any> extends Function {
  new (...args: any[]): T;
}

/**
 * 生命周期钩子上下文
 */
export interface HookContext {
  /** Prisma 实例 */
  prisma: any;
  /** 日志 */
  logger: { log: (...args: any[]) => void; error: (...args: any[]) => void; warn: (...args: any[]) => void };
}

/**
 * 产品包后端模块定义
 */
export interface ProductServerModule {
  /** 模块唯一名称 */
  name: string;
  /** 模块版本 */
  version?: string;
  /** 模块描述 */
  description?: string;
  /** NestJS Module 类 */
  module: Type<any>;
  /** 配置 schema（用于校验用户传入的配置） */
  configSchema?: Record<string, any>;
  /** Prisma schema 片段路径（相对于包根目录） */
  prismaSchema?: string;
  /** 模块依赖（依赖的其他产品包名称） */
  dependencies?: string[];
  /** 提供的 DI Token（供其他模块使用） */
  provides?: symbol[];
  /** 需要的 DI Token（由其他模块提供） */
  requires?: symbol[];
  /** 生命周期钩子 */
  hooks?: {
    /** 安装后执行 */
    onInstall?: (context: HookContext) => Promise<void>;
    /** 启用时执行 */
    onEnable?: (context: HookContext) => Promise<void>;
    /** 禁用时执行 */
    onDisable?: (context: HookContext) => Promise<void>;
    /** 卸载前执行 */
    onUninstall?: (context: HookContext) => Promise<void>;
    /** 升级时执行 */
    onUpgrade?: (context: HookContext & { fromVersion: string }) => Promise<void>;
    /** 应用启动时执行 */
    onBoot?: (context: HookContext) => Promise<void>;
  };
}

/**
 * 产品配置（后端）
 */
export interface ProductServerConfig {
  /** 启用的后端模块列表 */
  modules: ProductServerModule[];
  /** 模块级配置覆盖 */
  config?: Record<string, Record<string, any>>;
}

/**
 * 定义后端产品包模块
 *
 * @example
 * ```ts
 * export default defineServerModule({
 *   name: 'user',
 *   module: UserServerModule,
 *   prismaSchema: '../prisma/schema.prisma',
 *   provides: [USER_SERVICE],
 * });
 * ```
 */
export function defineServerModule(def: ProductServerModule): ProductServerModule {
  return def;
}

/**
 * 定义后端产品配置
 */
export function defineServerConfig(config: ProductServerConfig): ProductServerConfig {
  return config;
}
