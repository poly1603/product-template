import type { CaptchaStore, CaptchaStoreData } from '../../types';

/**
 * Prisma 存储适配器
 * 
 * @example
 * import { PrismaClient } from '@prisma/client';
 * import { createPrismaCaptchaStore } from '@product/captcha/server';
 * 
 * const prisma = new PrismaClient();
 * const store = createPrismaCaptchaStore(prisma);
 */
export function createPrismaCaptchaStore(prisma: any): CaptchaStore {
  return {
    async save(token: string, data: CaptchaStoreData): Promise<void> {
      await prisma.captcha.create({
        data: {
          token,
          type: data.type,
          answer: data.answer,
          ip: data.ip,
          expiresAt: data.expiresAt,
        },
      });
    },

    async get(token: string): Promise<CaptchaStoreData | null> {
      const captcha = await prisma.captcha.findUnique({ where: { token } });
      if (!captcha) return null;

      return {
        type: captcha.type as CaptchaStoreData['type'],
        answer: captcha.answer,
        ip: captcha.ip ?? undefined,
        verified: captcha.verified,
        expiresAt: captcha.expiresAt,
      };
    },

    async markVerified(token: string): Promise<void> {
      await prisma.captcha.update({
        where: { token },
        data: { verified: true },
      });
    },

    async delete(token: string): Promise<void> {
      await prisma.captcha.delete({ where: { token } }).catch(() => {});
    },

    async cleanup(): Promise<number> {
      const result = await prisma.captcha.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
      return result.count;
    },
  };
}
