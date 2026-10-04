const MAX_EDGE = 512;
const JPEG_QUALITY = 0.88;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image-load"));
    img.src = src;
  });
}

/** Resize and compress for embedding in cap SVG / design JSON. */
export async function normalizeLogoImageDataUrl(source: string): Promise<string> {
  const img = await loadImage(source);
  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(img, 0, 0, w, h);
  const png = canvas.toDataURL("image/png");
  if (png.length > 600_000) {
    return canvas.toDataURL("image/jpeg", JPEG_QUALITY);
  }
  return png;
}

export async function readLogoImageFile(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("not-image");
  }
  const blobUrl = URL.createObjectURL(file);
  try {
    return await normalizeLogoImageDataUrl(blobUrl);
  } finally {
    URL.revokeObjectURL(blobUrl);
  }
}

export async function readLogoImageFromClipboard(data: DataTransfer): Promise<string | null> {
  const file = data.files?.[0] ?? [...data.items].find((item) => item.type.startsWith("image/"))?.getAsFile();
  if (file) {
    return readLogoImageFile(file);
  }
  return null;
}
