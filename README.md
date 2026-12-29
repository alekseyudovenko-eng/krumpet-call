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
