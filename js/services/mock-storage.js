const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

export const mockStorageService = {
  validate(files) {
    if (files.length > 3) return "每則評論最多上傳 3 張照片。";
    if (files.some((file) => !ACCEPTED_TYPES.has(file.type))) return "檔案格式不符，請選擇 JPEG、PNG 或 WebP。";
    if (files.some((file) => file.size > MAX_BYTES)) return "照片不可超過 5 MB。";
    return "";
  },
  async prepare(files) {
    const error = this.validate(files);
    if (error) throw new Error(error);
    return Promise.all(files.map(async (file) => ({
      name: file.name,
      type: file.type,
      size: file.size,
      preview: await makePreview(file),
    })));
  },
};

async function makePreview(file) {
  if (!globalThis.createImageBitmap) throw new Error("此瀏覽器無法預覽照片，請改用 Chrome 或 Safari 最新版。");
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 960 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    context.fillStyle = "#fff"; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const preview = canvas.toDataURL("image/webp", 0.76);
    if (!preview.startsWith("data:image/webp;base64,")) throw new Error("無法建立本機照片預覽，請改用 JPEG 或 PNG。");
    return preview;
  } finally { bitmap.close?.(); }
}
