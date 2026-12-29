// Настройки соединения: тот же бесплатный публичный брокер PeerJS для поиска собеседника,
// сами видео/звук/сообщения идут напрямую между устройствами (P2P WebRTC).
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

// Два фиксированных устройства, два фиксированных имени — настройка происходит один раз через
// личную ссылку вида ?me=dad#s=<секрет>, дальше на экране только кнопка вызова, без форм и кодов.
export const IDENTITIES = {
  dad: { me: 'Папа', partner: 'Катя' },
  daughter: { me: 'Катя', partner: 'Папа' },
};
