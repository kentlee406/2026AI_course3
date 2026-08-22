import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

// 讓 zod schema 支援 .openapi() 附加 metadata（僅供文件產生使用，不影響路由的實際驗證邏輯）
extendZodWithOpenApi(z);

// ---------- 共用 envelope ----------

export function errorEnvelope(exampleCode: string, exampleMessage: string) {
  return z
    .object({
      error: z.object({
        code: z.string().openapi({ example: exampleCode }),
        message: z.string().openapi({ example: exampleMessage }),
      }),
    })
    .openapi(`Error_${exampleCode}`);
}

export const GenericErrorSchema = z
  .object({
    error: z.object({
      code: z.string().openapi({ example: 'VALIDATION_ERROR' }),
      message: z.string().openapi({ example: '請求格式不正確' }),
    }),
  })
  .openapi('GenericError');

// ---------- Auth ----------

export const UserSchema = z
  .object({
    id: z.number().int().openapi({ example: 1 }),
    email: z.email().openapi({ example: 'user@example.com' }),
    name: z.string().openapi({ example: '測試會員' }),
  })
  .openapi('User');

export const AuthResultSchema = z
  .object({
    token: z.string().openapi({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' }),
    user: UserSchema,
  })
  .openapi('AuthResult');

export const RegisterRequestSchema = z
  .object({
    email: z.email().openapi({ example: 'admin@example.com' }),
    password: z.string().min(8).openapi({ example: '12345678' }),
    name: z.string().min(1).openapi({ example: '管理員' }),
  })
  .openapi('RegisterRequest');

export const LoginRequestSchema = z
  .object({
    email: z.email().openapi({ example: 'admin@example.com' }),
    password: z.string().openapi({ example: '12345678' }),
  })
  .openapi('LoginRequest');

// ---------- Products ----------

export const ProductSchema = z
  .object({
    id: z.number().int().openapi({ example: 1 }),
    name: z.string().openapi({ example: '經典玫瑰花束' }),
    description: z.string().openapi({ example: '典雅紅玫瑰花束，傳遞浪漫心意' }),
    price: z.number().int().openapi({ example: 980 }),
    stock: z.number().int().openapi({ example: 50 }),
    createdAt: z.string().openapi({ example: '2026-01-01 00:00:00' }),
  })
  .openapi('Product');

// ---------- Coupons ----------

export const CartItemSchema = z
  .object({
    productId: z.number().int().openapi({ example: 1 }),
    quantity: z.number().int().positive().openapi({ example: 2 }),
  })
  .openapi('CartItem');

export const CouponPreviewRequestSchema = z
  .object({
    items: z.array(CartItemSchema).min(1),
    code: z.string().optional().openapi({ example: 'WELCOME10' }),
  })
  .openapi('CouponPreviewRequest');

export const CouponInfoSchema = z
  .object({
    code: z.string().openapi({ example: 'WELCOME10' }),
    percentOff: z.number().int().openapi({ example: 10 }),
  })
  .nullable()
  .openapi('CouponInfo');

export const CouponPreviewResultSchema = z
  .object({
    subtotal: z.number().int().openapi({ example: 1960 }),
    discount: z.number().int().openapi({ example: 196 }),
    total: z.number().int().openapi({ example: 1764 }),
    coupon: CouponInfoSchema,
  })
  .openapi('CouponPreviewResult');

// ---------- Orders ----------

export const OrderItemSchema = z
  .object({
    productId: z.number().int().openapi({ example: 1 }),
    name: z.string().openapi({ example: '經典玫瑰花束' }),
    quantity: z.number().int().openapi({ example: 2 }),
    unitPrice: z.number().int().openapi({ example: 980 }),
  })
  .openapi('OrderItem');

export const OrderSchema = z
  .object({
    id: z.number().int().openapi({ example: 1 }),
    userId: z.number().int().openapi({ example: 1 }),
    couponId: z.number().int().nullable().openapi({ example: null }),
    subtotal: z.number().int().openapi({ example: 1960 }),
    discount: z.number().int().openapi({ example: 196 }),
    total: z.number().int().openapi({ example: 1764 }),
    status: z.enum(['pending', 'paid', 'failed']).openapi({ example: 'pending' }),
    merchantTradeNo: z.string().nullable().openapi({ example: null }),
    createdAt: z.string().openapi({ example: '2026-01-01 00:00:00' }),
    paidAt: z.string().nullable().openapi({ example: null }),
    items: z.array(OrderItemSchema),
  })
  .openapi('Order');

export const CreateOrderRequestSchema = z
  .object({
    items: z.array(CartItemSchema).min(1),
    couponCode: z.string().optional().openapi({ example: 'WELCOME10' }),
  })
  .openapi('CreateOrderRequest');

export const CheckoutResultSchema = z
  .object({
    html: z.string().openapi({ example: '<form id="ecpay-form" ...>...</form>' }),
  })
  .openapi('CheckoutResult');

// ---------- Health ----------

export const HealthResultSchema = z
  .object({
    status: z.literal('ok').openapi({ example: 'ok' }),
  })
  .openapi('HealthResult');

/** 把任意 data schema 包成統一成功 envelope { data, message? } */
export function successEnvelope<T extends z.ZodTypeAny>(dataSchema: T, refName: string) {
  return z
    .object({
      data: dataSchema,
      message: z.string().optional().openapi({ example: '操作成功' }),
    })
    .openapi(refName);
}
