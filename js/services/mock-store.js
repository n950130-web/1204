import { DEMO_CAFES, DEMO_REVIEWS } from "./mock-data.js";
import { isFirebaseConfigured, restoreFirebaseSession, signInWithGoogle, signOutFirebase } from "./firebase-auth.js";

const KEYS = {
  users: "campus-cafe.users.v1", cafes: "campus-cafe.cafes.v2", reviews: "campus-cafe.reviews.v2",
  reports: "campus-cafe.reports.v1", favorites: "campus-cafe.favorites.v1", audit: "campus-cafe.audit.v1",
  session: "campus-cafe.session.v1",
};
const clone = (value) => JSON.parse(JSON.stringify(value));
const read = (key, fallback) => {
  try { const value = localStorage.getItem(KEYS[key]); return value ? JSON.parse(value) : clone(fallback); }
  catch { return clone(fallback); }
};
const write = (key, value) => localStorage.setItem(KEYS[key], JSON.stringify(value));
const now = () => new Date().toISOString();
const LEGACY_CAFE_KEYS = ["campus-cafe.cafes.v1", "campus-cafe.reviews.v1"];

export const store = {
  keys: KEYS,
  getSession() { try { return JSON.parse(localStorage.getItem(KEYS.session)); } catch { return null; } },
  setSession(value) { localStorage.setItem(KEYS.session, JSON.stringify(value)); },
  clearSession() { localStorage.removeItem(KEYS.session); },
  getUsers() { return read("users", {}); },
  saveUsers(value) { write("users", value); },
  getCafes() { return read("cafes", DEMO_CAFES); },
  saveCafes(value) { write("cafes", value); },
  getReviews() { return read("reviews", DEMO_REVIEWS); },
  saveReviews(value) { write("reviews", value); },
  getReports() { return read("reports", []); },
  saveReports(value) { write("reports", value); },
  getFavorites() { return read("favorites", {}); },
  saveFavorites(value) { write("favorites", value); },
  getAudit() { return read("audit", []); },
  saveAudit(value) { write("audit", value); },
  resetDemo() { [...Object.values(KEYS), ...LEGACY_CAFE_KEYS].forEach((key) => localStorage.removeItem(key)); },
};

// Firebase Auth persists the Google session; mirror the user for existing page services.
if (isFirebaseConfigured) {
  const firebaseUser = await restoreFirebaseSession();
  if (firebaseUser) store.setSession({ uid: firebaseUser.uid, nickname: firebaseUser.displayName || firebaseUser.email || "Google 使用者", email: firebaseUser.email || "", photoURL: firebaseUser.photoURL || "", role: "user" });
  else store.clearSession();
} else store.clearSession();

export const adminUid = "demo-admin";
export function isAdmin(user = store.getSession()) { return !!user && user.uid === adminUid && user.role === "admin"; }

export const authService = {
  async signIn(role, nickname = "") {
    if (isFirebaseConfigured) {
      if (role !== "user") throw new Error("管理者登入需由 Firebase 專案管理者另行授權，目前僅開放 Google 使用者登入。");
      const firebaseUser = await signInWithGoogle();
      const user = { uid: firebaseUser.uid, nickname: firebaseUser.displayName || firebaseUser.email || "Google 使用者", email: firebaseUser.email || "", photoURL: firebaseUser.photoURL || "", role: "user" };
      store.setSession(user);
      return user;
    }
    const uid = role === "admin" ? adminUid : "demo-student";
    const users = store.getUsers();
    const existing = users[uid];
    const nextNick = (nickname || existing?.nickname || "").trim();
    if (role !== "admin" && (nextNick.length < 2 || nextNick.length > 24)) throw new Error("暱稱請輸入 2–24 個字。");
    const user = { uid, nickname: role === "admin" ? "校園管理員" : nextNick, role: role === "admin" ? "admin" : "user" };
    if (!existing) { users[uid] = { nickname: user.nickname, createdAt: now(), updatedAt: now() }; store.saveUsers(users); }
    store.setSession(user);
    return user;
  },
  async signOut() { await signOutFirebase(); store.clearSession(); },
};

export const cafeService = {
  list({ center = 0, origin = null, query = "", outlet = "all", maxSpend = "", transit = false, includeInactive = false } = {}) {
    const cafes = store.getCafes();
    const normalized = query.trim().toLocaleLowerCase("zh-Hant");
    return cafes.map((cafe) => ({ ...cafe, distance: origin ? distanceKm(origin, cafe) : cafe.distance ?? null })).filter((cafe) => {
      if (!includeInactive && cafe.status !== "active") return false;
      // Do not present records with unknown coordinates as nearby results.
      if (origin && cafe.distance == null) return false;
      if (center && cafe.distance != null && cafe.distance > center) return false;
      if (normalized && !`${cafe.name} ${cafe.area} ${cafe.address}`.toLocaleLowerCase("zh-Hant").includes(normalized)) return false;
      if (outlet !== "all" && cafe.outlets !== outlet) return false;
      if (maxSpend !== "" && (cafe.minSpend == null || cafe.minSpend > Number(maxSpend))) return false;
      if (transit && cafe.transit !== true) return false;
      return true;
    }).sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  },
  get(id) { return store.getCafes().find((cafe) => cafe.id === id) || null; },
  save(data, actor) {
    if (!isAdmin(actor)) throw new Error("只有管理者能維護店家資料。");
    const cafes = store.getCafes();
    const existing = cafes.find((cafe) => cafe.id === data.id);
    const stamp = now();
    const next = { ...(existing || {}), ...data, updatedAt: stamp, updatedBy: actor.uid };
    if (!existing) { next.createdAt = stamp; next.createdBy = actor.uid; }
    if (!next.sourceUrl) next.verifiedAt = "";
    const index = cafes.findIndex((cafe) => cafe.id === next.id);
    if (index < 0) cafes.unshift(next); else cafes[index] = next;
    store.saveCafes(cafes);
    audit(actor, existing ? "更新店家" : "新增店家", next.id, "店家資料已儲存");
    return next;
  },
};

export const favoriteService = {
  list(uid) { return (store.getFavorites()[uid] || []).slice(); },
  has(uid, cafeId) { return this.list(uid).includes(cafeId); },
  toggle(uid, cafeId) {
    const favorites = store.getFavorites();
    const set = new Set(favorites[uid] || []);
    if (set.has(cafeId)) set.delete(cafeId); else set.add(cafeId);
    favorites[uid] = [...set]; store.saveFavorites(favorites);
    return set.has(cafeId);
  },
};

export const reviewService = {
  list(cafeId, { approvedOnly = true } = {}) { return store.getReviews().filter((r) => r.cafeId === cafeId && (!approvedOnly || r.status === "approved")).sort((a, b) => b.createdAt.localeCompare(a.createdAt)); },
  own(cafeId, uid) { return store.getReviews().find((r) => r.cafeId === cafeId && r.uid === uid) || null; },
  save(data, user) {
    const text = (data.comment || "").trim();
    if (!data.rating && !text) throw new Error("請至少填寫星等或評論內容。");
    if (data.rating && (Number(data.rating) < 1 || Number(data.rating) > 5)) throw new Error("星等需介於 1 至 5 星。");
    if ((data.photos || []).length > 3) throw new Error("每則評論最多上傳 3 張照片。");
    const reviews = store.getReviews();
    const previous = reviews.find((r) => r.cafeId === data.cafeId && r.uid === user.uid);
    const next = { id: previous?.id || `review-${crypto.randomUUID()}`, ...data, uid: user.uid, nicknameSnapshot: user.nickname, comment: text, rating: data.rating ? Number(data.rating) : null, status: "pending", createdAt: previous?.createdAt || now(), updatedAt: now(), moderationNote: "", moderatedAt: "", moderatedBy: "" };
    const index = reviews.findIndex((r) => r.id === next.id);
    if (index < 0) reviews.unshift(next); else reviews[index] = next;
    store.saveReviews(reviews);
    return next;
  },
  remove(cafeId, uid) { store.saveReviews(store.getReviews().filter((r) => !(r.cafeId === cafeId && r.uid === uid))); },
  moderate(id, status, note, actor) {
    if (!isAdmin(actor)) throw new Error("只有管理者能審核內容。");
    const reviews = store.getReviews(); const item = reviews.find((r) => r.id === id);
    if (!item) throw new Error("找不到這則評論。");
    item.status = status; item.moderatedAt = now(); item.moderatedBy = actor.uid; item.moderationNote = note || ""; item.updatedAt = now();
    store.saveReviews(reviews); audit(actor, "審核評論", id, status);
    return item;
  },
};

export const reportService = {
  create(data, user) {
    const reports = store.getReports(); const item = { id: `report-${crypto.randomUUID()}`, ...data, reporterUid: user.uid, status: "pending", createdAt: now(), updatedAt: now(), handledBy: "", handledAt: "", resolutionNote: "" };
    reports.unshift(item); store.saveReports(reports); return item;
  },
  update(id, status, note, actor) {
    if (!isAdmin(actor)) throw new Error("只有管理者能處理回報。");
    const reports = store.getReports(); const item = reports.find((r) => r.id === id);
    if (!item) throw new Error("找不到這筆回報。");
    item.status = status; item.updatedAt = now(); item.handledAt = now(); item.handledBy = actor.uid; item.resolutionNote = note || "";
    store.saveReports(reports); audit(actor, "處理回報", id, status);
    return item;
  },
};

function audit(actor, action, targetId, result) {
  const entries = store.getAudit(); entries.unshift({ id: crypto.randomUUID(), actorUid: actor.uid, action, targetId, result, createdAt: now() }); store.saveAudit(entries);
}

function distanceKm(origin, cafe) {
  if (![origin?.lat, origin?.lng, cafe?.lat, cafe?.lng].every(Number.isFinite)) return null;
  const radians = (degrees) => degrees * Math.PI / 180;
  const dLat = radians(cafe.lat - origin.lat); const dLng = radians(cafe.lng - origin.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(origin.lat)) * Math.cos(radians(cafe.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

