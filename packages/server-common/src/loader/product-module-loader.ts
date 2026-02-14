import { Module, DynamicModule, Logger, OnApplicationBootstrap, Inject, Optional } from '@nestjs/common';
import type { ProductServerConfig, ProductServerModule } from '@product/core';
import { PrismaService } from '../prisma/prisma.service';

/**
 * 按 dependencies 排序模块（拓扑排序）
 */
function resolveDependencyOrder(modules: ProductServerModule[]): ProductServerModule[] {
  const moduleMap = new Map(modules.map(m => [m.name, m]));
  const sorted: ProductServerModule[] = [];
  const visited = new Set<string>();
  const visiting = new Set<string>();

  function visit(mod: ProductServerModule) {
    if (visited.has(mod.name)) return;
    if (visiting.has(mod.name)) {
      throw new Error(`Circular dependency detected: ${mod.name}`);
    }

    visiting.add(mod.name);

    for (const dep of mod.dependencies || []) {
      const depMod = moduleMap.get(dep);
      if (depMod) {
        visit(depMod);
      }
      // 如果依赖的模块不在列表中，不报错（可能是可选依赖）
    }

    visiting.delete(mod.name);
    visited.add(mod.name);
    sorted.push(mod);
  }

  for (const mod of modules) {
    visit(mod);
  }

  return sorted;
}

/**
 * 验证模块间的 Token 依赖
 */
function validateTokenDependencies(modules: ProductServerModule[]): void {
  const logger = new Logger('ProductModuleLoader');
  const allProvided = new Set<symbol>();

  for (const mod of modules) {
    for (const token of mod.provides || []) {
      allProvided.add(token);
    }
  }

  for (const mod of modules) {
    for (const token of mod.requires || []) {
      if (!allProvided.has(token)) {
        logger.warn(
          `Module "${mod.name}" requires token ${String(token)} but no module provides it. ` +
          `This may cause runtime injection errors.`,
        );
      }
    }
  }
}

/**
 * 产品包模块加载器
 *
 * 在 app.module.ts 中使用：
 * ```ts
 * @Module({
 *   imports: [
 *     ServerCommonModule,
 *     ProductModuleLoader.forRoot(productConfig),
 *   ],
 * })
 * export class AppModule {}
 * ```
 */
/** 保存已排序的模块列表供 onBoot 使用 */
const PRODUCT_MODULES = Symbol('PRODUCT_MODULES');

@Module({})
export class ProductModuleLoader implements OnApplicationBootstrap {
  private readonly logger = new Logger('ProductModuleLoader');

  constructor(
    @Inject(PRODUCT_MODULES) private readonly modules: ProductServerModule[],
    @Optional() private readonly prisma: PrismaService | null,
  ) {}

  static forRoot(config: ProductServerConfig): DynamicModule {
    const logger = new Logger('ProductModuleLoader');

    // 1. 按依赖排序
    const sorted = resolveDependencyOrder(config.modules);

    // 2. 验证 Token 依赖
    validateTokenDependencies(sorted);

    // 3. 日志
    logger.log(`Loading ${sorted.length} product modules: ${sorted.map(m => m.name).join(', ')}`);

    return {
      module: ProductModuleLoader,
      imports: sorted.map(m => m.module),
      providers: [
        { provide: PRODUCT_MODULES, useValue: sorted },
      ],
      exports: sorted.map(m => m.module),
      global: true,
    };
  }

  async onApplicationBootstrap() {
    for (const mod of this.modules) {
      if (mod.hooks?.onBoot) {
        this.logger.log(`Running onBoot hook for module "${mod.name}"...`);
        try {
          await mod.hooks.onBoot({
            prisma: this.prisma,
            logger: this.logger,
          });
        } catch (err: any) {
          this.logger.error(`onBoot hook failed for module "${mod.name}": ${err.message}`);
        }
      }
    }
  }
}
