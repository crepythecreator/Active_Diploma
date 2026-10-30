import type { AvatarCrop } from "@/entities/user";

/** Сторона готового кадра: хватает для пропуска (до ~160px) на экранах с плотностью 3x */
const AVATAR_SIZE = 512;
/** Исходник для перекадрирования - не больше 1600px по длинной стороне */
const ORIGINAL_MAX = 1600;
/** Больше - скорее всего не фото; такой не читаем */
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export const MAX_ZOOM = 4;
export const CENTER_CROP: AvatarCrop = { cx: 0.5, cy: 0.5, zoom: 1 };

export class AvatarError extends Error {}

type Source = HTMLImageElement | ImageBitmap;

const sizeOf = (image: Source) =>
  image instanceof HTMLImageElement ? { w: image.naturalWidth, h: image.naturalHeight } : { w: image.width, h: image.height };

/** Сторона кадра в пикселях исходника: при zoom 1 - короткая сторона целиком */
export const cropSide = (w: number, h: number, zoom: number) => Math.min(w, h) / zoom;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Кадр не выходит за края исходника, увеличение - от 1 до MAX_ZOOM */
export function clampCrop(crop: AvatarCrop, w: number, h: number): AvatarCrop {
  const zoom = clamp(crop.zoom, 1, MAX_ZOOM);
  const half = cropSide(w, h, zoom) / 2;
  return { zoom, cx: clamp(crop.cx, half / w, 1 - half / w), cy: clamp(crop.cy, half / h, 1 - half / h) };
}

/** JPEG на белом фоне (прозрачный PNG - не на чёрном) */
async function toJpeg(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  draw(context);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
  if (!blob) throw new AvatarError("Не удалось подготовить фото");
  return blob;
}

/** Исходник не больше 1600px; поворот по EXIF (фото с телефона) createImageBitmap учитывает сам */
async function downscale(image: Source): Promise<Blob> {
  const { w, h } = sizeOf(image);
  const scale = Math.min(1, ORIGINAL_MAX / Math.max(w, h));
  const width = Math.round(w * scale);
  const height = Math.round(h * scale);
  return toJpeg(width, height, (context) => context.drawImage(image, 0, 0, width, height));
}

/** Выбранный файл → исходник для кадрирования (проверка типа и размера) */
export async function readOriginal(file: File): Promise<Blob> {
  if (!TYPES.includes(file.type)) throw new AvatarError("Подойдёт JPG, PNG или WebP");
  if (file.size > MAX_SOURCE_BYTES) throw new AvatarError("Файл больше 20 МБ");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new AvatarError("Не удалось открыть изображение");
  }
  try {
    return await downscale(bitmap);
  } finally {
    bitmap.close();
  }
}

/** Исходник из уже загруженной картинки - для старых фото без сохранённого исходника */
export const originalFromImage = (image: HTMLImageElement) => downscale(image);

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new AvatarError("Не удалось открыть изображение"));
    image.src = src;
  });
}

/** Готовый квадрат 512px по кадру */
export function renderCrop(image: HTMLImageElement, crop: AvatarCrop): Promise<Blob> {
  const { w, h } = sizeOf(image);
  const side = cropSide(w, h, crop.zoom);
  const size = Math.round(Math.min(AVATAR_SIZE, side));
  return toJpeg(size, size, (context) =>
    context.drawImage(image, crop.cx * w - side / 2, crop.cy * h - side / 2, side, side, 0, 0, size, size),
  );
}
