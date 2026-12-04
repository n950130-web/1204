import { cafeService, favoriteService, store } from "../services/mock-store.js";
import { bindFavoriteButtons, cafeCard, emptyState, footer, requireUser, shell } from "../ui.js";

const user = requireUser(); if (!user) throw new Error("登入後才能查看收藏。");
shell(user, "favorites");
const ids = favoriteService.list(user.uid);
const cafes = ids.map((id) => cafeService.get(id)).filter((cafe) => cafe && cafe.status === "active").sort((a, b) => a.distance - b.distance);
document.querySelector("#app").insertAdjacentHTML("beforeend", `<main class="content-page"><section class="page-heading"><div><span class="eyebrow">YOUR SHORTLIST</span><h1>我的收藏</h1><p>把想去的店收進清單，安排下一個讀書時段。</p></div><span class="count-badge">${cafes.length} 間店家</span></section>
  <div class="collection-note"><span>♡</span><p>收藏只保存在這個瀏覽器的示範資料中。</p></div>
  <section class="favorite-grid" aria-label="收藏店家">${cafes.length ? cafes.map((cafe) => cafeCard(cafe, { compact: true })).join("") : emptyState("你的收藏清單還是空的", "探索店家，找到適合自己的讀書角落。")}</section>${footer()}</main>`);
bindFavoriteButtons();
