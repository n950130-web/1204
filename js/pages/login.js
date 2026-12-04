import { authService, store } from "../services/mock-store.js";
import { esc, toast } from "../ui.js";

const app = document.querySelector("#app");
const params = new URLSearchParams(location.search);
const next = params.get("next") || "index.html";
const current = store.getSession();
if (current) location.replace(current.role === "admin" && next === "index.html" ? "admin.html" : next);

app.innerHTML = `<main class="login-layout">
  <section class="login-story"><div class="brand brand-light"><span class="brand-mark">☕</span><span><strong>留白咖啡地圖</strong><small>NCU STUDY SPOTS</small></span></div>
    <div class="story-copy"><span class="eyebrow">A LITTLE SPACE TO FOCUS</span><h1>找到一個<br><em>剛剛好的</em>讀書角落。</h1><p>先查看公開店家資訊與 Google 地圖，再挑一間適合今天的咖啡廳。</p><div class="story-points"><span>01　查看資料來源</span><span>02　收藏想去的店</span><span>03　分享真實體驗</span></div></div>
    <div class="story-note">中央大學周邊探索・響應式網頁</div>
  </section>
  <section class="login-panel"><div class="login-card"><span class="eyebrow">WELCOME BACK</span><h2>登入後開始探索</h2><p class="login-lede">使用示範帳號體驗店家搜尋、收藏與評論流程。</p>
    <div class="mock-notice"><span aria-hidden="true">✳</span><div><strong>這是前端展示版本</strong><small>登入資料只存於本機；店家地圖可連至 Google Maps。</small></div></div>
    <label class="field-label" for="nickname">公開暱稱 <span>2–24 字・僅評論會顯示</span></label><input class="text-input" id="nickname" name="nickname" maxlength="24" minlength="2" placeholder="例如：窗邊讀者" autocomplete="nickname">
    <button class="button button-google" id="user-login"><span class="google-g" aria-hidden="true">G</span><span>以一般使用者示範登入</span><span aria-hidden="true">→</span></button>
    <button class="admin-login" id="admin-login">使用預設管理者示範帳號 <span>→</span></button>
    <div class="login-divider"><span></span><small>示範操作</small><span></span></div>
    <p class="login-help">首次登入請設定公開暱稱。一般使用者可以探索、收藏與送出待審評論；管理者帳號可操作審核隊列。</p>
    <button class="text-button reset-demo" id="reset-demo">重設本機示範資料</button>
    <p class="login-terms">繼續使用即表示你了解這是模擬環境。<button class="text-button" id="privacy-link">查看隱私與使用說明</button></p>
  </div></section>
</main>
<dialog class="app-dialog" id="login-info"><div class="dialog-heading"><div><span class="eyebrow">ABOUT THIS DEMO</span><h2>隱私與使用說明</h2></div><button class="icon-button" data-close-dialog aria-label="關閉">×</button></div><div class="dialog-copy"><p>按下「定位並查看地圖」後，瀏覽器會請求定位權限；同意後座標會用於 Google Maps 搜尋，本機不會儲存座標。</p><p>此版本未串接 Google 登入、Firebase、Google Maps API 或外部 AI；地圖使用 Google Maps 公開網頁連結。操作資料只存在本機瀏覽器。</p><p>商家名稱與地址附公開資料來源；價格、設施與評價等欄位尚未完整查證。評論和管理操作屬於本機示範資料。</p></div><button class="button button-primary dialog-done" data-close-dialog>我知道了</button></dialog>`;
document.querySelector("#nickname").value = store.getUsers()["demo-student"]?.nickname || "";

async function login(role) {
  try {
    const nickname = document.querySelector("#nickname").value;
    if (role === "user" && (nickname.trim().length < 2 || nickname.trim().length > 24)) {
      document.querySelector("#nickname").focus();
      throw new Error("請先輸入 2–24 個字的公開暱稱。");
    }
    await authService.signIn(role, nickname);
    location.assign(role === "admin" && next === "index.html" ? "admin.html" : next);
  } catch (error) { toast(error.message, "error"); }
}
document.querySelector("#user-login").addEventListener("click", () => login("user"));
document.querySelector("#admin-login").addEventListener("click", () => login("admin"));
document.querySelector("#reset-demo").addEventListener("click", () => {
  store.resetDemo(); document.querySelector("#nickname").value = ""; toast("已重設本機示範資料。", "success");
});
document.querySelector("#privacy-link").addEventListener("click", () => document.querySelector("#login-info").showModal());
document.addEventListener("click", (event) => { if (event.target.closest("[data-close-dialog]")) event.target.closest("dialog")?.close(); });
document.querySelector("#nickname").addEventListener("keydown", (event) => { if (event.key === "Enter") login("user"); });
