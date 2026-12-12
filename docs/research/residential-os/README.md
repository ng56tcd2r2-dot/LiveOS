# LiveOS 住宅作業系統研究

> The home should follow your life, not the other way around.

**建議先用三個模擬終端驗證一個問題：一人就寢、另一人仍在客廳時，誰有權改變哪盞燈？** 若還需要家人拿出手機把燈打開，這項自動化就沒有達到目的。

研究基準為 [65cf999](https://github.com/ng56tcd2r2-dot/LiveOS/commit/65cf999c9e47b0f6ce04daaef149161f80971f5f)，日期 2026-12-12。本文集是待審提案，未修改產品、部署服務、接入住宅或採購設備。所有人物、時間線及裝置代號均為合成案例。未指定住宅格局、既有設備、住戶習慣或網路能力。

## 閱讀路徑

| 文件 | 要決定的事 |
| --- | --- |
| [01 Residential OS Master Architecture](01-architecture.md) | 維持現況、集中於 Home Assistant、增設本地核心或分散自治的界線 |
| [02 Product Requirements Document](02-product.md) | 哪些日常摩擦必須減少，何時應保持安靜 |
| [03 Daily Life Scenario Map](03-scenarios.md) | 從起床到次日的三端行為，含共用、訪客、故障 |
| [04 State Model and Conflict Resolution Specification](04-state.md) | 誰持有狀態、如何辨別證據、何時拒絕動作 |
| [05 Device Integration Architecture](05-integration.md) | 哪些介面可以讀取、哪些可以控制、怎樣替換設備 |
| [06 Security and Failure Mode Analysis](06-security.md) | 權限上限、隱私、失效與復原順序 |
| [07 Three-Terminal Hardware Design Specification](07-terminals.md) | 實體操作、供電、通訊與維修 |
| [08 Technology Selection Matrix](08-selection.md) | 選擇理由、成本與淘汰條件 |
| [09 Implementation Roadmap](09-roadmap.md) | 先做哪些零支出實驗，在哪裡必須停下 |
| [10 Acceptance Criteria](10-acceptance.md) | 可重現測試、證據與否決條件 |

**建議方向**：保留個人 PWA，在其外評估一個住宅內的單一裁決者。三端各自處理顯示與近端操作，Home Assistant（HA）提供設備整合，牆壁開關、原廠遙控器和床頭鬧鐘不依賴核心。先在模擬中比較 HA 單獨實作與獨立裁決；若前者已達標，就不多養一套服務。

**如何判讀**：原始碼連結描述已存在的行為；官方資料界定技術能力。其他數字、時限、權重、角色及介面都是供試驗的提案，並非實測、認證、費用承諾或已採納的 ADR。需求 R、情境 S、失效 F、測試 T、階段 G 使用固定編號，可從驗收表反查。後續採納須另行審議 [既有決策](../../../DECISIONS.md) 與 [開發限制](../../../AGENTS.md)。

**本階段停止線**：新增支出為零。只交研究，沒有授權啟用計費、雲端、AI、連接個資、收集在宅紀錄或控制任何真實負載。缺現有資源時停在合成資料實驗。
