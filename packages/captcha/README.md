# @product/captcha

验证码组件库 - 支持多种验证方式，前后端通用。

## 特性

- 🎯 **多种验证方式** - 滑块拼图 / 文字点选 / 躲避障碍 / 语序选词 / 图标点选
- 🖼️ **丰富的背景** - 自动获取随机图片，备用本地渐变
- 🔌 **开箱即用** - NestJS 模块 + Vue 组件
- 💾 **灵活存储** - 内存存储 / Prisma 存储 / 自定义存储
- 🎨 **三种展示模式** - 触发式 / 嵌入式 / 弹出式

## 安装

```bash
pnpm add @product/captcha
```

## NestJS 使用

### 基础用法（仅滑块验证码）

```typescript
import { Module } from '@nestjs/common';
import { CaptchaModule } from '@product/captcha/server';

@Module({
  imports: [
    // 默认只启用滑块验证码
    CaptchaModule.register(),
  ],
})
export class AppModule {}
```

### 启用多种验证码类型

```typescript
import { Module } from '@nestjs/common';
import { CaptchaModule } from '@product/captcha/server';

@Module({
  imports: [
    CaptchaModule.register({
      // 启用多种验证码类型
      types: ['slider', 'textClick', 'avoid', 'wordGroup', 'iconClick'],
      // 各类型配置（可选）
      slider: { tolerance: 5 },
      textClick: { charCount: 3 },
      iconClick: { iconCount: 4 },
    }),
  ],
})
export class AppModule {}
```

### 使用 Prisma 存储

```typescript
import { Module } from '@nestjs/common';
import { CaptchaModule, createPrismaCaptchaStore } from '@product/captcha/server';
import { PrismaService } from './prisma.service';

@Module({
  imports: [
    CaptchaModule.registerAsync({
      useFactory: (prisma: PrismaService) => ({
        types: ['slider', 'textClick'],
        store: createPrismaCaptchaStore(prisma),
      }),
      inject: [PrismaService],
    }),
  ],
})
export class AppModule {}
```

### 在 Controller 中使用

```typescript
import { Controller, Get, Post, Body, Ip, Query } from '@nestjs/common';
import { CaptchaService } from '@product/captcha/server';

@Controller('auth')
export class AuthController {
  constructor(private readonly captcha: CaptchaService) {}

  // 滑块验证码
  @Get('captcha/slider')
  async getSliderCaptcha(@Ip() ip: string) {
    return this.captcha.generateSlider(ip);
  }

  @Post('captcha/slider/verify')
  async verifySlider(@Body() dto: { token: string; x: number }) {
    const result = await this.captcha.verifySlider(dto.token, dto.x);
    return { valid: result.valid };
  }

  // 文字点选验证码
  @Get('captcha/text-click')
  async getTextClickCaptcha(@Ip() ip: string) {
    return this.captcha.generateTextClick(ip);
  }

  @Post('captcha/text-click/verify')
  async verifyTextClick(@Body() dto: { token: string; clicks: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyTextClick(dto.token, dto.clicks);
    return { valid: result.valid };
  }

  // 躲避障碍验证码
  @Get('captcha/avoid')
  async getAvoidCaptcha(@Ip() ip: string) {
    return this.captcha.generateAvoid(ip);
  }

  @Post('captcha/avoid/verify')
  async verifyAvoid(@Body() dto: { token: string; path: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyAvoid(dto.token, dto.path);
    return { valid: result.valid };
  }

  // 语序选词验证码
  @Get('captcha/word-group')
  async getWordGroupCaptcha(@Ip() ip: string) {
    return this.captcha.generateWordGroup(ip);
  }

  @Post('captcha/word-group/verify')
  async verifyWordGroup(@Body() dto: { token: string; clicks: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyWordGroup(dto.token, dto.clicks);
    return { valid: result.valid };
  }

  // 图标点选验证码
  @Get('captcha/icon-click')
  async getIconClickCaptcha(@Ip() ip: string) {
    return this.captcha.generateIconClick(ip);
  }

  @Post('captcha/icon-click/verify')
  async verifyIconClick(@Body() dto: { token: string; clicks: Array<{ x: number; y: number }> }) {
    const result = await this.captcha.verifyIconClick(dto.token, dto.clicks);
    return { valid: result.valid };
  }
}
```

## Vue 使用

### 使用 UnifiedCaptcha 支持多种验证码类型

```vue
<template>
  <UnifiedCaptcha
    v-model="captchaToken"
    captcha-type="textClick"
    :fetch-text-click-captcha="fetchTextClickCaptcha"
    :verify-text-click-captcha="verifyTextClickCaptcha"
    @verified="onVerified"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { UnifiedCaptcha, type TextClickCaptchaData } from '@product/captcha/vue';
import '@product/captcha/style.css';

const captchaToken = ref('');

// 文字点选验证码
async function fetchTextClickCaptcha(): Promise<TextClickCaptchaData> {
  return fetch('/api/auth/captcha/text-click').then(r => r.json());
}

async function verifyTextClickCaptcha(token: string, clicks: Array<{ x: number; y: number }>) {
  return fetch('/api/auth/captcha/text-click/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token, clicks }),
  }).then(r => r.json());
}

function onVerified(token: string) {
  console.log('验证通过:', token);
}
</script>
```

### 支持的验证码类型

```vue
<!-- 滑块拼图验证码 -->
<UnifiedCaptcha
  captcha-type="slider"
  :fetch-slider-captcha="fetchSliderCaptcha"
  :verify-slider-captcha="verifySliderCaptcha"
/>

<!-- 文字点选验证码 -->
<UnifiedCaptcha
  captcha-type="textClick"
  :fetch-text-click-captcha="fetchTextClickCaptcha"
  :verify-text-click-captcha="verifyTextClickCaptcha"
/>

<!-- 躲避障碍验证码 -->
<UnifiedCaptcha
  captcha-type="avoid"
  :fetch-avoid-captcha="fetchAvoidCaptcha"
  :verify-avoid-captcha="verifyAvoidCaptcha"
/>

<!-- 语序选词验证码 -->
<UnifiedCaptcha
  captcha-type="wordGroup"
  :fetch-word-group-captcha="fetchWordGroupCaptcha"
  :verify-word-group-captcha="verifyWordGroupCaptcha"
/>

<!-- 图标点选验证码 -->
<UnifiedCaptcha
  captcha-type="iconClick"
  :fetch-icon-click-captcha="fetchIconClickCaptcha"
  :verify-icon-click-captcha="verifyIconClickCaptcha"
/>
```

### 三种展示模式（仅滑块验证码支持）

```vue
<!-- 触发式 - 鼠标移入后显示验证组件 -->
<CaptchaField mode="trigger" ... />

<!-- 嵌入式 - 直接显示在页面中 -->
<CaptchaField mode="embed" ... />

<!-- 弹出式 - 点击后弹窗显示 -->
<CaptchaField mode="popup" ... />
```

## 配置选项

### SliderCaptchaConfig (滑块拼图)

```typescript
interface SliderCaptchaConfig {
  bgWidth?: number;      // 背景宽度，默认 320
  bgHeight?: number;     // 背景高度，默认 160
  pieceSize?: number;    // 拼图块大小，默认 42
  radius?: number;       // 拼图凸起半径，默认 9
  tolerance?: number;    // 验证容差，默认 5
  expiresIn?: number;    // 过期时间(ms)，默认 5分钟
}
```

### TextClickCaptchaConfig (文字点选)

```typescript
interface TextClickCaptchaConfig {
  bgWidth?: number;      // 背景宽度，默认 320
  bgHeight?: number;     // 背景高度，默认 160
  charCount?: number;    // 需要点击的文字数量，默认 3
  tolerance?: number;    // 点击容差，默认 20
  expiresIn?: number;    // 过期时间(ms)，默认 5分钟
}
```

### AvoidCaptchaConfig (躲避障碍)

```typescript
interface AvoidCaptchaConfig {
  bgWidth?: number;       // 背景宽度，默认 320
  bgHeight?: number;      // 背景高度，默认 160
  obstacleCount?: number; // 障碍物数量，默认 5
  expiresIn?: number;     // 过期时间(ms)，默认 5分钟
}
```

### WordGroupCaptchaConfig (语序选词)

```typescript
interface WordGroupCaptchaConfig {
  bgWidth?: number;      // 背景宽度，默认 320
  bgHeight?: number;     // 背景高度，默认 160
  tolerance?: number;    // 点击容差，默认 25
  expiresIn?: number;    // 过期时间(ms)，默认 5分钟
}
```

### IconClickCaptchaConfig (图标点选)

```typescript
interface IconClickCaptchaConfig {
  bgWidth?: number;      // 背景宽度，默认 320
  bgHeight?: number;     // 背景高度，默认 160
  iconCount?: number;    // 需要点击的图标数量，默认 4
  tolerance?: number;    // 点击容差，默认 20
  expiresIn?: number;    // 过期时间(ms)，默认 5分钟
}
```

## 自定义存储

实现 `CaptchaStore` 接口：

```typescript
interface CaptchaStore {
  save(token: string, data: CaptchaStoreData, expiresAt: Date): Promise<void>;
  get(token: string): Promise<CaptchaStoreData | null>;
  markVerified(token: string): Promise<void>;
  delete(token: string): Promise<void>;
  cleanup(): Promise<number>;
}
```

## Prisma Schema

如果使用 Prisma 存储，需要添加以下模型：

```prisma
model Captcha {
  id        String   @id @default(cuid())
  token     String   @unique
  type      String
  answer    String
  ip        String?
  verified  Boolean  @default(false)
  expiresAt DateTime
  createdAt DateTime @default(now())
}
```
