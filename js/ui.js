import { authService, favoriteService, store } from "./services/mock-store.js";

export const esc = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
export const money = (value) => value == null ? "尚無資料" : `NT$ ${Number(value).toLocaleString("zh-TW")}`;
export const outletLabel = (value) => ({ many: "插座充足", limited: "插座有限", none: "沒有插座", unknown: "尚無資料" })[value] || "尚無資料";
export const dateLabel = (value) => value ? new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium", timeZone: "Asia/Taipei" }).format(new Date(value)) : "尚無資料";
export const todayTaipei = () => new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Taipei" }).format(new Date());

export function requireUser() {
  const user = store.getSession();
  if (!user) { location.replace(`login.html?next=${encodeURIComponent(location.pathname.split("/").pop() + location.search)}`); return null; }
  return user;
}
export function toast(message, kind = "success") {
  let host = document.querySelector(".toast-region");
  if (!host) { host = document.createElement("div"); host.className = "toast-region"; host.setAttribute("aria-live", "polite"); document.body.append(host); }
  const item = document.createElement("div"); item.className = `toast toast-${kind}`; item.textContent = message; host.append(item);
  setTimeout(() => item.remove(), 3400);
}
export function shell(user, active = "explore") {
  const fullNav = `
    <header class="topbar"><a class="brand" href="index.html" aria-label="校園咖啡地圖首頁"><span class="brand-mark" aria-hidden="true">☕</span><span><strong>留白咖啡地圖</strong><small>NCU STUDY SPOTS</small></span></a>
      <nav class="main-nav" aria-label="主要導覽"><a class="${active === "explore" ? "is-active" : ""}" href="index.html">探索店家</a><a class="${active === "favorites" ? "is-active" : ""}" href="favorites.html">我的收藏</a>${user.role === "admin" ? `<a class="${active === "admin" ? "is-active" : ""}" href="admin.html">內容管理</a>` : ""}</nav>
      <div class="account-menu"><span class="avatar">${esc(user.nickname.slice(0, 1))}</span><span class="account-name">${esc(user.nickname)}</span><button class="text-button" data-action="signout">登出</button></div>
      <a class="mobile-fav ${active === "favorites" ? "is-active" : ""}" href="favorites.html" aria-label="我的收藏">♡</a>
    </header>
    <div class="demo-ribbon"><span class="pulse-dot"></span>前端示範・模擬登入與評論<span class="ribbon-separator">／</span>店家附公開資料來源</div>`;
  document.querySelector("#app").insertAdjacentHTML("afterbegin", fullNav);
  document.body.addEventListener("click", (event) => {
    if (event.target.closest('[data-action="signout"]')) { authService.signOut(); location.assign("login.html"); }
  });
}
export function cafeCard(cafe, { compact = false } = {}) {
  const favorite = favoriteService.has(store.getSession()?.uid, cafe.id);
  const price = cafe.minSpend == null ? "尚無資料" : `低消 ${money(cafe.minSpend)}`;
  const rating = cafe.rating == null ? "尚無評論" : `★ ${Number(cafe.rating).toFixed(1)} <span>(${cafe.reviewCount || 0})</span>`;
  const distance = cafe.distance == null ? "距離以 Google Maps 為準" : `${cafe.distance.toFixed(1)} km`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cafe.name} ${cafe.address}`)}`;
  return `<article class="cafe-card ${compact ? "is-compact" : ""}" data-cafe-card="${esc(cafe.id)}">
    <a class="card-main" href="detail.html?id=${encodeURIComponent(cafe.id)}">
      <div class="cafe-monogram" aria-hidden="true">${esc(cafe.name.slice(0, 1))}</div>
      <div class="card-copy"><div class="card-title-row"><h3>${esc(cafe.name)}</h3>${cafe.status === "inactive" ? `<span class="status-pill status-inactive">已停業</span>` : ""}</div>
        <p class="card-area">${esc(cafe.area)} <span>・</span> ${esc(distance)}</p>
        <div class="card-tags"><span>${esc(price)}</span><span>${esc(outletLabel(cafe.outlets))}</span></div>
        <div class="card-rating">${rating}</div><span class="card-map-link" data-card-map>在 Google Maps 查看 ↗</span>
      </div>
    </a><button class="icon-button favorite-toggle ${favorite ? "is-favorite" : ""}" data-favorite="${esc(cafe.id)}" aria-label="${favorite ? "取消收藏" : "加入收藏"}" aria-pressed="${favorite}">${favorite ? "♥" : "♡"}</button>
  </article>`;
}
export function bindFavoriteButtons(root = document) {
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-card-map]")) {
      const card = event.target.closest("[data-cafe-card]");
      const cafe = card && store.getCafes().find((item) => item.id === card.dataset.cafeCard);
      if (cafe) {
        event.preventDefault();
        window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cafe.name} ${cafe.address}`)}`, "_blank", "noopener,noreferrer");
      }
      return;
    }
    const button = event.target.closest("[data-favorite]"); if (!button) return;
    const active = favoriteService.toggle(store.getSession().uid, button.dataset.favorite);
    button.classList.toggle("is-favorite", active); button.setAttribute("aria-pressed", String(active)); button.setAttribute("aria-label", active ? "取消收藏" : "加入收藏"); button.textContent = active ? "♥" : "♡";
    const card = button.closest("[data-cafe-card]"); if (!active && document.body.dataset.page === "favorites" && card) card.remove();
    toast(active ? "已加入收藏" : "已從收藏移除");
  });
}
export function emptyState(title, body, href = "index.html", label = "探索咖啡廳") {
  return `<div class="empty-state"><span class="empty-icon" aria-hidden="true">⌕</span><h2>${esc(title)}</h2><p>${esc(body)}</p><a class="button button-primary" href="${esc(href)}">${esc(label)}</a></div>`;
}
export function footer() { return `<footer class="site-footer"><span>留白咖啡地圖</span><span>定位依使用者操作啟用・繁體中文・Asia/Taipei</span><button class="text-button" data-action="privacy">隱私與使用說明</button></footer>`; }
export function showInfoModal() {
  const modal = document.querySelector("#info-modal"); if (modal) { modal.showModal(); return; }
  document.body.insertAdjacentHTML("beforeend", `<dialog class="app-dialog" id="info-modal"><div class="dialog-heading"><div><span class="eyebrow">ABOUT THIS DEMO</span><h2>隱私與使用說明</h2></div><button class="icon-button" data-close-dialog aria-label="關閉">×</button></div><div class="dialog-copy"><p>按下「定位並查看地圖」後，瀏覽器會請求定位權限；同意後座標會用於 Google Maps 搜尋，本機不會儲存座標。</p><p>目前為前端示範版本。登入、收藏、評論與管理操作儲存在本機瀏覽器，不會送往 Firebase 或外部 AI 服務。</p><p>商家名稱與地址附公開資料來源；價格、營業、設施與評價等欄位尚未完整查證，請以 Google Maps 或店家公告為準。</p><p>如需資料刪除，登出後可在登入頁選擇「重設本機示範資料」。</p></div><button class="button button-primary dialog-done" data-close-dialog>我知道了</button></dialog>`);
  document.querySelector("#info-modal").showModal();
}
document.addEventListener("click", (event) => { if (event.target.closest('[data-action="privacy"]')) showInfoModal(); if (event.target.closest("[data-close-dialog]")) event.target.closest("dialog")?.close(); });
