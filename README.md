# SpeedUp

輕量級音檔速度控制 PWA 網頁應用，支援手機、平板快速操作。無需安裝，打開瀏覽器即可使用。

## 線上使用與下載

- **網頁 / PWA 版**：**https://ipaipa10108-creator.github.io/SpeedUp/**（免安裝，打開瀏覽器即可使用）
- **Android APK 版**：前往 **[GitHub Releases 最新版](https://github.com/ipaipa10108-creator/SpeedUp/releases/latest)** 下載 `SpeedUp-release.apk`（每次更新 `main` 分支時由 GitHub Actions 自動建置發布）

> **PWA 與 Android APK 差異**：兩者擁有完全一致的介面與功能；因行動瀏覽器系統限制，僅 **Android APK** 支援切換至手機**實體聽筒**播放，網頁／PWA 版點擊聽筒鍵時會改以調降音量作為替代模式。

## 功能特色

### 播放控制
- **速度調整**：0.25x ~ 4x，提供 9 個預設速度按鈕 + 滑桿微調
- **播放/暫停/停止**：直覺的大按鈕操作
- **聽筒 / 喇叭（擴音）切換**：中央播放控制列提供聽筒與喇叭（擴音）圖示按鈕；Android APK 版透過原生 `AudioManager` 切換手機實體聽筒與擴音，網頁／PWA 版則在瀏覽器不支援時改以低音量模式提示
- **進度條拖曳**：直接點擊或拖曳進度條跳轉
- **手動時間輸入**：輸入 分:秒.0.1秒 精確跳轉到指定位置
- **跳轉按鈕**：<< / >> 按鈕快速前進後退，可自訂間隔（1s~60s）
- **剩餘時間顯示**：播放時即時顯示依當前速度還需多久播完

### 標記系統
- **快速標記**：在播放中隨時新增時間點標記
- **浮動標記按鈕**：手機右下角 🔖 按鈕，隨時一鍵標記
- **自訂名稱**：為每個標記點命名
- **一鍵跳轉**：點擊標記時間或播放按鈕即可跳轉
- **匯出/匯入**：將標記匯出為 JSON 檔案，或從 JSON 匯入
- **刪除全部**：一鍵清除當前檔案所有標記
- **持久儲存**：標記自動保存在 localStorage，按檔案名稱分類

### 歷史記錄
- **自動記錄**：每次開啟的音檔自動加入歷史
- **快速載入**：點擊歷史項目即可從快取重新開啟相同檔案（無對話框）
- **IndexedDB 快取**：最近 5 筆音檔自動快取，點擊即播
- **釘選功能**：📌 釘選音檔永久保留，不計入 5 筆限制
- **單筆刪除**：可刪除單筆歷史記錄
- **全部清除**：一鍵清除所有歷史
- **最多 20 筆**：保留最近 20 筆記錄

### 格式轉換
- **MP3 編碼**：使用 lamejs 純 JS 編碼，無需後端
- **WAV 編碼**：內建 PCM 編碼器，即時轉換
- **進度顯示**：轉換過程顯示進度百分比

### AI 語音助手（點擊右上角設定齒輪啟用）
- **多主流 AI 服務商**：可個別填入 **Gemini、OpenAI、Claude、OpenRouter** API Key（僅儲存於本機 `localStorage`）
- **Free Tier 免費模型篩選**：Gemini 與 OpenRouter 提供「只列出免費方案模型」核取方塊，並支援線上即時重新整理模型清單
- **Prompt 助手管理**：內建 4 組預設助手（預設語音助手、通話重點助手、會議紀要助手、學習筆記助手），並支援自由新增、編輯與刪除自訂 Prompt 助手
- **三大核心功能**：載入音檔後於 AI 卡片顯示目前服務商與模型（如 `Gemini · gemini-3.5-flash-lite`），一鍵執行 **顯示逐字稿**、**重點列點摘要** 與 **對話詢問**
- **連續追問與一鍵複製／分享**：產生逐字稿或摘要後可直接輸入問題進行多輪追問，每則回覆與完整對話皆支援一鍵複製或透過系統分享（Android APK 使用原生分享選單）
- **綁定音檔歷史記錄與備份管理**：所有 AI 對話自動依音檔名稱儲存在本機並於歷史記錄顯示 `💬 AI` 徽章，點擊歷史項目即可喚回對話繼續追問、複製或分享；刪除含 AI 對話的歷史項目會先跳出確認視窗，並可於設定彈窗一鍵匯出／匯入／刪除全部 AI 對話記錄

### 分享支援
- **Share Target API**：安裝 PWA 後可從 LINE 等其他 App 分享音檔直接開啟
- **自動格式偵測與內建 AMR／ADTS 解碼**：自動讀取檔案標頭（Magic Bytes），內建 OpenCORE AMR（WASM）離線解碼器支援 **AMR-NB / AMR-WB**（包含手機通話錄音 `.amr` 與 LINE 分享的 AMR 內容 `.aac` 檔），以及原始 ADTS `.aac` 即時無損封裝為 M4A（MP4）容器播放
- **拖放支援**：將音檔拖放到網頁即可播放（可切換顯示/隱藏拖放區域）

### 多語言
- 繁體中文 / English 一鍵切換

### PWA 特性
- 可安裝到手機主畫面
- Service Worker 離線快取（僅網頁／PWA 版；Android APK 內檔案已打包於本機，不註冊 Service Worker，並會自動清除舊版殘留的註冊）
- 響應式日式明亮圓角介面，手機、平板、桌面皆適用

## 支援格式

**輸入**：AAC、MP3、MP4、WAV、OGG、FLAC、WEBM、M4A、WMA、OPUS、3GP、AMR（含 AMR-NB / AMR-WB）

**轉換輸出**：MP3、WAV

## 鍵盤快捷鍵

| 按鍵 | 功能 |
|------|------|
| `Space` | 播放 / 暫停 |
| `←` / `→` | 跳轉進度（依設定的間隔） |
| `↑` / `↓` | 速度 +0.1x / -0.1x |
| `M` | 新增標記 |
| `1` ~ `9` | 跳至第 1~9 個標記 |

## 手機操作

- **分享播放**：從 LINE 或其他 App 分享語音／音檔至 SpeedUp 即可直接載入播放
- **聽筒 / 喇叭切換**：點擊中央播放／停止鍵旁的聽筒或喇叭圖示即可切換輸出模式
- **新增標記**：點擊右下角 🔖 浮動按鈕
- **跳轉進度**：使用 << / >> 按鈕，可透過下拉選單調整間隔（1s~60s）
- **手動輸入**：在進度條下方輸入精確時間

## 技術架構

```
SpeedUp/
├── index.html          # PWA 主頁面
├── style.css           # 響應式樣式（日式明亮圓角主題）
├── app.js              # 核心邏輯：播放、速度、標記、歷史、格式相容處理
├── ai.js               # AI 助手：多服務商 API、Free Tier 篩選、Prompt 管理、逐字稿／摘要／對話
├── converter.js        # 格式轉換：Web Audio API + lamejs
├── i18n.js             # 多語言系統（zh-TW / en）
├── sw.js               # Service Worker（離線快取、分享接收）
├── manifest.json       # PWA 清單（含 Share Target）
├── icons/              # PWA 圖示
│   ├── icon-192.png
│   └── icon-512.png
└── lib/
    ├── lame.min.js     # MP3 編碼器（純 JS）
    ├── ffmpeg.min.js   # FFmpeg 載入器（轉檔備援）
    └── amr.wasm.js     # AMR-NB / AMR-WB 解碼器（OpenCORE AMR WASM）
```

另有 `android/`（Android WebView 原生外殼：AudioManager 實體聽筒切換、分享接收、`WebViewAssetLoader` 載入本機網頁）與 `.github/workflows/build-android-apk.yml`（每次推送至 main 自動建置並發布 Release APK）。

## 本地開發

```bash
# 使用任意靜態檔案伺服器
python -m http.server 8080

# 或使用 Node.js
npx serve .
```

開啟 `http://localhost:8080` 即可使用。

## 部署

本專案為純靜態檔案，可部署到任何靜態託管服務：

- GitHub Pages
- Vercel
- Netlify
- Cloudflare Pages

### GitHub Pages

```bash
git push origin main
# Settings → Pages → Source: main branch
```

## 瀏覽器相容性

- Chrome / Edge 88+
- Firefox 90+
- Safari 14+
- 行動版 Chrome / Safari

> 格式轉換功能需要瀏覽器支援 `AudioContext.decodeAudioData`。

## 授權

MIT License
