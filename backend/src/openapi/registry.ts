import { OpenAPIRegistry } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  AuthResultSchema,
  CheckoutResultSchema,
  CouponPreviewRequestSchema,
  CouponPreviewResultSchema,
  CreateOrderRequestSchema,
  GenericErrorSchema,
  HealthResultSchema,
  LoginRequestSchema,
  OrderSchema,
  ProductSchema,
  RegisterRequestSchema,
  successEnvelope,
} from './schemas.js';

export const registry = new OpenAPIRegistry();

const bearerAuth = registry.registerComponent('securitySchemes', 'bearerAuth', {
  type: 'http',
  scheme: 'bearer',
  bearerFormat: 'JWT',
});

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: GenericErrorSchema } },
});

// ---------- Health ----------

registry.registerPath({
  method: 'get',
  path: '/api/health',
  tags: ['Health'],
  summary: '健康檢查（CI wait-on 用）',
  responses: {
    200: {
      description: '服務正常',
      content: { 'application/json': { schema: successEnvelope(HealthResultSchema, 'HealthResponse') } },
    },
  },
});

// ---------- Auth ----------

registry.registerPath({
  method: 'post',
  path: '/api/auth/register',
  tags: ['Auth'],
  summary: '註冊新會員',
  request: {
    body: { content: { 'application/json': { schema: RegisterRequestSchema } } },
  },
  responses: {
    201: {
      description: '註冊成功',
      content: { 'application/json': { schema: successEnvelope(AuthResultSchema, 'RegisterResponse') } },
    },
    400: errorResponse('欄位驗證失敗（VALIDATION_ERROR）'),
    409: errorResponse('Email 已被註冊（EMAIL_TAKEN）'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/auth/login',
  tags: ['Auth'],
  summary: '會員登入',
  request: {
    body: { content: { 'application/json': { schema: LoginRequestSchema } } },
  },
  responses: {
    200: {
      description: '登入成功',
      content: { 'application/json': { schema: successEnvelope(AuthResultSchema, 'LoginResponse') } },
    },
    401: errorResponse('帳號或密碼錯誤（INVALID_CREDENTIALS）'),
  },
});

// ---------- Products ----------

registry.registerPath({
  method: 'get',
  path: '/api/products',
  tags: ['Products'],
  summary: '取得商品列表',
  responses: {
    200: {
      description: '商品列表',
      content: {
        'application/json': { schema: successEnvelope(z.array(ProductSchema), 'ProductListResponse') },
      },
    },
  },
});

// ---------- Coupons ----------

registry.registerPath({
  method: 'post',
  path: '/api/coupons/preview',
  tags: ['Coupons'],
  summary: '優惠券金額試算（與建立訂單共用同一計算邏輯）',
  request: {
    body: { content: { 'application/json': { schema: CouponPreviewRequestSchema } } },
  },
  responses: {
    200: {
      description: '試算結果',
      content: {
        'application/json': { schema: successEnvelope(CouponPreviewResultSchema, 'CouponPreviewResponse') },
      },
    },
    400: errorResponse('items 格式不正確，或未達優惠券最低消費金額（COUPON_MIN_SPEND_NOT_MET）'),
    404: errorResponse('商品或優惠券不存在（PRODUCT_NOT_FOUND / COUPON_NOT_FOUND）'),
  },
});

// ---------- Orders ----------

registry.registerPath({
  method: 'post',
  path: '/api/orders',
  tags: ['Orders'],
  summary: '建立訂單（扣庫存＋建 pending 通知，需登入）',
  security: [{ [bearerAuth.name]: [] }],
  request: {
    body: { content: { 'application/json': { schema: CreateOrderRequestSchema } } },
  },
  responses: {
    201: {
      description: '訂單建立成功',
      content: { 'application/json': { schema: successEnvelope(OrderSchema, 'CreateOrderResponse') } },
    },
    400: errorResponse('items 格式不正確'),
    401: errorResponse('未登入（UNAUTHORIZED）'),
    404: errorResponse('商品或優惠券不存在'),
    409: errorResponse('庫存不足（INSUFFICIENT_STOCK）'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/orders/{id}',
  tags: ['Orders'],
  summary: '取得訂單詳情（僅本人，需登入）',
  security: [{ [bearerAuth.name]: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: '1' }) }),
  },
  responses: {
    200: {
      description: '訂單詳情',
      content: { 'application/json': { schema: successEnvelope(OrderSchema, 'GetOrderResponse') } },
    },
    401: errorResponse('未登入（UNAUTHORIZED）'),
    404: errorResponse('訂單不存在（ORDER_NOT_FOUND）'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/orders/{id}/checkout',
  tags: ['Orders'],
  summary: '產生綠界付款表單 HTML（每次重新產生 merchant_trade_no，需登入）',
  security: [{ [bearerAuth.name]: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: '1' }) }),
  },
  responses: {
    200: {
      description: '綠界自動送出表單',
      content: { 'application/json': { schema: successEnvelope(CheckoutResultSchema, 'CheckoutResponse') } },
    },
    401: errorResponse('未登入（UNAUTHORIZED）'),
    404: errorResponse('訂單不存在'),
    409: errorResponse('訂單狀態不可付款（ORDER_NOT_PAYABLE）'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/orders/{id}/check-payment',
  tags: ['Orders'],
  summary: '向綠界 QueryTradeInfo 查詢付款狀態（付款狀態唯一來源，需登入）',
  security: [{ [bearerAuth.name]: [] }],
  request: {
    params: z.object({ id: z.string().openapi({ example: '1' }) }),
  },
  responses: {
    200: {
      description: '目前訂單狀態（可能仍為 pending）',
      content: { 'application/json': { schema: successEnvelope(OrderSchema, 'CheckPaymentResponse') } },
    },
    401: errorResponse('未登入（UNAUTHORIZED）'),
    404: errorResponse('訂單不存在'),
    409: errorResponse('訂單尚未進行結帳（ORDER_NOT_PAYABLE）'),
  },
});

// ---------- ECPay callbacks ----------

registry.registerPath({
  method: 'post',
  path: '/api/ecpay/notify',
  tags: ['ECPay'],
  summary: '綠界 ReturnURL（server-to-server，本地開發打不到；僅驗 CheckMacValue，不寫 DB）',
  responses: {
    200: {
      description: '純文字回應（1|OK 或 0|CheckMacValueError）',
      content: { 'text/plain': { schema: z.string().openapi({ example: '1|OK' }) } },
    },
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/ecpay/result',
  tags: ['ECPay'],
  summary: '綠界 OrderResultURL（瀏覽器 form POST），只 302 redirect 回前端訂單頁，不寫 DB',
  responses: {
    302: { description: '轉址回前端訂單頁' },
  },
});
