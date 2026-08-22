import { writeFileSync } from 'node:fs';
import path from 'node:path';
import SwaggerParser from '@apidevtools/swagger-parser';
import { buildOpenApiDocument } from './document.js';

/** 產生 backend/openapi.json，並用 swagger-parser 驗證文件正確性 */
async function main() {
  const document = buildOpenApiDocument();

  // 深拷貝一份給 swagger-parser 驗證（validate 會直接 dereference/修改傳入物件）
  await SwaggerParser.validate(JSON.parse(JSON.stringify(document)));

  const outPath = path.join(import.meta.dirname, '../../openapi.json');
  writeFileSync(outPath, JSON.stringify(document, null, 2) + '\n', 'utf-8');

  console.log(`OpenAPI 文件已驗證並寫入 ${outPath}`);
}

main().catch((err) => {
  console.error('OpenAPI 文件產生失敗：', err);
  process.exitCode = 1;
});
