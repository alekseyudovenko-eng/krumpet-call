# Крумпет Call

Видеозвонки для семьи — React + Tailwind CSS v4 + Lucide, в стиле «Quiet Luxury».

Прямое P2P-соединение (WebRTC через PeerJS), без сервера для самих звонков: сигналинг идёт через публичный брокер PeerJS, соединение — напрямую между устройствами (через STUN, а если сеть мешает — через TURN).

## Разработка

```bash
npm install
npm run dev
```

## Сборка

```bash
npm run build
npm run preview
```

Автоматически собирается и публикуется на GitHub Pages при пуше в `main` (см. `.github/workflows/deploy.yml`).

## Селфи с ИИ (необязательно)

Функция «Селфи» рисует весёлую мультяшную версию фото (Google Gemini). Это платный внешний сервис,
поэтому ключ нельзя хранить в браузере — нужен свой бесплатный помощник в Cloudflare, один раз:

1. Ключ Gemini: [aistudio.google.com/apikey](https://aistudio.google.com/apikey) (для картинок может
   понадобиться включить оплату в Google AI Studio).
2. [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → шаблон
   Hello World → **Deploy**.
3. **Edit code**: замените всё на содержимое `worker/selfie.js` → **Deploy**.
4. В настройках Worker'а: **Settings → Variables and Secrets** → добавьте секрет `GEMINI_API_KEY`
   со своим ключом.
5. Адрес Worker'а (`https://….workers.dev`) впишите в `SELFIE_URL` в `src/lib/config.js` — пока там
   пусто, пункт «Селфи» в приложении скрыт.

Необязательно: `ALLOWED_ORIGIN` (если сайт на своём домене, не на `github.io`), `MAX_PER_HOUR`
(часовой лимит картинок, по умолчанию 30), `IMAGE_MODEL`. Счётчик лимита живёт в памяти Worker'а
и не требует базы данных — для семейного использования этого достаточно.
