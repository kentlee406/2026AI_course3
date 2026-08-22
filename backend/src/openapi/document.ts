import { OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
import { registry } from './registry.js';

/** 建立 OpenAPI 3.0 文件物件（給 generate 腳本寫檔、也給 app.ts 掛 Swagger UI 使用） */
export function buildOpenApiDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: '3.0.3',
    info: {
      title: '花漾商店 API',
      version: '1.0.0',
      description: '前後端分離電商測試教學範例的後端 API。契約詳見專案根目錄 AGENTS.md。',
    },
    servers: [{ url: process.env.BASE_URL ?? 'http://localhost:3001', description: '本機開發' }],
  });
}
