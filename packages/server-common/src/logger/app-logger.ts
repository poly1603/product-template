import { LoggerService, LogLevel } from '@nestjs/common';
import * as winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import * as path from 'path';

// ── 颜色常量 ──────────────────────────────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  gray: '\x1b[90m',
  bgRed: '\x1b[41m',
  bgYellow: '\x1b[43m',
};

const LEVEL_STYLES: Record<string, { badge: string; color: string }> = {
  error:   { badge: ` ${c.bgRed}${c.white}${c.bold} ERROR ${c.reset} `, color: c.red },
  warn:    { badge: ` ${c.bgYellow}${c.bold} WARN  ${c.reset} `, color: c.yellow },
  info:    { badge: ` ${c.green}  LOG  ${c.reset} `, color: c.green },
  debug:   { badge: ` ${c.magenta} DEBUG ${c.reset} `, color: c.magenta },
  verbose: { badge: ` ${c.cyan} VERB  ${c.reset} `, color: c.cyan },
};

export interface AppLoggerOptions {
  /** 日志目录，默认 process.cwd()/logs */
  logDir?: string;
  /** 是否启用文件日志，默认 true */
  fileEnabled?: boolean;
  /** 文件日志保留天数，默认 30 */
  maxDays?: string;
  /** 单文件大小上限，默认 20m */
  maxSize?: string;
  /** 控制台日志级别，默认 debug */
  consoleLevel?: string;
  /** 文件日志级别，默认 info */
  fileLevel?: string;
}

/**
 * 自定义 NestJS Logger — 基于 winston
 *
 * - 控制台：彩色格式化输出，不覆盖之前的日志行
 * - 文件：JSON 格式按日轮转，error 单独一个文件
 */
export class AppLogger implements LoggerService {
  private readonly winstonLogger: winston.Logger;

  constructor(options: AppLoggerOptions = {}) {
    const {
      logDir = path.join(process.cwd(), 'logs'),
      fileEnabled = true,
      maxDays = '30d',
      maxSize = '20m',
      consoleLevel = 'debug',
      fileLevel = 'info',
    } = options;

    const transports: winston.transport[] = [
      // ── 控制台 ──
      new winston.transports.Console({
        level: consoleLevel,
        format: winston.format.combine(
          winston.format.timestamp({ format: 'HH:mm:ss.SSS' }),
          winston.format.printf((info) => {
            const style = LEVEL_STYLES[info.level] || LEVEL_STYLES.info;
            const ts = `${c.gray}${info.timestamp}${c.reset}`;
            const ctx = info.context
              ? `${c.yellow}[${info.context}]${c.reset} `
              : '';
            const msg = `${style.color}${info.message}${c.reset}`;
            const stack = info.stack ? `\n${c.red}${info.stack}${c.reset}` : '';
            return `${ts}${style.badge}${ctx}${msg}${stack}`;
          }),
        ),
      }),
    ];

    if (fileEnabled) {
      // ── 全量日志文件（按日轮转） ──
      transports.push(
        new DailyRotateFile({
          level: fileLevel,
          dirname: logDir,
          filename: 'app-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          maxSize,
          maxFiles: maxDays,
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json(),
          ),
        }),
      );

      // ── 错误日志文件（单独） ──
      transports.push(
        new DailyRotateFile({
          level: 'error',
          dirname: logDir,
          filename: 'error-%DATE%.log',
          datePattern: 'YYYY-MM-DD',
          maxSize,
          maxFiles: maxDays,
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.json(),
          ),
        }),
      );
    }

    this.winstonLogger = winston.createLogger({
      levels: {
        error: 0,
        warn: 1,
        info: 2,
        debug: 3,
        verbose: 4,
      },
      transports,
    });
  }

  /** NestJS LoggerService 接口 */
  log(message: any, ...optionalParams: any[]) {
    const context = this.extractContext(optionalParams);
    this.winstonLogger.info(this.stringify(message), { context });
  }

  error(message: any, ...optionalParams: any[]) {
    const { context, stack } = this.extractErrorParams(optionalParams);
    this.winstonLogger.error(this.stringify(message), { context, stack });
  }

  warn(message: any, ...optionalParams: any[]) {
    const context = this.extractContext(optionalParams);
    this.winstonLogger.warn(this.stringify(message), { context });
  }

  debug?(message: any, ...optionalParams: any[]) {
    const context = this.extractContext(optionalParams);
    this.winstonLogger.debug(this.stringify(message), { context });
  }

  verbose?(message: any, ...optionalParams: any[]) {
    const context = this.extractContext(optionalParams);
    this.winstonLogger.verbose(this.stringify(message), { context });
  }

  /** 允许手动设置日志级别数组（NestJS 要求的可选方法） */
  setLogLevels?(levels: LogLevel[]) {
    // winston 使用自己的 level 体系，这里不做映射
  }

  /** 获取底层 winston 实例（高级用法） */
  getWinstonLogger(): winston.Logger {
    return this.winstonLogger;
  }

  // ── 内部工具 ──────────────────────────────────────────────────────────────

  private stringify(message: any): string {
    if (typeof message === 'string') return message;
    if (message instanceof Error) return message.message;
    try {
      return JSON.stringify(message);
    } catch {
      return String(message);
    }
  }

  /**
   * NestJS Logger 的 log/warn/debug/verbose 签名:
   *   log(message, context?)
   */
  private extractContext(params: any[]): string | undefined {
    if (params.length > 0 && typeof params[params.length - 1] === 'string') {
      return params[params.length - 1];
    }
    return undefined;
  }

  /**
   * NestJS Logger 的 error 签名:
   *   error(message, stackOrContext?)
   *   error(message, stack?, context?)
   */
  private extractErrorParams(params: any[]): { context?: string; stack?: string } {
    if (params.length === 0) return {};

    if (params.length === 1) {
      const val = params[0];
      if (typeof val === 'string') {
        // 如果包含换行或 " at "，视为 stack
        if (val.includes('\n') || val.includes(' at ')) {
          return { stack: val };
        }
        return { context: val };
      }
      return {};
    }

    // params.length >= 2
    return {
      stack: typeof params[0] === 'string' ? params[0] : undefined,
      context: typeof params[1] === 'string' ? params[1] : undefined,
    };
  }
}
