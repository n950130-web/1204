import { cafeService, favoriteService, reportService, reviewService, store } from "../services/mock-store.js";
import { bindFavoriteButtons, dateLabel, esc, footer, money, outletLabel, requireUser, shell, toast, todayTaipei } from "../ui.js";
import { REPORT_REASONS } from "../services/mock-data.js";
import { mockStorageService } from "../services/mock-storage.js";

const user = requireUser(); if (!user) throw new Error("登入後才能查看店家資料。");
const cafeId = new URLSearchParams(location.search).get("id");
const cafe = cafeService.get(cafeId);
shell(user, "explore");
bindFavoriteButtons();
if (!cafe) {
  document.querySelector("#app").insertAdjacentHTML("beforeend", `<main class="content-page">${backLink()}<div class="page-error"><span>404</span><h1>找不到這間店</h1><p>店家資料可能已移除，請回探索頁重新選擇。</p><a class="button button-primary" href="index.html">回到探索</a></div>${footer()}</main>`);
} else {
  document.title = `${cafe.name}｜校園咖啡地圖`;
  renderDetail();
  bindDetailActions();
}

function backLink() { return `<a class="back-link" href="index.html"><span>←</span> 回到探索</a>`; }
function reviewCard(review) {
  const own = review.uid === user.uid;
  const status = { pending: "待審核", rejected: "未通過", hidden: "已隱藏" }[review.status];
  const photos = review.photos || [];
  const photoGallery = photos.length ? `<div class="review-photo-gallery">${photos.map((photo) => photo.preview ? `<img src="${esc(photo.preview)}" alt="${esc(photo.name)}" loading="lazy">` : `<span class="photo-chip">▧ ${esc(photo.name || "示範照片")}</span>`).join("")}</div>` : "";
  return `<article class="review-card"><div class="review-top"><div class="review-avatar">${esc((review.nicknameSnapshot || "使").slice(0, 1))}</div><div class="review-author"><strong>${esc(review.nicknameSnapshot)}</strong><span>${dateLabel(review.visitedAt || review.createdAt)}</span></div><div class="review-score">${review.rating ? `${"★".repeat(review.rating)}${"☆".repeat(5-review.rating)}` : ""}</div></div><p class="review-text">${esc(review.comment || "這則評論只有星等。")}</p>${photoGallery}<div class="review-actions">${own ? `<span class="status-pill status-${review.status}">${status}</span><button class="text-button" data-edit-review>編輯</button><button class="text-button text-danger" data-delete-review>刪除</button>` : `<button class="text-button" data-report-type="review" data-target-id="${esc(review.id)}">檢舉評論</button>`}${photos.length ? `<button class="text-button" data-report-type="photo" data-target-id="${esc(review.id)}">檢舉照片</button>` : ""}</div></article>`;
}
function renderDetail() {
  document.querySelector(".detail-page")?.remove();
  document.querySelectorAll("#review-dialog, #report-dialog, #delete-review-dialog").forEach((dialog) => dialog.remove());
  const isFavorite = favoriteService.has(user.uid, cafe.id);
  const reviews = reviewService.list(cafe.id, { approvedOnly: false }).filter((review) => review.status === "approved" || review.uid === user.uid);
  const average = cafe.rating == null ? "尚無評論" : `★ ${Number(cafe.rating).toFixed(1)} <span>(${cafe.reviewCount || 0} 則評論)</span>`;
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cafe.name} ${cafe.address}`)}`;
  const verified = cafe.sourceUrl ? `<a href="${esc(cafe.sourceUrl)}" target="_blank" rel="noopener noreferrer">查看資料來源 ↗</a>` : `<span>示範資料・尚未查證</span>`;
  document.querySelector("#app").insertAdjacentHTML("beforeend", `<main class="content-page detail-page">${backLink()}
    <section class="detail-hero"><div class="detail-illustration"><div class="sun-disc"></div><div class="hero-cup">☕</div><span class="illustration-label">A PLACE TO PAUSE</span><span class="hero-leaf leaf-one">✳</span><span class="hero-leaf leaf-two">✦</span></div>
      <div class="detail-hero-copy"><div class="detail-kicker"><span>${esc(cafe.area)}</span>${cafe.status === "inactive" ? `<span class="status-pill status-inactive">已停業</span>` : ""}</div><h1>${esc(cafe.name)}</h1><div class="detail-rating">${average}</div><p class="detail-address"><span>⌖</span>${esc(cafe.address)}</p><div class="detail-hero-actions"><button class="button ${isFavorite ? "button-saved" : "button-primary"} detail-favorite" data-favorite="${esc(cafe.id)}" aria-pressed="${isFavorite}">${isFavorite ? "♥ 已收藏" : "♡ 收藏店家"}</button><a class="button button-outline" href="${directions}" target="_blank" rel="noopener noreferrer">↗ 開啟地圖導航</a></div></div>
    </section>
    ${cafe.status === "inactive" ? `<div class="closed-banner"><strong>此店家已停業</strong><span>此為示範狀態，請勿依此規劃實際行程。</span></div>` : ""}
    <div class="detail-columns"><div class="detail-main-column">
      <section class="detail-section"><div class="section-heading"><div><span class="eyebrow">CAFE DETAILS</span><h2>店家資訊</h2></div><button class="text-button" data-report-type="cafe" data-target-id="${esc(cafe.id)}">回報資訊錯誤</button></div>
        <div class="info-grid"><div class="info-card"><span class="info-icon">⌖</span><div><small>地址</small><strong>${esc(cafe.address || "尚無資料")}</strong></div></div><div class="info-card"><span class="info-icon">◷</span><div><small>營業時間</small><strong>${esc(cafe.hours || "尚無資料")}</strong></div></div><div class="info-card"><span class="info-icon">＄</span><div><small>價格區間・低消</small><strong>${cafe.priceMin == null ? "尚無資料" : `${money(cafe.priceMin)} – ${money(cafe.priceMax)}`}<small class="subvalue">低消 ${money(cafe.minSpend)}</small></strong></div></div><div class="info-card"><span class="info-icon">ϟ</span><div><small>插座狀況</small><strong>${esc(outletLabel(cafe.outlets))}</strong></div></div><div class="info-card"><span class="info-icon">⇄</span><div><small>交通資訊</small><strong>${cafe.transit === true ? "交通方便。 " : cafe.transit === false ? "交通較不方便。 " : ""}${esc(cafe.transitNotes || "尚無資料")}</strong></div></div><div class="info-card"><span class="info-icon">◌</span><div><small>電話</small><strong>${esc(cafe.phone || "尚無資料")}</strong></div></div></div>
        <div class="source-card"><div><span class="source-icon">✓</span><div><strong>資料來源與更新</strong><small>最近確認：${dateLabel(cafe.verifiedAt)}</small></div></div>${verified}</div>
        <p class="detail-description">${esc(cafe.description || "尚無資料")}</p>
      </section>
      <section class="detail-section reviews-section"><div class="section-heading"><div><span class="eyebrow">COMMUNITY NOTES</span><h2>讀者評論 <small>${reviews.filter((review) => review.status === "approved").length}</small></h2></div></div>
        <div id="review-form-slot"></div><div class="review-list">${reviews.length ? reviews.map(reviewCard).join("") : `<div class="review-empty"><span>✎</span><strong>還沒有公開評論</strong><p>歡迎分享最近一次造訪的體驗。</p></div>`}</div>
      </section>
    </div><aside class="detail-side-column"><section class="side-note-card"><span class="side-note-icon">✳</span><span class="eyebrow">GOOD TO KNOW</span><h3>資料由使用者<br>一起維護</h3><p>店家資訊需要經常更新。如發現營業時間、價格或設施有誤，歡迎協助回報。</p><button class="button button-outline button-full" data-report-type="cafe" data-target-id="${esc(cafe.id)}">回報店家資訊</button></section><div class="demo-side-note"><strong>資料狀態</strong><p>店家名稱與地址附公開資料來源；營業、價格與設施資訊請查看來源或 Google Maps。</p></div></aside></div>
    ${footer()}
  </main>
  <dialog class="app-dialog form-dialog" id="review-dialog"><form id="review-form" novalidate><div class="dialog-heading"><div><span class="eyebrow">SHARE YOUR VISIT</span><h2 id="review-title">分享你的體驗</h2></div><button class="icon-button" type="button" data-close-dialog aria-label="關閉">×</button></div><p class="form-intro">請分享實際造訪的資訊。新評論會先進入審核，通過後才公開。</p><label class="field-label">整體評分 <span>選填</span></label><div class="star-picker" role="radiogroup" aria-label="評分 1 到 5 星">${[1,2,3,4,5].map((n)=>`<button type="button" class="star-choice" data-star="${n}" role="radio" aria-checked="false" aria-label="${n} 星">☆</button>`).join("")}</div><input type="hidden" id="rating-value">
      <label class="field-label" for="review-comment">評論內容 <span>選填</span></label><textarea class="text-input text-area" id="review-comment" maxlength="1000" rows="4" placeholder="分享座位、環境或讀書感受"></textarea><label class="field-label" for="visited-date">到訪日期 <span>選填</span></label><input class="text-input" type="date" id="visited-date" max="${todayTaipei()}"><label class="field-label" for="review-photos">評論照片 <span>選填・最多 3 張，每張 5 MB</span></label><input class="file-input" type="file" id="review-photos" accept="image/jpeg,image/png,image/webp" multiple><small class="field-hint">僅接受 JPEG、PNG、WebP。照片檔案只在本機檢查，不會上傳到雲端。</small><div id="photo-preview" class="photo-preview"></div><div class="form-error" id="review-error" role="alert"></div><div class="dialog-actions"><button class="button button-outline" type="button" data-close-dialog>取消</button><button class="button button-primary" type="submit">送出審核</button></div></form></dialog>
  <dialog class="app-dialog form-dialog" id="report-dialog"><form id="report-form" novalidate><div class="dialog-heading"><div><span class="eyebrow">HELP US KEEP IT ACCURATE</span><h2>提交回報</h2></div><button class="icon-button" type="button" data-close-dialog aria-label="關閉">×</button></div><p class="form-intro">選擇回報原因並補充說明。正式店家資料不會因回報直接改動。</p><input type="hidden" id="report-type"><input type="hidden" id="report-target"><label class="field-label" for="report-reason">回報原因 <span>必填</span></label><select class="text-input" id="report-reason" required><option value="">請選擇原因</option>${REPORT_REASONS.map((reason)=>`<option>${esc(reason)}</option>`).join("")}</select><label class="field-label" for="report-details">補充說明 <span>選填</span></label><textarea class="text-input text-area" id="report-details" maxlength="600" rows="4" placeholder="提供管理者核對的線索"></textarea><div class="form-error" id="report-error" role="alert"></div><div class="dialog-actions"><button class="button button-outline" type="button" data-close-dialog>取消</button><button class="button button-primary" type="submit">送出回報</button></div></form></dialog>`);
  document.querySelector("#app").insertAdjacentHTML("beforeend", `<dialog class="app-dialog" id="delete-review-dialog"><div class="dialog-heading"><div><span class="eyebrow">DELETE YOUR REVIEW</span><h2>刪除這則評論？</h2></div><button class="icon-button" data-close-dialog aria-label="關閉">×</button></div><p class="dialog-copy">刪除後你可以重新撰寫一則評論。</p><div class="dialog-actions"><button class="button button-outline" data-close-dialog>保留評論</button><button class="button button-primary" data-confirm-delete-review>刪除評論</button></div></dialog>`);
  renderReviewComposer();
}
function renderReviewComposer() {
  const mine = reviewService.own(cafe.id, user.uid);
  document.querySelector("#review-form-slot").innerHTML = mine ? `<div class="own-review-banner"><div><span class="status-pill status-${mine.status}">${{pending:"待審核",approved:"已公開",rejected:"未通過",hidden:"已隱藏"}[mine.status] || "待審核"}</span><strong>你已分享過這間店</strong><p>每人每間店保留一則評論，可以編輯更新。</p></div><button class="button button-primary" id="open-review">${mine.status === "pending" ? "編輯評論" : "更新評論"}</button></div>` : `<div class="review-cta"><div><strong>去過這間店嗎？</strong><span>分享你的實際體驗，幫助下一位讀者。</span></div><button class="button button-primary" id="open-review">寫一則評論</button></div>`;
  document.querySelector("#open-review")?.addEventListener("click", () => openReview(mine));
}
function openReview(mine = null) {
  const dialog = document.querySelector("#review-dialog"); const form = document.querySelector("#review-form"); form.reset(); document.querySelector("#rating-value").value = mine?.rating || ""; document.querySelector("#review-title").textContent = mine ? "編輯你的評論" : "分享你的體驗"; document.querySelector("#review-comment").value = mine?.comment || ""; document.querySelector("#visited-date").value = mine?.visitedAt || ""; document.querySelector("#review-error").textContent = ""; document.querySelector("#photo-preview").innerHTML = (mine?.photos || []).map((photo) => `<span class="photo-chip">▧ ${esc(photo.name)} <small>已附加</small></span>`).join(""); setStars(mine?.rating || 0); dialog.showModal();
}
function setStars(value) { document.querySelectorAll("[data-star]").forEach((button) => { const selected = Number(button.dataset.star) <= Number(value); button.textContent = selected ? "★" : "☆"; button.setAttribute("aria-checked", String(Number(button.dataset.star) === Number(value))); button.classList.toggle("is-selected", selected); }); }
function bindDetailActions() {
  document.addEventListener("click", (event) => {
    const star = event.target.closest("[data-star]");
    if (star) { document.querySelector("#rating-value").value = star.dataset.star; setStars(star.dataset.star); }
    const reportButton = event.target.closest("[data-report-type]");
    if (reportButton) { document.querySelector("#report-type").value = reportButton.dataset.reportType; document.querySelector("#report-target").value = reportButton.dataset.targetId; document.querySelector("#report-error").textContent = ""; document.querySelector("#report-dialog").showModal(); }
    if (event.target.closest("[data-edit-review]")) openReview(reviewService.own(cafe.id, user.uid));
    if (event.target.closest("[data-delete-review]")) document.querySelector("#delete-review-dialog").showModal();
    if (event.target.closest("[data-confirm-delete-review]")) { document.querySelector("#delete-review-dialog").close(); reviewService.remove(cafe.id, user.uid); toast("評論已刪除。"); renderDetail(); }
    if (event.target.closest("[data-close-dialog]")) event.target.closest("dialog")?.close();
  });
  document.addEventListener("change", (event) => {
    if (!event.target.matches("#review-photos")) return;
    const files = [...event.target.files]; const error = mockStorageService.validate(files);
    document.querySelector("#review-error").textContent = error;
    document.querySelector("#photo-preview").innerHTML = files.map((file) => `<span class="photo-chip">▧ ${esc(file.name)} <small>${(file.size/1024/1024).toFixed(1)} MB</small></span>`).join("");
    if (error) { event.target.value = ""; document.querySelector("#photo-preview").innerHTML = ""; }
  });
  document.addEventListener("submit", async (event) => {
    if (event.target.id !== "review-form") return;
    event.preventDefault(); const error = document.querySelector("#review-error"); const photosInput = document.querySelector("#review-photos"); const files = [...photosInput.files];
    if (!document.querySelector("#rating-value").value && !document.querySelector("#review-comment").value.trim()) { error.textContent = "請至少填寫星等或評論內容。"; return; }
    const photoError = mockStorageService.validate(files); if (photoError) { error.textContent = photoError; return; }
    const submitButton = event.target.querySelector('[type="submit"]'); submitButton.disabled = true; submitButton.textContent = "準備照片…";
    try { const previous = reviewService.own(cafe.id, user.uid); const photos = files.length ? await mockStorageService.prepare(files) : previous?.photos || []; reviewService.save({ cafeId: cafe.id, rating: document.querySelector("#rating-value").value || null, comment: document.querySelector("#review-comment").value, visitedAt: document.querySelector("#visited-date").value || "", photos }, user); document.querySelector("#review-dialog").close(); toast(previous ? "評論已更新，已重新送審。" : "評論已送出，待管理者審核。"); renderDetail(); } catch (err) { error.textContent = err.message; submitButton.disabled = false; submitButton.textContent = "送出審核"; }
  });
  document.addEventListener("submit", (event) => {
    if (event.target.id !== "report-form") return;
    event.preventDefault(); const reason = document.querySelector("#report-reason").value; if (!reason) { document.querySelector("#report-error").textContent = "請選擇回報原因。"; return; }
    reportService.create({ targetType: document.querySelector("#report-type").value, cafeId: cafe.id, targetId: document.querySelector("#report-target").value, reason, details: document.querySelector("#report-details").value.trim() }, user);
    document.querySelector("#report-dialog").close(); document.querySelector("#report-form").reset(); toast("回報已送出，管理者將進行核對。");
  });
}
