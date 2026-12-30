// Привязка нового устройства коротким кодом вместо длинной ссылки.
// Код — это временный (несколько минут) one-time секрет для передачи настоящего секрета по PeerJS.
import { Peer } from 'peerjs';
import { peerConfig } from './config.js';

const idOf = (code) => `kcr-pair-${code}`;

export function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Устройство, которое уже настроено, показывает код и ждёт подключения нового устройства.
export function hostPairing(code, payload, { onJoined, onError } = {}) {
  let closed = false;
  const peer = new Peer(idOf(code), peerConfig());
  const timeout = setTimeout(() => { if (!closed) stop(); onError?.(new Error('timeout')); }, 5 * 60 * 1000);

  peer.on('connection', (conn) => {
    conn.on('open', () => {
      conn.send(JSON.stringify(payload));
      setTimeout(() => { conn.close(); stop(); onJoined?.(); }, 800);
    });
  });
  peer.on('error', (e) => { if (!closed) onError?.(e); });

  function stop() {
    closed = true;
    clearTimeout(timeout);
    peer.destroy();
  }
  return stop;
}

// Новое устройство вводит код и получает секрет + свою роль.
export function joinPairing(code) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(peerConfig());
    const timer = setTimeout(() => { cleanup(); reject(new Error('timeout')); }, 15000);
    function cleanup() { clearTimeout(timer); peer.destroy(); }
    peer.on('open', () => {
      const conn = peer.connect(idOf(code), { reliable: true });
      conn.on('data', (data) => {
        try { resolve(JSON.parse(data)); } catch (e) { reject(e); }
        cleanup();
      });
      conn.on('error', (e) => { cleanup(); reject(e); });
    });
    peer.on('error', (e) => { cleanup(); reject(e); });
  });
}
