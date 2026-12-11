import { cafeService, favoriteService, store } from "../services/mock-store.js";
import { bindFavoriteButtons, cafeCard, emptyState, requireUser, shell, toast, footer } from "../ui.js";

const user = requireUser(); if (!user) throw new Error("登入後才能探索店家。");
shell(user, "explore");
const app = document.querySelector("#app");
app.insertAdjacentHTML("beforeend", `<main class="explore-page">
  <section class="explore-heading"><div><span class="eyebrow">FIND YOUR STUDY SPOT</span><h1>今天，想在哪裡讀書？</h1><p>探索中央大學周邊咖啡廳，依照你的需要找到好座位。</p></div><div class="area-pill"><span class="area-pulse"></span>中央大學周邊 <span>⌄</span></div></section>
  <section class="search-panel" aria-label="搜尋條件"><form class="search-form" id="search-form"><label class="search-box"><span aria-hidden="true">⌕</span><input id="keyword" type="search" placeholder="搜尋店名或區域" autocomplete="off" aria-label="搜尋店名或區域"><kbd>↵</kbd></label><button class="button button-primary search-submit" type="submit">搜尋店家</button><button class="button button-outline locate-button" id="locate" type="button"><span>◎</span> 定位並查看地圖</button></form>
    <div class="filter-row"><span class="filter-caption">快速篩選</span><label class="filter-select"><span aria-hidden="true">ϟ</span><select id="outlet-filter" aria-label="插座條件"><option value="all">插座不限</option><option value="many">插座充足</option><option value="limited">插座有限</option><option value="none">沒有插座</option></select></label><label class="filter-select"><span aria-hidden="true">＄</span><select id="price-filter" aria-label="低消上限"><option value="">低消不限</option><option value="100">低消 NT$100 內</option><option value="150">低消 NT$150 內</option><option value="200">低消 NT$200 內</option></select></label><label class="filter-check"><input id="transit-filter" type="checkbox"><span class="fake-check"></span>交通方便</label><button class="text-button clear-filters" id="clear-filters">清除條件</button></div>
  </section>
  <section class="results-layout"><div class="map-panel" aria-label="Google 地圖"><div class="map-head"><div><strong>Google 地圖</strong><span id="map-radius">中央大學周邊</span></div><a class="map-demo-tag" id="open-google-map" href="https://www.google.com/maps/search/?api=1&amp;query=coffee+shops+near+National+Central+University%2C+Taiwan" target="_blank" rel="noopener noreferrer"><span></span>在 Google Maps 開啟 ↗</a></div><div class="map-viewport"><iframe id="google-map" title="中央大學周邊 Google 地圖" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen src="https://www.google.com/maps?q=coffee+shops+near+National+Central+University,+Taoyuan,+Taiwan&amp;output=embed"></iframe></div><div class="map-bottom"><span>地圖由 Google Maps 提供；店家清單附可查證的資料來源。</span></div></div>
    <div class="results-panel"><div class="results-toolbar"><div><span class="eyebrow">NEARBY CAFES</span><h2>附近店家 <small id="result-count"></small></h2></div><label class="sort-control"><span>排序</span><select id="sort-order" aria-label="店家排序"><option value="distance">距離最近</option><option value="rating">評分最高</option><option value="price">低消最低</option></select></label></div><div class="results-status" id="results-status"><span class="pulse-dot"></span><span>店家資訊附公開來源連結；未查證欄位顯示為尚無資料。</span></div><div class="cafe-list" id="cafe-list"></div></div>
  </section><div class="demo-disclaimer"><span>ⓘ</span><span>商家名稱、地址及來源可查證；價格、設施、距離與評價請以 Google Maps 或店家公告為準。</span><button class="text-button" data-action="privacy">了解更多</button></div>${footer()}</main>`);

const queryState = { center: 5, origin: null, query: "", outlet: "all", maxSpend: "", transit: false, sort: "distance" };
const listNode = document.querySelector("#cafe-list");
const mapFrame = document.querySelector("#google-map");
const mapLink = document.querySelector("#open-google-map");

function mapsQuery() {
  const place = queryState.origin
    ? `${queryState.origin.lat},${queryState.origin.lng}`
    : "National Central University, Taoyuan, Taiwan";
  const search = queryState.query.trim() || "coffee shops";
  return `${search} near ${place}`;
}
function updateMap() {
  const query = mapsQuery();
  mapFrame.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed`;
  mapLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  mapFrame.title = queryState.origin ? "目前位置周邊 Google 地圖" : "中央大學周邊 Google 地圖";
  document.querySelector("#map-radius").textContent = queryState.origin ? "目前位置周邊" : "中央大學周邊";
}
function filteredEmptyState() {
  const message = queryState.origin
    ? "本站店家沒有可用座標，無法確認哪些店家在目前位置附近；請在 Google Maps 查看實際地點。"
    : "目前示範店家的插座、低消或交通資料尚未查證，套用條件後可能沒有符合項目；清除條件或改用 Google Maps 搜尋。";
  return `<div class="empty-state"><span class="empty-icon" aria-hidden="true">⌕</span><h2>沒有符合的店家</h2><p>${message}</p><a class="button button-primary" href="${mapLink.href}" target="_blank" rel="noopener noreferrer">在 Google 地圖查看結果 ↗</a></div>`;
}
function render() {
  let cafes = cafeService.list({ center: queryState.center, origin: queryState.origin, query: queryState.query, outlet: queryState.outlet, maxSpend: queryState.maxSpend, transit: queryState.transit });
  if (queryState.sort === "rating") cafes = [...cafes].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
  if (queryState.sort === "price") cafes = [...cafes].sort((a, b) => (a.minSpend ?? Infinity) - (b.minSpend ?? Infinity));
  document.querySelector("#result-count").textContent = `${cafes.length} 間`;
  listNode.innerHTML = cafes.length ? cafes.map((cafe) => cafeCard(cafe)).join("") : queryState.query.trim()
    ? `<div class="empty-state"><span class="empty-icon" aria-hidden="true">⌕</span><h2>Google 地圖搜尋結果</h2><p>本清單沒有符合的校園店家。Google 地圖會搜尋「${queryState.query.replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}」並顯示實際地點。</p><a class="button button-primary" href="${mapLink.href}" target="_blank" rel="noopener noreferrer">在 Google 地圖查看結果 ↗</a></div>`
    : filteredEmptyState();
  document.querySelector("#results-status").innerHTML = `<span class="pulse-dot"></span><span>${queryState.query.trim() ? "關鍵字已同步至 Google 地圖；地圖顯示 Google 搜尋的實際地點。" : queryState.origin ? "Google 地圖已移至目前位置；距離以地圖為準。" : "中央大學周邊・店家資訊附公開來源連結。"}</span>`;
}
bindFavoriteButtons();
document.querySelector("#search-form").addEventListener("submit", (event) => { event.preventDefault(); queryState.query = document.querySelector("#keyword").value; updateMap(); render(); });
let searchTimer;
document.querySelector("#keyword").addEventListener("input", (event) => {
  queryState.query = event.target.value;
  mapLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery())}`;
  render();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(updateMap, 450);
});
document.querySelector("#outlet-filter").addEventListener("change", (event) => { queryState.outlet = event.target.value; render(); });
document.querySelector("#price-filter").addEventListener("change", (event) => { queryState.maxSpend = event.target.value; render(); });
document.querySelector("#transit-filter").addEventListener("change", (event) => { queryState.transit = event.target.checked; render(); });
document.querySelector("#sort-order").addEventListener("change", (event) => { queryState.sort = event.target.value; render(); });
document.querySelector("#clear-filters").addEventListener("click", () => {
  queryState.query = ""; queryState.outlet = "all"; queryState.maxSpend = ""; queryState.transit = false;
  document.querySelector("#keyword").value = ""; document.querySelector("#outlet-filter").value = "all"; document.querySelector("#price-filter").value = ""; document.querySelector("#transit-filter").checked = false;
  updateMap(); render();
});
document.querySelector("#locate").addEventListener("click", () => {
  if (!navigator.geolocation) { toast("瀏覽器未提供定位功能，可直接在 Google 地圖查看。", "error"); return; }
  const button = document.querySelector("#locate"); button.disabled = true;
  navigator.geolocation.getCurrentPosition((position) => {
    queryState.origin = { lat: position.coords.latitude, lng: position.coords.longitude };
    button.disabled = false; updateMap(); render();
    toast("已依你的操作將目前座標用於 Google 地圖搜尋；本機不會儲存座標。");
  }, () => { button.disabled = false; toast("無法取得定位，仍可搜尋店名或直接開啟 Google Maps。", "error"); }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 });
});
render();
