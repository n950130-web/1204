import { authService, store } from "../services/mock-store.js";
import { isFirebaseConfigured } from "../services/firebase-auth.js";
import { toast } from "../ui.js";

const app = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const next = params.get("next") || "index.html";
const current = isFirebaseConfigured ? store.getSession() : null;
if (current) location.replace(current.role === "admin" && next === "index.html" ? "admin.html" : next);

app.innerHTML = `<main class="login-layout">
  <section class="login-story"><div class="brand brand-light"><span class="brand-mark">☕</span><span><strong>留白咖啡地圖</strong><small>NCU STUDY SPOTS</small></span></div>
    <div class="story-copy"><span class="eyebrow">A LITTLE SPACE TO FOCUS</span><h1>找到一個<br><em>剛剛好的</em>讀書角落。</h1><p>先查看公開店家資訊與 Google 地圖，再挑一間適合今天的咖啡廳。</p><div class="story-points"><span>01　查看資料來源</span><span>02　收藏想去的店</span><span>03　分享真實體驗</span></div></div>
    <div class="story-note">中央大學周邊探索・響應式網頁</div>
  </section>
  <section class="login-panel"><div class="login-card"><span class="eyebrow">WELCOME BACK</span><h2>登入後開始探索</h2><p class="login-lede">使用 Google 帳戶登入後探索店家、收藏與評論。</p>
    <div class="mock-notice"><span aria-hidden="true">✳</span><div><strong>${isFirebaseConfigured ? "Firebase Google 登入已啟用" : "尚待設定 Firebase 專案"}</strong><small>${isFirebaseConfigured ? "登入狀態由 Firebase Authentication 維護。" : "請先填入 Firebase Web App 設定，再啟用 Google 登入。"}</small></div></div>
    <button class="button button-google" id="user-login" ${isFirebaseConfigured ? "" : "disabled"}><span class="google-g" aria-hidden="true">G</span><span>使用 Google 帳戶登入</span><span aria-hidden="true">→</span></button>
    <p class="login-help">登入後才可使用咖啡廳探索、收藏與評論功能。</p>
    <p class="login-terms">登入即表示你了解帳戶由 Firebase Authentication 驗證。<button class="text-button" id="privacy-link">查看隱私與使用說明</button></p>
  </div></section>
</main>
<dialog class="app-dialog" id="login-info"><div class="dialog-heading"><div><span class="eyebrow">ABOUT THIS SITE</span><h2>隱私與使用說明</h2></div><button class="icon-button" data-close-dialog aria-label="關閉">×</button></div><div class="dialog-copy"><p>Google 帳戶由 Firebase Authentication 驗證；本網站不會取得或儲存 Google 密碼。</p><p>店家卡片會連到 Google Maps，關鍵字搜尋結果由 Google Maps 提供。收藏、評論與管理資料目前仍儲存在本機瀏覽器。</p><p>商家價格、設施與評價等欄位尚未完整查證，請以 Google Maps 或店家公告為準。</p></div><button class="button button-primary dialog-done" data-close-dialog>我知道了</button></dialog>`;
async function login(role) {
  try {
    await authService.signIn(role);
    location.assign(role === "admin" && next === "index.html" ? "admin.html" : next);
  } catch (error) { toast(error.message, "error"); }
}
document.querySelector("#user-login").addEventListener("click", () => login("user"));
document.querySelector("#privacy-link").addEventListener("click", () => document.querySelector("#login-info").showModal());
document.addEventListener("click", (event) => { if (event.target.closest("[data-close-dialog]")) event.target.closest("dialog")?.close(); });
