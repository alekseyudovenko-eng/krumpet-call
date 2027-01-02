// Проверка связи: показывает, на каком шаге обрывается соединение, и не глушит ли сеть именно звук.
// В отчёт не попадают ни адреса устройств, ни код комнаты.
import { createClient } from '@supabase/supabase-js';
import { PEER_CONFIG, SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';

const TIMEOUT = 8000;
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('');

// Пробует получить от сервера адрес нужного типа: srflx (ответил STUN) или relay (работает TURN)
function probe(server, type) {
  return new Promise((resolve) => {
    let pc, timer;
    const started = Date.now();
    const done = (ok) => { clearTimeout(timer); pc?.close(); resolve(ok ? Date.now() - started : null); };
    try {
      pc = new RTCPeerConnection({ iceServers: [server], iceTransportPolicy: type === 'relay' ? 'relay' : 'all' });
      timer = setTimeout(() => done(false), TIMEOUT);
      pc.onicecandidate = (e) => {
        if (!e.candidate) done(false);
        else if (e.candidate.candidate.includes(` typ ${type}`)) done(true);
      };
      pc.createDataChannel('probe');
      pc.createOffer().then((offer) => pc.setLocalDescription(offer)).catch(() => done(false));
    } catch { done(false); }
  });
}

// Сервер поиска собеседника — теперь Supabase Realtime (см. net.js), а не публичный PeerJS-брокер.
function signaling() {
  return new Promise((resolve) => {
    let settled = false;
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    const channel = supabase.channel(`kcr-check-${uid()}`);
    const done = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      channel.unsubscribe();
      resolve(ok);
    };
    const timer = setTimeout(() => done(false), TIMEOUT);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') done(true);
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') done(false);
    });
  });
}

async function site() {
  try { return (await fetch(`${import.meta.env.BASE_URL}manifest.webmanifest?check=${Date.now()}`, { cache: 'no-store' })).ok; }
  catch { return false; }
}

// Как сейчас соединены два устройства: напрямую или через посредника
async function route(connection) {
  const stats = await connection.peerConnection.getStats();
  let pair;
  for (const s of stats.values()) if (s.type === 'transport') pair = stats.get(s.selectedCandidatePairId);
  pair ??= [...stats.values()].find((s) => s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded');
  if (!pair) return '';
  const relay = [pair.localCandidateId, pair.remoteCandidateId].some((id) => stats.get(id)?.candidateType === 'relay');
  const ping = pair.currentRoundTripTime;
  return (relay ? 'через сервер-посредник' : 'напрямую') + (ping ? `, задержка ${Math.round(ping * 1000)} мс` : '');
}

// Сколько пакетов звука и видео реально прошло за секунду — отдельно отправка и приём
async function mediaRate(pc) {
  const before = await pc.getStats();
  await new Promise((r) => setTimeout(r, 1000));
  const after = await pc.getStats();
  const delta = (id, field) => {
    const a = before.get(id)?.[field], b = after.get(id)?.[field];
    return typeof a === 'number' && typeof b === 'number' ? Math.max(0, b - a) : 0;
  };
  const rate = { in: { audio: 0, video: 0 }, out: { audio: 0, video: 0 } };
  for (const s of after.values()) {
    const kind = s.kind ?? s.mediaType;
    if (kind !== 'audio' && kind !== 'video') continue;
    if (s.type === 'inbound-rtp') rate.in[kind] = delta(s.id, 'packetsReceived');
    else if (s.type === 'outbound-rtp') rate.out[kind] = delta(s.id, 'packetsSent');
  }
  return rate;
}

// Запускает полную проверку и по ходу зовёт onLine(title, status) для каждого пункта отчёта
export async function runCheck({ netReady, connection, activePC }, onLine) {
  const line = async (title, promise, notes) => {
    const value = await promise;
    const ok = value !== null && value !== false;
    onLine(title, ok, notes[ok ? 0 : 1] ?? '');
    return ok;
  };

  const servers = PEER_CONFIG.config?.iceServers ?? [];
  const list = (kind) => servers.flatMap((s) => [s.urls].flat().filter((u) => u.startsWith(kind)).map((urls) => ({ ...s, urls })));
  const host = (s) => s.urls.split(':')[1];

  const [siteOk, serverOk, stun, turn] = await Promise.all([
    line('Сайт приложения', site(), ['открывается', 'не открывается']),
    line('Сервер поиска собеседника', signaling(), ['отвечает', 'не отвечает']),
    Promise.all(list('stun:').map((s) => line(`STUN ${host(s)}`, probe(s, 'srflx'), ['отвечает', 'не отвечает']))),
    Promise.all(list('turn').map((s) => line(`TURN ${host(s)}`, probe(s, 'relay'), ['работает', 'не работает']))),
  ]);

  const routeInfo = netReady ? await route(connection).catch(() => '') : 'сейчас не в сети';
  onLine('Связь с собеседником', netReady, routeInfo);

  const pc = activePC?.();
  let mediaOk = true;
  if (pc) {
    try {
      const { in: inn, out } = await mediaRate(pc);
      mediaOk = inn.audio > 0;
      onLine('Звук и видео прямо сейчас (идёт звонок)', mediaOk,
        `я отправляю: звук ${out.audio}/с, видео ${out.video}/с · от собеседника получаю: звук ${inn.audio}/с, видео ${inn.video}/с`);
    } catch { onLine('Звук и видео прямо сейчас (идёт звонок)', false, 'не удалось измерить'); }
  }

  const verdict =
    pc && !mediaOk ? 'Видео от собеседника идёт, а звук — нет: похоже, эта сеть глушит именно голосовой трафик (так бывает при блокировках). Попробуйте другую сеть на той стороне, где нет звука.' :
    !siteOk ? 'Сайт недоступен: проверьте интернет. Возможно, эта сеть его не пропускает.'
    : !serverOk ? 'Не отвечает сервер поиска, поэтому устройства не найдут друг друга. Попробуйте другую сеть (Wi-Fi или мобильную).'
    : netReady ? 'Всё в порядке, вы на связи.'
    : !stun.some(Boolean) && !turn.some(Boolean) ? 'Эта сеть не пропускает видеосвязь. Попробуйте другую сеть.'
    : !turn.some(Boolean) ? 'Сервер-посредник недоступен: в некоторых сетях соединения не будет. Если собеседник открыл приложение, а связи нет, попробуйте другую сеть.'
    : 'С этой стороны всё готово. Пусть собеседник откроет приложение и тоже проверит связь.';

  return verdict;
}
