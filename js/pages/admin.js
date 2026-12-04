import { cafeService, isAdmin, reportService, reviewService, store } from "../services/mock-store.js";
import { dateLabel, esc, footer, money, outletLabel, requireUser, shell, toast, todayTaipei } from "../ui.js";

const user = requireUser(); if (!user) throw new Error("登入後才能開啟管理頁。");
shell(user, "admin");
let reviewDecision = null;
if (!isAdmin(user)) {
  document.querySelector("#app").insertAdjacentHTML("beforeend", `<main class="content-page"><div class="access-denied"><span class="lock-icon">⌑</span><span class="eyebrow">RESTRICTED AREA</span><h1>目前帳號沒有管理權限</h1><p>只有已預先設定的管理者帳號能查看審核及店家管理內容。</p><a class="button button-primary" href="index.html">返回探索</a></div>${footer()}</main>`);
} else {
  mountAdmin();
}

function mountAdmin() {
  document.querySelector("#app").insertAdjacentHTML("beforeend", `<main class="content-page admin-page"><section class="page-heading"><div><span class="eyebrow">CONTENT MODERATION</span><h1>內容管理</h1><p>審核使用者提交內容、處理回報並維護示範店家資料。</p></div><div class="admin-role-badge"><span class="admin-badge-dot"></span>管理者示範帳號</div></section>
    <div class="admin-notice"><span>ⓘ</span><p>管理操作會記錄在本機示範資料。正式環境需由 Firebase 管理者名單及 Security Rules 驗證權限。</p></div>
    <div class="admin-stats" id="admin-stats"></div>
    <div class="admin-tabs" role="tablist"><button class="admin-tab is-active" data-tab="reviews" role="tab" aria-selected="true">待審評論 <span id="review-count">0</span></button><button class="admin-tab" data-tab="reports" role="tab" aria-selected="false">回報與檢舉 <span id="report-count">0</span></button><button class="admin-tab" data-tab="cafes" role="tab" aria-selected="false">店家資料 <span id="cafe-count">0</span></button></div>
    <section class="admin-content" id="admin-content" role="tabpanel"></section>${footer()}</main>
    <dialog class="app-dialog form-dialog" id="cafe-dialog"><form id="cafe-form" novalidate><div class="dialog-heading"><div><span class="eyebrow">CAFE DIRECTORY</span><h2 id="cafe-dialog-title">新增店家</h2></div><button class="icon-button" type="button" data-close-dialog aria-label="關閉">×</button></div><input type="hidden" id="cafe-id"><div class="form-grid"><label class="field-label field-span-2" for="cafe-name">店家名稱 <span>必填</span><input class="text-input" id="cafe-name" required maxlength="80"></label><label class="field-label field-span-2" for="cafe-address">地址 <span>必填</span><input class="text-input" id="cafe-address" required maxlength="160"></label><label class="field-label" for="cafe-area">區域<input class="text-input" id="cafe-area" maxlength="80" placeholder="中央大學周邊"></label><label class="field-label" for="cafe-phone">電話<input class="text-input" id="cafe-phone" maxlength="40"></label><label class="field-label" for="cafe-hours">營業時間<input class="text-input" id="cafe-hours" maxlength="80" placeholder="尚無資料"></label><label class="field-label" for="cafe-price-min">價格下限（TWD）<input class="text-input" id="cafe-price-min" type="number" min="0"></label><label class="field-label" for="cafe-price-max">價格上限（TWD）<input class="text-input" id="cafe-price-max" type="number" min="0"></label><label class="field-label" for="cafe-min-spend">低消（TWD）<input class="text-input" id="cafe-min-spend" type="number" min="0"></label><label class="field-label" for="cafe-outlets">插座狀況<select class="text-input" id="cafe-outlets"><option value="unknown">尚無資料</option><option value="many">插座充足</option><option value="limited">插座有限</option><option value="none">沒有插座</option></select></label><label class="field-label" for="cafe-transit-status">交通便利<select class="text-input" id="cafe-transit-status"><option value="unknown">尚無資料</option><option value="true">方便</option><option value="false">較不方便</option></select></label><label class="field-label field-span-2" for="cafe-transit">交通說明<input class="text-input" id="cafe-transit" maxlength="180"></label><label class="field-label field-span-2" for="cafe-source">資料來源網址<input class="text-input" id="cafe-source" type="url" placeholder="https://"></label><label class="field-label" for="cafe-verified">最後確認日期<input class="text-input" id="cafe-verified" type="date"></label><label class="field-label" for="cafe-status">店家狀態<select class="text-input" id="cafe-status"><option value="active">營業中</option><option value="inactive">已停用</option></select></label></div><p class="field-hint">沒有可查證來源時，不能標記最後確認日期。建立與更新操作者及時間會自動記錄。</p><div id="cafe-error" class="form-error" role="alert"></div><div class="dialog-actions"><button class="button button-outline" type="button" data-close-dialog>取消</button><button class="button button-primary" type="submit">儲存店家資料</button></div></form></dialog>
    <dialog class="app-dialog form-dialog" id="moderation-dialog"><form id="moderation-form" novalidate><div class="dialog-heading"><div><span class="eyebrow">REVIEW MODERATION</span><h2 id="moderation-title">處理評論</h2></div><button class="icon-button" type="button" data-close-dialog aria-label="關閉">×</button></div><p class="form-intro" id="moderation-intro"></p><label class="field-label" for="moderation-note">處理備註 <span id="moderation-hint">選填</span></label><textarea class="text-input text-area" id="moderation-note" rows="3" maxlength="400" placeholder="簡述處理原因"></textarea><div class="form-error" id="moderation-error" role="alert"></div><div class="dialog-actions"><button class="button button-outline" type="button" data-close-dialog>取消</button><button class="button button-primary" id="moderation-submit" type="submit">確認</button></div></form></dialog>`);
  document.querySelectorAll("[data-tab]").forEach((button) => button.addEventListener("click", () => setTab(button.dataset.tab)));
  document.querySelector("#cafe-form").addEventListener("submit", saveCafe);
  document.querySelector("#moderation-form").addEventListener("submit", submitModeration);
  document.addEventListener("click", handleActions);
  refreshStats(); setTab("reviews");
}

function refreshStats() {
  const reviews = store.getReviews(); const reports = store.getReports(); const cafes = store.getCafes();
  const pendingReviews = reviews.filter((item) => item.status === "pending").length; const pendingReports = reports.filter((item) => item.status === "pending").length;
  document.querySelector("#admin-stats").innerHTML = `<div class="stat-card"><span>待審評論</span><strong>${pendingReviews}</strong><small>等待管理者處理</small></div><div class="stat-card"><span>待處理回報</span><strong>${pendingReports}</strong><small>店家更正與內容檢舉</small></div><div class="stat-card"><span>營業中店家</span><strong>${cafes.filter((item)=>item.status === "active").length}</strong><small>總店家資料 ${cafes.length} 筆</small></div>`;
  document.querySelector("#review-count").textContent = pendingReviews; document.querySelector("#report-count").textContent = pendingReports; document.querySelector("#cafe-count").textContent = cafes.length;
}
function setTab(tab) {
  document.querySelectorAll("[data-tab]").forEach((button) => { const selected = button.dataset.tab === tab; button.classList.toggle("is-active", selected); button.setAttribute("aria-selected", String(selected)); });
  const content = document.querySelector("#admin-content");
  if (tab === "reviews") content.innerHTML = renderReviews();
  if (tab === "reports") {
    content.innerHTML = renderReports();
    document.querySelector("#report-status-filter")?.addEventListener("change", (event) => {
      document.querySelectorAll("[data-report-card]").forEach((card) => { card.hidden = event.target.value !== "all" && card.dataset.status !== event.target.value; });
    });
  }
  if (tab === "cafes") content.innerHTML = renderCafes();
}
function renderReviews() {
  const items = store.getReviews().filter((item) => item.status === "pending").sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  if (!items.length) return `<div class="queue-empty"><span>✓</span><h2>目前沒有待審評論</h2><p>使用者送出新評論後會顯示在這裡。</p></div>`;
  return `<div class="queue-heading"><div><h2>待審評論</h2><p>核准後才會出現在公開店家頁面。</p></div><span class="queue-count">${items.length} 筆待處理</span></div><div class="review-queue">${items.map((item)=>{const cafe=cafeService.get(item.cafeId);return `<article class="queue-card"><div class="queue-card-head"><div><span class="queue-target">${esc(cafe?.name || "已移除店家")}</span><strong>${esc(item.nicknameSnapshot)}</strong></div><span class="status-pill status-pending">待審核</span></div><div class="queue-rating">${item.rating ? `${"★".repeat(item.rating)}${"☆".repeat(5-item.rating)}` : "未評分"}</div><p>${esc(item.comment || "僅有星等，無文字內容。")}</p><div class="queue-meta"><span>到訪日期：${dateLabel(item.visitedAt)}</span><span>${item.photos?.length || 0} 張照片（示範）</span><span>送出於 ${dateLabel(item.createdAt)}</span></div>${renderReviewPhotos(item)}<div class="queue-actions"><button class="button button-outline button-small" data-review-action="rejected" data-id="${esc(item.id)}">退回</button><button class="button button-quiet button-small" data-review-action="hidden" data-id="${esc(item.id)}">隱藏</button><button class="button button-primary button-small" data-review-action="approved" data-id="${esc(item.id)}">核准並公開</button></div></article>`;}).join("")}</div>`;
}
function renderReviewPhotos(item) {
  if (!item.photos?.length) return "";
  return `<div class="admin-photo-gallery">${item.photos.map((photo) => photo.preview ? `<img src="${esc(photo.preview)}" alt="待審照片：${esc(photo.name)}" loading="lazy">` : `<span class="photo-chip">▧ ${esc(photo.name || "示範照片")}</span>`).join("")}</div>`;
}
function renderReports() {
  const items = store.getReports().sort((a,b)=>({pending:0,resolved:1,dismissed:2}[a.status]-({pending:0,resolved:1,dismissed:2}[b.status])) || b.createdAt.localeCompare(a.createdAt));
  if (!items.length) return `<div class="queue-empty"><span>✓</span><h2>目前沒有回報</h2><p>店家資訊更正或內容檢舉會顯示在這裡。</p></div>`;
  return `<div class="queue-heading"><div><h2>回報與檢舉</h2><p>查看原因與說明，選擇處理結果並留下備註。</p></div><label class="sort-control"><span>狀態</span><select id="report-status-filter"><option value="all">全部</option><option value="pending">待處理</option><option value="resolved">已處理</option><option value="dismissed">不採納</option></select></label></div><div class="report-queue">${items.map((item)=>{const cafe=cafeService.get(item.cafeId);const targetLabel=item.targetType==="cafe"?"店家資訊":item.targetType==="review"?"評論檢舉":"照片檢舉";return `<article class="queue-card report-card" data-report-card data-status="${esc(item.status)}"><div class="queue-card-head"><div><span class="queue-target">${targetLabel}・${esc(cafe?.name||"店家資料")}</span><strong>${esc(item.reason)}</strong></div><span class="status-pill status-${item.status}">${{pending:"待處理",resolved:"已處理",dismissed:"不採納"}[item.status]}</span></div><p>${esc(item.details || "沒有補充說明。")}</p><div class="queue-meta"><span>送出於 ${dateLabel(item.createdAt)}</span><span>回報者資料不公開</span>${item.resolutionNote?`<span>處理備註：${esc(item.resolutionNote)}</span>`:""}</div>${item.status === "pending" ? `<div class="report-resolve"><label class="sr-only" for="note-${esc(item.id)}">處理備註</label><input class="text-input" id="note-${esc(item.id)}" placeholder="處理備註（選填）" maxlength="300"><button class="button button-outline button-small" data-report-action="dismissed" data-id="${esc(item.id)}">不採納</button><button class="button button-primary button-small" data-report-action="resolved" data-id="${esc(item.id)}">標記已處理</button></div>`:""}</article>`;}).join("")}</div>`;
}
function renderCafes() {
  const items = cafeService.list({includeInactive:true});
  return `<div class="queue-heading"><div><h2>店家資料</h2><p>維護來源、確認日期、營業狀態與基本欄位。</p></div><button class="button button-primary" data-add-cafe>＋ 新增店家</button></div><div class="cafe-table-wrap"><table class="cafe-table"><thead><tr><th>店家</th><th>低消</th><th>插座</th><th>最近確認</th><th>狀態</th><th><span class="sr-only">操作</span></th></tr></thead><tbody>${items.map((item)=>`<tr><td><strong>${esc(item.name)}</strong><small>${esc(item.address)}</small></td><td>${money(item.minSpend)}</td><td>${esc(outletLabel(item.outlets))}</td><td>${item.verifiedAt?dateLabel(item.verifiedAt):"尚未查證"}</td><td><span class="status-pill ${item.status === "active" ? "status-active" : "status-inactive"}">${item.status === "active" ? "營業中" : "已停用"}</span></td><td><button class="text-button" data-edit-cafe="${esc(item.id)}">編輯</button>${item.status === "active" ? `<button class="text-button text-danger" data-deactivate="${esc(item.id)}">停用</button>` : `<button class="text-button" data-activate="${esc(item.id)}">重新啟用</button>`}</td></tr>`).join("")}</tbody></table></div>`;
}
function handleActions(event) {
  const reviewAction = event.target.closest("[data-review-action]");
  if (reviewAction) {
    openModeration(reviewAction.dataset.id, reviewAction.dataset.reviewAction); return;
  }
  const reportAction=event.target.closest("[data-report-action]");
  if(reportAction){const note=document.querySelector(`#note-${CSS.escape(reportAction.dataset.id)}`)?.value||"";reportService.update(reportAction.dataset.id,reportAction.dataset.reportAction,note,user);toast("回報狀態已更新。");refreshStats();setTab("reports");return;}
  if(event.target.closest("[data-add-cafe]")){openCafe(null);return;}
  const edit=event.target.closest("[data-edit-cafe]");if(edit){openCafe(cafeService.get(edit.dataset.editCafe));return;}
  const deactivate=event.target.closest("[data-deactivate]");if(deactivate){const item=cafeService.get(deactivate.dataset.deactivate);cafeService.save({...item,status:"inactive"},user);toast("店家已停用，不會出現在探索結果。");refreshStats();setTab("cafes");return;}
  const activate=event.target.closest("[data-activate]");if(activate){const item=cafeService.get(activate.dataset.activate);cafeService.save({...item,status:"active"},user);toast("店家已重新啟用。");refreshStats();setTab("cafes");return;}
  if(event.target.closest("[data-close-dialog]"))event.target.closest("dialog")?.close();
}
function openModeration(id, status) {
  reviewDecision = { id, status };
  const isApproved = status === "approved";
  document.querySelector("#moderation-title").textContent = isApproved ? "核准並公開評論" : status === "rejected" ? "退回評論" : "隱藏評論";
  document.querySelector("#moderation-intro").textContent = isApproved ? "核准後，這則評論會出現在店家公開頁面。" : "請記錄處理原因，這則評論不會公開顯示。";
  document.querySelector("#moderation-hint").textContent = isApproved ? "選填" : "必填";
  document.querySelector("#moderation-note").value = "";
  document.querySelector("#moderation-error").textContent = "";
  document.querySelector("#moderation-submit").textContent = isApproved ? "核准並公開" : status === "rejected" ? "退回評論" : "隱藏評論";
  document.querySelector("#moderation-dialog").showModal();
}
function submitModeration(event) {
  event.preventDefault();
  const note = document.querySelector("#moderation-note").value.trim();
  if (reviewDecision.status !== "approved" && !note) { document.querySelector("#moderation-error").textContent = "請填寫處理備註。"; return; }
  reviewService.moderate(reviewDecision.id, reviewDecision.status, note, user);
  document.querySelector("#moderation-dialog").close();
  toast(reviewDecision.status === "approved" ? "評論已核准並公開。" : "評論審核狀態已更新。");
  reviewDecision = null; refreshStats(); setTab("reviews");
}
function openCafe(item) {
  const form=document.querySelector("#cafe-form");form.reset();document.querySelector("#cafe-error").textContent="";document.querySelector("#cafe-dialog-title").textContent=item?"編輯店家資料":"新增店家";
  document.querySelector("#cafe-id").value=item?.id||"";document.querySelector("#cafe-name").value=item?.name||"";document.querySelector("#cafe-address").value=item?.address||"";document.querySelector("#cafe-area").value=item?.area||"";document.querySelector("#cafe-phone").value=item?.phone&&item.phone!=="尚無資料"?item.phone:"";document.querySelector("#cafe-hours").value=item?.hours&&item.hours!=="尚無資料"?item.hours:"";document.querySelector("#cafe-price-min").value=item?.priceMin??"";document.querySelector("#cafe-price-max").value=item?.priceMax??"";document.querySelector("#cafe-min-spend").value=item?.minSpend??"";document.querySelector("#cafe-outlets").value=item?.outlets||"unknown";document.querySelector("#cafe-transit-status").value=item?.transit===true?"true":item?.transit===false?"false":"unknown";document.querySelector("#cafe-transit").value=item?.transitNotes||"";document.querySelector("#cafe-source").value=item?.sourceUrl||"";document.querySelector("#cafe-verified").value=item?.verifiedAt||"";document.querySelector("#cafe-status").value=item?.status||"active";document.querySelector("#cafe-dialog").showModal();
}
function saveCafe(event) {
  event.preventDefault();
  const error = document.querySelector("#cafe-error");
  const id = document.querySelector("#cafe-id").value || `cafe-${crypto.randomUUID()}`;
  const sourceUrl = document.querySelector("#cafe-source").value.trim();
  const verifiedAt = document.querySelector("#cafe-verified").value;
  const priceMin = numberOrNull("#cafe-price-min");
  const priceMax = numberOrNull("#cafe-price-max");
  const minSpend = numberOrNull("#cafe-min-spend");
  if (!document.querySelector("#cafe-name").value.trim() || !document.querySelector("#cafe-address").value.trim()) { error.textContent = "請填寫店名與地址。"; return; }
  if ([priceMin, priceMax, minSpend].some((value) => value != null && value < 0)) { error.textContent = "價格與低消不可小於 0。"; return; }
  if (priceMin != null && priceMax != null && priceMax < priceMin) { error.textContent = "價格上限不可低於價格下限。"; return; }
  if (verifiedAt && !sourceUrl) { error.textContent = "沒有可查證來源時，不能設定確認日期。"; return; }
  if (verifiedAt && verifiedAt > todayTaipei()) { error.textContent = "最後確認日期不可晚於今天。"; return; }
  if (sourceUrl && !/^https?:\/\//i.test(sourceUrl)) { error.textContent = "來源網址需以 http:// 或 https:// 開頭。"; return; }
  const base = cafeService.get(id) || { area: "中央大學周邊", lat: 24.968, lng: 121.194, distance: 2.5, priceMin: null, priceMax: null, transit: "unknown", phone: "尚無資料", description: "管理者新增的示範店家。", rating: null, reviewCount: 0, x: 50, y: 50 };
  const transitValue = document.querySelector("#cafe-transit-status").value;
  cafeService.save({ ...base, id, name: document.querySelector("#cafe-name").value.trim(), address: document.querySelector("#cafe-address").value.trim(), area: document.querySelector("#cafe-area").value.trim() || "中央大學周邊", phone: document.querySelector("#cafe-phone").value.trim() || "尚無資料", hours: document.querySelector("#cafe-hours").value.trim() || "尚無資料", priceMin, priceMax, minSpend, outlets: document.querySelector("#cafe-outlets").value, transit: transitValue === "true" ? true : transitValue === "false" ? false : "unknown", transitNotes: document.querySelector("#cafe-transit").value.trim() || "尚無資料", sourceUrl, verifiedAt, status: document.querySelector("#cafe-status").value }, user);
  document.querySelector("#cafe-dialog").close();toast("店家資料已儲存。");refreshStats();setTab("cafes");
}
function numberOrNull(selector) { const value = document.querySelector(selector).value; return value === "" ? null : Number(value); }
