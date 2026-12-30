// Селфи с ИИ-обработкой эмоций — тот же бэкенд-паттерн, что у бота «Крумпет»:
// маленький отдельный Cloudflare Worker, адрес которого задаётся в config.js.
import { SELFIE_URL } from './config.js';

export const EMOTIONS = [
  { id: 'smile', title: 'Искренняя улыбка' },
  { id: 'smirk', title: 'Лёгкая ухмылка' },
  { id: 'surprise', title: 'Удивление' },
  { id: 'pensive', title: 'Задумчивость' },
  { id: 'drama', title: 'Драматичная грусть' },
  { id: 'confident', title: 'Уверенный взгляд' },
  { id: 'laugh', title: 'Смех' },
];

export const DEFAULT_INTENSITY = 70;
export const enabled = () => !!SELFIE_URL;

export async function transform(photoBlob, emotion, intensity, width, height, signal) {
  const form = new FormData();
  form.append('photo', photoBlob, 'selfie.jpg');
  form.append('emotion', emotion);
  form.append('intensity', String(intensity));
  form.append('width', String(width));
  form.append('height', String(height));
  const response = await fetch(SELFIE_URL, { method: 'POST', body: form, signal });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error ?? 'Что-то пошло не так. Попробуй ещё раз.');
  return (await fetch(`data:${body.mime_type};base64,${body.data}`)).blob();
}
