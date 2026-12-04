# 留白咖啡地圖｜前端示範版

以 HTML、CSS 與 JavaScript ES Modules 實作的響應式咖啡廳探索網站。登入、評論與審核資料以 `localStorage` 模擬；咖啡廳探索地圖及每間店家的導航連至 Google Maps 網頁，不使用 Maps API。此階段不連接 Firebase、Google 登入或外部 AI；照片僅做前端格式及容量驗證。

## 開啟方式

GitHub Pages 線上版：<https://n950130-web.github.io/1204/>

在專案目錄執行：

```powershell
py -m http.server 4173
```

直接瀏覽單一入口 `http://localhost:4173/` 或 `http://localhost:4173/login.html`。也可以用 `npm run serve`（已安裝 Python 的環境）。

一般使用者登入需要設定 2–24 字公開暱稱；管理者示範登入使用預設管理者角色。登入頁可重設本機示範資料。

## 頁面

- `login.html`：模擬登入、初次暱稱設定與隱私說明。
- `index.html`：店家搜尋、條件篩選、Google Maps 地圖，以及距離/評分/低消排序。
- `detail.html?id=cafe-louisa-ncu`：店家資訊、來源狀態、收藏、評論、照片檢核與資訊回報。
- `favorites.html`：登入者收藏清單。
- `admin.html`：模擬管理者審核、回報處理及店家資料維護。

目前載入的店家名稱與地址均附公開資料來源連結；價格、設施、精確距離與評論尚未查證，介面會顯示「尚無資料」或引導查看 Google Maps。店家來源包括[中央大學校園店家頁](https://ncu.edu.tw/oga-affair/ncustore/restaurant?option=pinegarden)、[中央大學咖啡座店家頁](https://ncu.edu.tw/oga-affair/ncustore/restaurant?option=cafes)及[桃園市政府食安平台](https://food-safety.tycg.gov.tw/TYFoodCompanyBranch.aspx?id=a8233606-9958-ec11-a1fd-005056b7f485&n=1071&sms=0)。`js/services/` 和頁面/介面程式分離，之後可以用 Firebase repository 取代 `mock-store.js` 及 `mock-data.js`。
