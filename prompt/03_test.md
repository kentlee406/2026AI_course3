# 前後端測試
1.Unit test + Integration test （後端）
- `codex/tests-unit-integration`：初始加入 test 的狀態
- `codex/admin-orders-auth-bug`：**明顯問題，但肉眼看不到**
    - 新增管理員訂單列表頁與訂單列表 API
    - 錯誤：API 只檢查是否登入，漏掉管理員權限
    - 結果：管理員畫面正常，但一般會員也能取得所有訂單
- `codex/admin-orders-auth-fixed`：
    - 修正錯誤

2.執行API／Contract Test確保系統之間的功能、資料格式與約定不會被意外破壞

3.E2E test
這一段是我們加入了結帳流程，但是在結帳流程中，我們忘記把地址加入進去了。那透過 E2E 的 test，我們會發現它在結帳的過程中是被打斷的。
- `codex/e2e-checkout`
- `codex/e2e-required-address-bug`