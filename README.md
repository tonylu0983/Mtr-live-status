# 港鐵實時到站 · HK MTR Live Status PWA

專為香港手機用戶設計嘅港鐵實時到站 Progressive Web App（PWA），直接串接香港特別行政區政府「資料一線通」港鐵官方實時 API（`rt.data.gov.hk`）。

## 主要功能

- **手機實時 GPS 定位**：支援單次定位及持續實時追蹤（`watchPosition`），以 Haversine 公式計算距離及步行時間，自動依最近車站排序全港 10 條重鐵路綫共 98 個車站。
- **收藏車站**：使用 `localStorage` 儲存，頂部常駐快速切換列，支援「自訂順序」或「依 GPS 距離」排序。
- **官方實時班次**：直接串接 `rt.data.gov.hk/v1/transport/mtr/getSchedule.php`，轉綫站（如金鐘、旺角、九龍塘、南昌、大圍等）同屏顯示所有路綫班次，並支援月台編號、延誤提示、特別列車服務通知、東鐵綫「經馬場（RAC）」標示與到達／開出提示，每 15 秒自動更新。
- **雙語與主題**：支援繁體中文／English 即時切換、淺色／深色主題切換。
- **路綫圖瀏覽與即時搜尋**：10 條重鐵路綫互動路綫圖（含轉綫提示）及支援中英文／3 位車站代碼嘅即時搜尋。
- **完整 PWA 支援**：包含 `manifest.webmanifest`、Service Worker 離線外殼快取、高解像度主畫面圖示及 iOS Safari「加入主畫面」引導提示。

## 線上使用

- **GitHub Pages HTTPS 網址**：https://tonylu0983.github.io/Mtr-live-status/
