# Postman 測試文件 — 花漾商店 API

本目錄提供給人類閱讀的 Postman 測試文件，以及可直接匯入 Postman 執行的集合與環境檔。
API 契約與商業規則以專案根目錄 [AGENTS.md](../../AGENTS.md) 為準。

## 檔案

| 檔案 | 用途 |
| --- | --- |
| `ecommerce.postman_collection.json` | Postman 集合，可用 Import 匯入 Postman，或用 Collection Runner／Newman 執行 |
| `ecommerce.postman_environment.json` | 對應環境變數（baseUrl、測試帳號、動態變數） |
| `README.md` | 本文件 |

## 事前準備

1. 啟動後端：`cd backend && pnpm dev`（預設 `http://localhost:3001`）。
2. 在 Postman 依序 Import `ecommerce.postman_collection.json` 與 `ecommerce.postman_environment.json`，並在右上角選取「花漾商店 - Local」環境。
3. 若後端不是跑在預設 port，修改環境變數 `baseUrl`。

> 本專案 seed 資料只有一般會員 `user@example.com`，沒有內建的 admin／後台帳號。
> 集合的第一支請求「註冊管理員」會用環境變數 `adminEmail`（預設 `admin@example.com`）／`adminPassword`（預設 `12345678`）自動註冊；
> 若該帳號已存在（第二次以後執行）會收到 409，集合視為正常，不會中斷測試。

## 集合結構

依序有 5 個資料夾，**必須照順序執行**（後面的請求依賴前面請求寫入環境變數的 `token` / `orderId` 等）：

### 1. Health
- **健康檢查** `GET /api/health` — 不需登入，確認服務存活。

### 2. Auth
- **註冊管理員（可重複執行）** `POST /api/auth/register` — 201（首次）或 409（已存在）皆視為通過。
- **登入管理員** `POST /api/auth/login` — 取得本次執行要用的 JWT，寫入 `{{token}}` / `{{userId}}`。
- **登入失敗（密碼錯誤）** `POST /api/auth/login` — 反例測試，驗證錯誤密碼回 401 `INVALID_CREDENTIALS`。

### 3. Products
- **取得商品列表** `GET /api/products` — 不需登入。從回應中挑選庫存充足的商品寫入 `{{anyProductId}}` / `{{anyProductPrice}}`，並挑選最低單價商品寫入 `{{cheapestProductId}}` / `{{cheapestProductPrice}}`，供後續優惠券／訂單測試使用（避免寫死 seed 商品 id）。

### 4. Coupons
驗證 AGENTS.md 的折扣計算規則：`discount = min(floor(subtotal × percentOff / 100), maxDiscount)`，先算百分比、無條件捨去、再套折抵上限。

- **試算 - 無優惠券** — 確認未帶券時 `discount = 0`、`total = subtotal`。
- **試算 - 有效優惠券 WELCOME10** — 依規則在測試腳本中重算折扣，驗證後端算出的結果一致。
- **試算 - 不存在的優惠券代碼**（反例）— 回 404 `COUPON_NOT_FOUND`。
- **試算 - 未達優惠券低消門檻**（反例）— 用最低單價商品 x1（必定低於低消 1000）驗證回 400 `COUPON_MIN_SPEND_NOT_MET`。

### 5. Orders
- **建立訂單（含優惠券）** `POST /api/orders`（需登入）— 成功後訂單狀態為 `pending`，把 `{{orderId}}` 寫入環境變數。
- **建立訂單 - 庫存不足**（反例）`POST /api/orders` — 數量遠超庫存，驗證回 409 `INSUFFICIENT_STOCK`。
- **取得訂單詳情** `GET /api/orders/{{orderId}}`（需登入，僅本人）。
- **取得訂單詳情 - 未登入**（反例）— 不帶 JWT，驗證回 401 `UNAUTHORIZED`。
- **建立綠界付款表單** `POST /api/orders/{{orderId}}/checkout`（需登入）— 驗證回應內含綠界 `AioCheckOut` 自動送出表單。
- **查詢付款狀態** `POST /api/orders/{{orderId}}/check-payment`（需登入）— 會實際呼叫綠界 staging 的 `QueryTradeInfo`。因為 Runner 沒有真的在瀏覽器完成刷卡，預期狀態仍是 `pending`；若想測試「已付款」，需另外用瀏覽器走完 [根目錄 README](../../README.md) 的信用卡付款流程（測試卡 `4311-9522-2222-2222`）後再手動執行這支請求。

## 執行方式

### 方式一：Postman GUI（Collection Runner）
1. 開啟集合 → 右上角「Run」開啟 Collection Runner。
2. 選擇環境「花漾商店 - Local」，勾選全部請求，Iterations 設為 1。
3. 執行後確認所有請求皆為綠色（Pass）。

### 方式二：Newman（CLI，適合 CI 或無 GUI 環境）
```bash
npx newman run backend/postman/ecommerce.postman_collection.json \
  -e backend/postman/ecommerce.postman_environment.json
```

## 注意事項

- 重複執行會持續扣減 seed 商品庫存（每次成功建立訂單扣 2 件），若庫存耗盡「建立訂單」會改回 409，需要手動重新 seed（刪除 `backend/data/dev.sqlite` 後重啟後端）或改用 `DB_PATH=:memory:` 跑一次性的乾淨環境。
- 「查詢付款狀態」呼叫的是綠界正式的 staging 環境（非 mock），需要能連上外網。
