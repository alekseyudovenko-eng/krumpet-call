// Соединение двух устройств напрямую (WebRTC), без фреймворка — подключается React-хуком.
// Поиск собеседника (сигналинг) идёт через Supabase Realtime (тот же supabase.co, что уже
// подтверждён рабочим из РФ) — вместо PeerJS и его брокера 0.peerjs.com/workers.dev, которые
// у части российских провайдеров не отвечают. Само видео/звук/сообщения по-прежнему идут
// напрямую между устройствами (P2P WebRTC), Supabase их не видит и не хранит.
//
// Роль ("a"/"b") теперь не гонка, а берётся напрямую из личности устройства (dad/daughter) —
// это упрощает много прежней логики гонки за id. "a" всегда создаёт первое предложение (offer),
// "b" всегда отвечает. Один RTCPeerConnection держит и канал данных (чат/игры/звонок-приглашение),
// и сами медиа-дорожки звонка — отдельного "MediaConnection", как в PeerJS, больше нет: трек звонка
// просто добавляется/убирается на лету (renegotiation), а сигналинг для этого идёт уже через сам
// канал данных, не через Supabase (тот нужен только один раз — чтобы вообще встретиться).
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, peerConfig } from './config.js';

const enc = new TextEncoder();
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const uid = () => hex(crypto.getRandomValues(new Uint8Array(12)));

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}

// Обёртка над медиа-треками конкретного звонка в духе прежнего PeerJS MediaConnection
// (call.on('stream'/'close'), call.answer(stream), call.close(), call.peerConnection),
// чтобы не переписывать useCall.js.
function makeCallHandle(pc) {
  const listeners = { stream: [], close: [] };
  let closed = false;
  let lastStream = null;
  return {
    peerConnection: pc,
    on(event, fn) {
      listeners[event]?.push(fn);
      if (event === 'stream' && lastStream) fn(lastStream);
    },
    _emitStream(stream) { lastStream = stream; listeners.stream.forEach((fn) => fn(stream)); },
    _emitClose() { if (!closed) { closed = true; listeners.close.forEach((fn) => fn()); } },
    close() {
      if (closed) return;
      closed = true;
      pc.getSenders().forEach((s) => { if (s.track) { s.track.stop(); try { pc.removeTrack(s); } catch { /* ignore */ } } });
    },
  };
}

export async function createNet({ secret, name, who, on }) {
  // Отдельное пространство комнат от других приложений, использующих тот же секрет/брокер.
  const room = hex(await crypto.subtle.digest('SHA-256', enc.encode('krumpet-call-react:' + secret))).slice(0, 32);
  const role = who === 'dad' ? 'a' : 'b';
  const otherRole = role === 'a' ? 'b' : 'a';

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { realtime: { params: { eventsPerSecond: 5 } } });
  const channel = supabase.channel(`kc-${room}`, { config: { presence: { key: role }, broadcast: { self: false, ack: false } } });

  let pc = null, dc = null, ready = false, lastSeen = 0, pingTimer;
  let partnerName = '', trusted = false, queue = Promise.resolve();
  let nonce = '';
  let otherPresent = false, negotiating = false, offering = false;
  let destroyed = false;
  let outgoingCall = null, incomingCall = null;
  let statusSent = '';

  function setStatus(s, pname) {
    if (s !== statusSent || pname) { statusSent = s; on.status(s, pname); }
  }

  function closePC() {
    outgoingCall?._emitClose(); outgoingCall = null;
    incomingCall?._emitClose(); incomingCall = null;
    dc?.close(); dc = null;
    pc?.close(); pc = null;
    negotiating = false; offering = false;
  }

  function drop() {
    const was = ready;
    ready = false;
    trusted = false;
    closePC();
    if (was) on.disconnect();
    setStatus(otherPresent ? 'waiting' : 'offline');
  }

  function newPC() {
    const conn = new RTCPeerConnection(peerConfig().config);
    conn.onicecandidate = (e) => {
      if (e.candidate) channel.send({ type: 'broadcast', event: 'signal', payload: { t: 'candidate', candidate: e.candidate.toJSON() } });
    };
    conn.ontrack = (e) => {
      const stream = e.streams[0] ?? new MediaStream([e.track]);
      (incomingCall ?? outgoingCall)?._emitStream(stream);
    };
    conn.onconnectionstatechange = () => {
      if (['failed', 'closed'].includes(conn.connectionState) && conn === pc) drop();
    };
    return conn;
  }

  function setupDC() {
    dc.onopen = () => { nonce = uid(); dc.send(JSON.stringify({ t: 'hello', nonce, name })); };
    dc.onclose = () => drop();
    dc.onerror = () => {};
    dc.onmessage = (e) => { queue = queue.then(() => handle(e.data)).catch(console.error); };
  }

  async function handle(data) {
    lastSeen = Date.now();
    const msg = JSON.parse(data);
    if (msg.t === 'hello') {
      partnerName = String(msg.name).slice(0, 30);
      dc.send(JSON.stringify({ t: 'auth', mac: await hmac(secret, `${role}:${msg.nonce}`) }));
    } else if (msg.t === 'auth') {
      if (msg.mac !== (await hmac(secret, `${otherRole}:${nonce}`))) return drop();
      trusted = true;
      ready = true;
      lastSeen = Date.now();
      setStatus('online', partnerName);
      on.connect(partnerName);
    } else if (!trusted) {
      // до завершения рукопожатия остальные сообщения игнорируем
    } else if (msg.t === 'media-offer') {
      await pc.setRemoteDescription({ type: 'offer', sdp: msg.sdp });
      incomingCall = makeCallHandle(pc);
      incomingCall.answer = async (stream) => {
        stream.getTracks().forEach((t) => pc.addTrack(t, stream));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        dc.send(JSON.stringify({ t: 'media-answer', sdp: answer.sdp }));
      };
      on.media(incomingCall);
    } else if (msg.t === 'media-answer') {
      if (outgoingCall) await pc.setRemoteDescription({ type: 'answer', sdp: msg.sdp });
    } else if (msg.t !== 'ping') {
      on.message(msg);
    }
  }

  async function bootstrap() {
    if (pc || negotiating) return;
    negotiating = true;
    pc = newPC();
    if (role === 'a') {
      offering = true;
      dc = pc.createDataChannel('kc');
      setupDC();
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      channel.send({ type: 'broadcast', event: 'signal', payload: { t: 'offer', sdp: offer.sdp } });
    } else {
      pc.ondatachannel = (e) => { dc = e.channel; setupDC(); };
    }
  }

  channel.on('broadcast', { event: 'signal' }, async ({ payload }) => {
    if (destroyed) return;
    try {
      if (payload.t === 'offer') {
        if (role === 'a') return; // встречное предложение от своей же роли — игнор
        closePC();
        negotiating = true;
        pc = newPC();
        pc.ondatachannel = (e) => { dc = e.channel; setupDC(); };
        await pc.setRemoteDescription({ type: 'offer', sdp: payload.sdp });
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        channel.send({ type: 'broadcast', event: 'signal', payload: { t: 'answer', sdp: answer.sdp } });
      } else if (payload.t === 'answer') {
        if (role !== 'a' || !pc || !offering) return;
        await pc.setRemoteDescription({ type: 'answer', sdp: payload.sdp });
      } else if (payload.t === 'candidate' && pc) {
        await pc.addIceCandidate(payload.candidate).catch(() => {});
      }
    } catch (err) { console.error(err); }
  });

  channel.on('presence', { event: 'sync' }, () => {
    if (destroyed) return;
    const state = channel.presenceState();
    const mineCount = (state[role] ?? []).length;
    const otherCount = (state[otherRole] ?? []).length;
    if (mineCount > 1) { setStatus('busy'); return; }
    const present = otherCount > 0;
    if (present === otherPresent) return;
    otherPresent = present;
    if (present) {
      setStatus('waiting');
      if (role === 'a') bootstrap();
    } else {
      drop();
    }
  });

  function start() {
    setStatus('connecting');
    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') await channel.track({ at: Date.now() });
    });
  }

  pingTimer = setInterval(() => {
    if (!ready) return;
    if (Date.now() - lastSeen > 20000) return drop();
    send({ t: 'ping' });
  }, 4000);

  function send(msg) {
    if (!ready || !dc || dc.readyState !== 'open') return false;
    dc.send(JSON.stringify(msg));
    return true;
  }

  function destroy() {
    destroyed = true;
    clearInterval(pingTimer);
    closePC();
    channel.unsubscribe();
  }

  return {
    get role() { return role; },
    start,
    send,
    destroy,
    get connection() { return dc; },
    get ready() { return ready; },
    call: (stream) => {
      outgoingCall = makeCallHandle(pc);
      (async () => {
        stream.getTracks().forEach((t) => pc.addTrack(t, stream));
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        dc.send(JSON.stringify({ t: 'media-offer', sdp: offer.sdp }));
      })();
      return outgoingCall;
    },
  };
}
