// Селфи с весёлой ИИ-обработкой эмоций (Google Gemini). Код для Cloudflare Worker — не часть сайта,
// его нужно один раз вставить в Cloudflare (см. README). Нужен свой ключ GEMINI_API_KEY (платный,
// см. https://aistudio.google.com/apikey) — секрет задаётся в настройках Worker'а, не в коде.
//
// Клиент сам снимает и кадрирует фото (canvas), присылает сюда только: фото + id эмоции + интенсивность
// (0–100). Текст промпта для нейросети собирается здесь, на сервере — с клиента произвольный текст
// не принимается, это защита от того, чтобы попросить модель сделать что-то другое.

const MAX_UPLOAD = 15 * 1024 * 1024;
const DEFAULT_MODEL = 'gemini-3-pro-image-preview';
const RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9', '21:9'];

const PROMPT_PARTS = {
  smile: {
    mood: 'a big, warm, heartfelt smile with sparkling eyes',
    gags: ['a tiny sun peeking over the shoulder', 'a golden retriever smiling exactly the same way', 'a coffee mug smiling as if it were Monday\'s hero'],
  },
  smirk: {
    mood: 'a knowing little smirk with one raised eyebrow',
    gags: ['a cartoon fox winking nearby', 'a cat in a business suit who clearly knows the same secret', 'a banana wearing sunglasses'],
  },
  surprise: {
    mood: 'enormous surprise: round eyes and a wide open mouth',
    gags: ['a penguin on a skateboard rolling past', 'a utility bill unrolling all the way to the floor', 'a friendly whale floating in the sky'],
  },
  pensive: {
    mood: 'over-the-top deep thinking: one raised eyebrow and eyes looking up',
    gags: ['a thought bubble asking where the reading glasses are, drawn as pictures only', 'cartoon gears and a light bulb above the head', 'an owl in glasses thinking along'],
  },
  drama: {
    mood: 'comically theatrical sadness, like a soap opera finale: huge puppy eyes and a wobbly pout',
    gags: ['a tiny rain cloud hovering just over the head', 'the last slice of pizza flying away on little wings', 'a hamster playing a very small violin'],
  },
  confident: {
    mood: 'a superhero-style confident look with a raised chin and a determined gaze',
    gags: ['a cape made of a bath towel fluttering behind', 'a duckling posing just as proudly', 'a golden movie-premiere spotlight'],
  },
  laugh: {
    mood: 'uncontrollable joyful laughter with happy closed eyes',
    gags: ['confetti bursting everywhere', 'a flock of giggling cartoon ducks', 'a bouncy castle made of jelly'],
  },
};

const strength = (intensity) => (intensity < 35 ? 'gently and subtly' : intensity < 75 ? 'clearly and cheerfully' : 'in a wildly exaggerated, extra funny way');

function buildPrompt(emotion, intensity) {
  const { mood, gags } = PROMPT_PARTS[emotion];
  const gag = gags[Math.floor(Math.random() * gags.length)];
  return (
    'Edit the attached selfie of an adult into a bright, witty cartoon caricature. ' +
    'The result must be really funny and good-natured, with grown-up humour. ' +
    `Show ${mood}, expressed ${strength(intensity)}. Add ${gag}. ` +
    'Keep the person recognizable: same face shape, hair, age and skin tone. Keep the same clothes, pose and framing. ' +
    'No nudity or sexual content, nothing violent or humiliating; no weapons, no text, no added real people.'
  );
}

// Ближайшие к оригиналу пропорции из поддерживаемых моделью, чтобы шторка «До / После» совпадала.
function aspectRatio(width, height) {
  const distance = (ratio) => {
    const [w, h] = ratio.split(':').map(Number);
    return Math.abs(Math.log(width / height / (w / h)));
  };
  return RATIOS.reduce((best, ratio) => (distance(ratio) < distance(best) ? ratio : best));
}

// Общий часовой лимит на весь Worker: защищает ключ Gemini, бьёт по деньгам при сбое или спаме.
// Живёт в памяти процесса Worker'а (сбрасывается при перезапуске изолята — для семейного
// использования этого достаточно, без отдельной базы данных).
const HOUR = 60 * 60 * 1000;
let recent = [];
function reserve(limit) {
  const now = Date.now();
  recent = recent.filter((t) => t > now - HOUR);
  if (recent.length >= limit) return false;
  recent.push(now);
  return true;
}

// String.fromCharCode(...bytes) падает на больших буферах (превышает лимит аргументов движка) —
// настоящие фото с телефона в несколько сотен КБ/МБ как раз попадают под это; конвертируем кусками.
function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  return btoa(binary);
}

async function editPhoto(env, photoB64, mimeType, prompt, ratio) {
  const model = env.IMAGE_MODEL || DEFAULT_MODEL;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType, data: photoB64 } }] }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: ratio } },
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    const err = new Error(body || `gemini http ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const data = await res.json();
  const part = data?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
  return part ? { data: part.inlineData.data, mimeType: part.inlineData.mimeType || 'image/png' } : null;
}

const fail = (headers, status, error) => Response.json({ error }, { status, headers });
const NO_PICTURE = 'Картинка не получилась. Попробуй другое фото или другую эмоцию.';
const LATER = 'Волшебство не сработало. Попробуй ещё раз чуть позже.';

function explain(status) {
  if (status === 429) return [429, 'Квота Gemini исчерпана. Проверь лимиты и оплату в Google AI Studio.'];
  if (status === 401 || status === 403) return [502, 'Gemini не принял ключ. Проверь GEMINI_API_KEY.'];
  if (status === 404) return [502, 'Модель недоступна. Задай другую в IMAGE_MODEL.'];
  if (status === 400) return [422, 'Gemini отклонил запрос.'];
  return [502, LATER];
}

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || 'https://alekseyudovenko-eng.github.io';
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.headers.get('Origin') !== origin) return fail(headers, 403, 'forbidden');
    if (request.method !== 'POST') return fail(headers, 405, 'method not allowed');
    if (!env.GEMINI_API_KEY) return fail(headers, 503, 'Не задан GEMINI_API_KEY.');
    if (Number(request.headers.get('content-length')) > MAX_UPLOAD + 10_000) return fail(headers, 413, 'Файл больше 15 МБ.');

    let form;
    try { form = await request.formData(); } catch { return fail(headers, 400, 'Некорректный запрос.'); }
    const emotion = form.get('emotion');
    const intensity = Number(form.get('intensity') ?? 70);
    const file = form.get('photo');
    const width = Number(form.get('width'));
    const height = Number(form.get('height'));
    if (!PROMPT_PARTS[emotion]) return fail(headers, 400, 'Неизвестная эмоция.');
    if (!(intensity >= 0 && intensity <= 100)) return fail(headers, 400, 'Неверная интенсивность.');
    if (!(file instanceof File)) return fail(headers, 400, 'Нет фотографии.');
    if (file.size > MAX_UPLOAD) return fail(headers, 413, 'Файл больше 15 МБ.');
    if (!reserve(Number(env.MAX_PER_HOUR) || 30)) return fail(headers, 429, 'Слишком много картинок за этот час. Попробуй позже.');

    try {
      const buf = await file.arrayBuffer();
      const b64 = toBase64(buf);
      const ratio = width && height ? aspectRatio(width, height) : '1:1';
      const image = await editPhoto(env, b64, file.type || 'image/jpeg', buildPrompt(emotion, intensity), ratio);
      if (!image) return fail(headers, 422, NO_PICTURE);
      return Response.json({ mime_type: image.mimeType, data: image.data }, { headers });
    } catch (e) {
      const [code, message] = explain(e.status);
      return fail(headers, code, message);
    }
  },
};
