// Адрес ИИ-бота Крумпета (worker/companion.js в репозитории FamilyLink) — тот же бот, что в старом приложении.
export const COMPANION_URL = 'https://silent-wind-cd31.aleksey-udovenko.workers.dev';

// Адрес Worker'а для обработки селфи (worker/selfie.js).
export const SELFIE_URL = 'https://selfie.aleksey-udovenko.workers.dev';

// Свой проект Supabase — используется как сервер поиска собеседника (Realtime) в net.js вместо
// публичного 0.peerjs.com и воркеров на workers.dev: у части российских провайдеров они не отвечают,
// а отдельная Edge Function как сигнальный сервер (пробовали раньше) держит WebSocket недолго и не
// шарит память между инстансами — для игры в "найти друг друга" не годится, а Realtime как раз для этого.
export const SUPABASE_URL = 'https://mqwtegmpfzpbgatxlbuh.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_9V2byUhi5JxpdqJWUZo3vA_l_g07BCA';

// iceServers для WebRTC (используются и в net.js напрямую, и в старом PeerJS-коде ниже —
// он ещё нужен для подключения нового устройства по коду и для диагностики связи).
export const PEER_CONFIG = {
  config: {
    sdpSemantics: 'unified-plan',
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun.rtc.yandex.net:3478' },
      { urls: 'stun:stun.nextcloud.com:3478' },
      { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
      // Open Relay (Metered): turns: на 443 неотличим от обычного HTTPS — помогает, когда
      // блокируют именно UDP/WebRTC (например, в России). Бесплатный план.
      { urls: 'stun:stun.relay.metered.ca:80' },
      { urls: 'turn:global.relay.metered.ca:80', username: '9d180d74b242efa3cbb99798', credential: 'LOWbz77YSHsemWuX' },
      { urls: 'turn:global.relay.metered.ca:80?transport=tcp', username: '9d180d74b242efa3cbb99798', credential: 'LOWbz77YSHsemWuX' },
      { urls: 'turn:global.relay.metered.ca:443', username: '9d180d74b242efa3cbb99798', credential: 'LOWbz77YSHsemWuX' },
      { urls: 'turns:global.relay.metered.ca:443?transport=tcp', username: '9d180d74b242efa3cbb99798', credential: 'LOWbz77YSHsemWuX' },
    ],
  },
};

// Только для автотестов: подмена адреса сервера поиска собеседника на локальный (не используется в проде).
export function peerConfig() {
  try {
    const override = localStorage.getItem('kc-peer-override');
    if (override) return { ...PEER_CONFIG, ...JSON.parse(override) };
  } catch { /* ignore */ }
  return PEER_CONFIG;
}

// Два фиксированных устройства, два фиксированных имени — настройка происходит один раз через
// личную ссылку вида ?me=dad#s=<секрет>, дальше на экране только кнопка вызова, без форм и кодов.
export const IDENTITIES = {
  dad: { me: 'Папа', partner: 'Катя' },
  daughter: { me: 'Катя', partner: 'Папа' },
};

export const otherWho = (who) => Object.keys(IDENTITIES).find((k) => k !== who);
