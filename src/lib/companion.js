// Крумпет-бот — тот же ИИ-помощник, что в FamilyLink (Cloudflare Worker, см. worker/companion.js там).
// Боту уходят только вопросы к нему и его ответы, обычная переписка никуда не отправляется.
import { COMPANION_URL } from './config.js';

export const enabled = () => !!COMPANION_URL;
export const BOT_NAME = '🧇 Крумпет';

export async function ask(history) {
  const res = await fetch(COMPANION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: history }),
    signal: AbortSignal.timeout(30000),
  });
  if (res.status === 429) throw new Error('Крумпет нашутился и уснул. Разбуди его завтра 😴');
  if (!res.ok) throw new Error('Крумпет задумался и не ответил. Попробуй ещё раз');
  const reply = String((await res.json()).reply ?? '').slice(0, 1200).trim();
  if (!reply) throw new Error('Крумпет задумался и не ответил. Попробуй ещё раз');
  return reply;
}
