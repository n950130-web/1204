# 留白咖啡地圖｜前端示範版

以 HTML、CSS 與 JavaScript ES Modules 實作的響應式咖啡廳探索網站。Google 登入使用 Firebase Authentication；地圖搜尋結果由 Google Maps 網頁提供。評論與審核資料仍由本機示範儲存。

## 開啟方式

GitHub Pages 線上版：<https://n950130-web.github.io/1204/>

在專案目錄執行：

```powershell
py -m http.server 4173
```

直接瀏覽單一入口 `http://localhost:4173/` 或 `http://localhost:4173/login.html`。也可以用 `npm run serve`（已安裝 Python 的環境）。

初次使用前，請在 Firebase Console 建立 Web App、啟用 Authentication 的 Google 提供者，並將 Firebase Web App 設定值填入 `js/services/firebase-auth.js`。在 Firebase Authentication 的授權網域加入 `localhost` 及正式網站網域。尚未填入設定時登入按鈕會停用，網站功能需要 Google 登入後使用。

## 頁面

- `login.html`：Firebase Google 登入與隱私說明。
- `index.html`：店家搜尋、條件篩選、Google Maps 地圖，以及距離/評分/低消排序。
- `detail.html?id=cafe-louisa-ncu`：店家資訊、來源狀態、收藏、評論、照片檢核與資訊回報。
- `favorites.html`：登入者收藏清單。
- `admin.html`：模擬管理者審核、回報處理及店家資料維護。

目前載入的店家名稱與地址均附公開資料來源連結；價格、設施、精確距離與評論尚未查證，介面會顯示「尚無資料」或引導查看 Google Maps。店家來源包括[中央大學校園店家頁](https://ncu.edu.tw/oga-affair/ncustore/restaurant?option=pinegarden)、[中央大學咖啡座店家頁](https://ncu.edu.tw/oga-affair/ncustore/restaurant?option=cafes)及[桃園市政府食安平台](https://food-safety.tycg.gov.tw/TYFoodCompanyBranch.aspx?id=a8233606-9958-ec11-a1fd-005056b7f485&n=1071&sms=0)。搜尋關鍵字會同步到 Google Maps，該地圖顯示 Google 的實際搜尋結果；本站內的收藏、評論與管理資料仍為本機示範資料。
