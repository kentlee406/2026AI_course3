import { readFileSync } from 'node:fs';
import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import productsRouter from './routes/products.js';
import couponsRouter from './routes/coupons.js';
import ordersRouter from './routes/orders.js';
import ecpayRouter from './routes/ecpay.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

// openapi.json 由 `pnpm openapi:generate` 產生（見 src/openapi/），此處僅讀取既有檔案掛 Swagger UI
const openapiDocument = JSON.parse(
  readFileSync(new URL('../openapi.json', import.meta.url), 'utf-8')
);

// app.ts 只建立並 export app：不 listen、不啟動背景任務（見 AGENTS.md）
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/coupons', couponsRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/ecpay', ecpayRouter);

// API 文件：/api-docs 為 Swagger UI，/openapi.json 為原始文件（供 frontend 或其他工具串接）
app.get('/openapi.json', (req, res) => {
  res.json(openapiDocument);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
