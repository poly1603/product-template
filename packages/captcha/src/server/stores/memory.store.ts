import type { CaptchaStore, CaptchaStoreData } from '../../types';

/**
 * 内存存储实现
 * 适用于单实例部署或开发环境
 */
export class MemoryCaptchaStore implements CaptchaStore {
  private store = new Map<string, CaptchaStoreData>();

  async save(token: string, data: CaptchaStoreData): Promise<void> {
    this.store.set(token, data);
  }

  async get(token: string): Promise<CaptchaStoreData | null> {
    const data = this.store.get(token);
    if (!data) return null;
    
    // 检查是否过期
    if (new Date() > data.expiresAt) {
      this.store.delete(token);
      return null;
    }
    
    return data;
  }

  async markVerified(token: string): Promise<void> {
    const data = this.store.get(token);
    if (data) {
      data.verified = true;
    }
  }

  async delete(token: string): Promise<void> {
    this.store.delete(token);
  }

  async cleanup(): Promise<number> {
    const now = new Date();
    let count = 0;
    
    for (const [token, data] of this.store.entries()) {
      if (now > data.expiresAt) {
        this.store.delete(token);
        count++;
      }
    }
    
    return count;
  }
}
