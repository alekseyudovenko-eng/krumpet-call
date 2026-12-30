// Захват кадра с камеры и подготовка фото из галереи — всё прямо в браузере,
// на сервер уходит уже готовый, обрезанный и повёрнутый JPEG.
export const MAX_SIDE = 2048;

export function canvasToBlob(canvas) {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Не удалось сохранить кадр'))), 'image/jpeg', 0.92),
  );
}

// Кадр из видео ровно в тех границах, которые видны в видоискателе (object-cover).
export async function captureFrame(video, mirrored) {
  const { videoWidth: vw, videoHeight: vh, clientWidth, clientHeight } = video;
  const ratio = clientWidth / clientHeight;
  const width = Math.min(vw, vh * ratio);
  const height = Math.min(vh, vw / ratio);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  const ctx = canvas.getContext('2d');
  if (mirrored) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, (vw - width) / 2, (vh - height) / 2, width, height, 0, 0, canvas.width, canvas.height);
  return canvasToBlob(canvas);
}

// Фото из галереи: поворот по EXIF и уменьшение прямо в браузере.
export async function drawPhoto(source) {
  const bitmap = await createImageBitmap(source, { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}
