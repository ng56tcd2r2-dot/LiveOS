# 05 · Device Integration Architecture

[研究索引](README.md) · 下列介面為候選設計。現有 [Environment](../../../prototype/js/control.js) 只能接模擬器，不能改成直接送網路指令。

## 可替換的能力契約

核心對設備只認邏輯 ID。登錄表包含房間、設備群、能力、方向、型別、單位、精度、上下界、更新頻率、失效時間、證據等級、手動旁路、映射版、維護者與停止條件。未宣告一律不開放。對照表由管理端維護，面板不能傳實體地址、任意服務名稱或指令字串。

| 邏輯能力 | 標準資料與驗證 | 允許路徑與失效處理 |
| --- | --- | --- |
| desk.light.brightness | 整數 0–100%，off 與 unknown 分開；若底層為 0–255 則 round(p × 255 / 100)，回讀容差 1 百分點 | 首個低風險候選；要求支援調光及原廠控制回報，純開關不得模擬亮度 |
| room.climate | 溫度明列攝氏、精度、可設範圍及模式；設定點和實溫分列 | 先只讀；不繞過原廠保護與循環限制，衝突時維持設定 |
| room.cover | 端點宣告 0 的方向、行程與停止能力 | 方向未知、無現場監看或停止能力則只讀；不靠排程移動 |
| room.media | 播放狀態、輸出區、音量上限；不送節目名稱 | 只對明確輸出區；裝置切換立即失效，不自動播放 |
| room.clean / chores | 家務項目與機器狀態分離 | 勾選家務不啟動機器；清潔由原廠現場操作，狀態僅提示 |
| room.air | 量測項目、單位、時間、校驗狀態，例如 CO₂ ppm | 無校驗或過期標未知；不當作安全告警或自動開窗依據 |

轉接器提供 discover（候選清單）、snapshot（讀）、subscribe（回報）、apply（單一絕對值）、health（可用性）。模擬、影子比對、唯讀、有限寫入四種模式分離。前三種不具設備寫入權；不得只靠 UI 開關。禁止 toggle、無限重試、離線補送與未驗證批次。

## 資料流與時限

1. 面板使用本地 HTTPS 取得授權投影與游標，WSS 訂閱變化；新意圖依 [狀態契約](04-state.md) 提交。住宅服務獨立來源，身份與設備回應用 no-store，不進原 PWA service worker。舊端遇不相容主版本只讀。
2. HA 轉接器經本地驗證使用 [WebSocket API](https://developers.home-assistant.io/docs/api/websocket/)，先 subscribe_events 訂閱 state_changed 並暫存，再 get_states；只保留登錄項。快照與暫存衝突且無可靠先後時重新讀，期間禁止寫。避免假設 HA 提供全域連續事件序號。
3. 例：已核准桌燈 40%，轉接器查映射 v3，僅可送指定燈的 light.turn_on 與 brightness 102。指令 ID 對應該連線請求 ID，保留 context（若有）作關聯。call_service 成功只算 accepted；不能用改寫狀態資料代替控制。
4. 初始建議限制：意圖總有效期 5 秒，受理等待 2 秒，送出後觀察 5 秒。有效期限制送出，不取消已送動作。逾時查一次唯讀快照，仍不足標 unknown，停止該能力後續自動寫。若回報符合但無可靠因果，只顯示目前值，不宣稱由本次造成。
5. 連線心跳每 10 秒，連續三次缺失或明確斷線即停寫；立即斷線事件不等心跳。控制前需 30 秒內可信設備值或主動取得新鮮回讀，平台快照時間不可冒充設備樣本時間。唯讀重連採 1、2、4 秒至 60 秒上限加隨機延遲，恢復依序重驗身份、映射、快照、限制。

## 各傳輸層的責任

| 路徑 | 前提與用途 | 落地驗證與拒絕條件 |
| --- | --- | --- |
| [Matter](https://www.home-assistant.io/integrations/matter/) → HA Matter controller | 查明裝置走 Wi-Fi、乙太網路或 Thread；先確認平台實際暴露所需能力 | 檢查本地 IPv6、多播發現、配對與控制。分別測試初設、斷 WAN 操作、更新及重設，不能把支援標誌視為無雲保證 |
| [Thread](https://www.home-assistant.io/integrations/thread/) → [Border Router](https://openthread.io/guides/border-router) | 低功耗 IP 網狀網路，邊界路由器負責與 LAN 互通；不是 Matter 控制器 | 核對相同網路資料集、可達性與失去路由器後的狀態。缺路由器則跳過，非 Thread 的 Matter 不要求它 |
| Zigbee → [ZHA](https://www.home-assistant.io/integrations/zha/) | 獨立協調器與網路。盤點供電路由節點、遮蔽、2.4 GHz 干擾與電池端回報 | 核對型號、韌體、quirk、備份復原支援。協調器不共用於兩套堆疊，不能把 Zigbee 當 Thread |
| [ESPHome Native API](https://esphome.io/components/api/) → HA | 已有可維護微控制器時優先評估加密原生 API，近端按鍵邏輯留本機 | 模擬 API 與 [Wi-Fi](https://esphome.io/components/wifi/) 各自的 reboot_timeout，驗證長斷線不產生反覆重開或輸出；未驗證不承擔鬧鐘 |
| 選配 [MQTT](https://www.home-assistant.io/integrations/mqtt/) → HA | 僅既有節點需要時增設本地 broker。v1/room/node/state、availability 分開，僅允許本人節點發佈，無私人內容 | 初期僅遙測。retained 狀態必帶世代及時間，遺囑離線只是連線訊號。禁止 retained 指令；[MQTT 5 `4.3](https://docs.oasis-open.org/mqtt/mqtt/v5.0/os/mqtt-v5.0-os.html) 的 QoS 1 可能重複，不能代替去重與回讀 |

**Windows 例外**：Studio 不依賴旗艦 PC。若將來需要工作階段整合，使用登入者權限的可撤銷代理，主動連向本地核心，只回傳已同意的可用性，命名能力例如 media.pause。PC 鎖定、登出或失聯即拒絕，禁止傳任意命令、檔案路徑或畫面內容。[Microsoft 互動式服務](https://learn.microsoft.com/en-us/windows/win32/services/interactive-services) 說明 Session 0 限制，不能把系統服務當使用者桌面。

## 換機操作單

凍結該能力 → 記錄原本映射與手動方式 → 隔離舊設備 → 新設備唯讀觀察 → 核對物理房間、方向、單位及外部操作回報 → 提升映射版本並清空舊待送 → 經現場確認才開放。失敗回唯讀；回復舊設備亦須新版本與重新核對。任何一台設備只允許一條 LiveOS 寫入路徑，多個平台的別名指向同一邏輯 ID。
