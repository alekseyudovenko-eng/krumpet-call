import { useEffect, useRef, useState, useCallback } from 'react';
import { createNet } from '../lib/net.js';

// Простой детектор "кто сейчас говорит" через громкость дорожки — для подсветки активного спикера.
function useSpeaking(stream) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    const track = stream?.getAudioTracks?.()[0];
    if (!track) return setSpeaking(false);
    let raf;
    const ctx = new AudioContext();
    const src = ctx.createMediaStreamSource(new MediaStream([track]));
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    let quietFrames = 0;
    const tick = () => {
      analyser.getByteFrequencyData(data);
      const level = data.reduce((a, b) => a + b, 0) / data.length;
      if (level > 14) { quietFrames = 0; setSpeaking(true); }
      else if (++quietFrames > 12) setSpeaking(false);
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); ctx.close().catch(() => {}); };
  }, [stream]);
  return speaking;
}

export function useCall({ secret, name }) {
  const netRef = useRef(null);
  const callRef = useRef(null); // активный медиа-вызов PeerJS
  const isDialerRef = useRef(false); // только тот, кто реально набирает номер, поднимает PeerJS media-call
  const [status, setStatus] = useState('connecting'); // connecting | waiting | busy | online | offline
  const [partnerName, setPartnerName] = useState('');
  const [callState, setCallState] = useState('idle'); // idle | calling | ringing | connecting | active
  const [localStream, setLocalStreamState] = useState(null);
  const localStreamRef = useRef(null);
  const setLocalStream = useCallback((s) => { localStreamRef.current = s; setLocalStreamState(s); }, []);
  const [remoteStream, setRemoteStream] = useState(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [elapsed, setElapsed] = useState(0);

  const localSpeaking = useSpeaking(micOn ? localStream : null);
  const remoteSpeaking = useSpeaking(remoteStream);

  const attachMedia = useCallback((call) => {
    callRef.current = call;
    call.on('stream', (stream) => setRemoteStream(stream));
    call.on('close', () => {
      if (callRef.current === call) { callRef.current = null; setRemoteStream(null); setCallState('idle'); }
    });
  }, []);

  const getMedia = useCallback(async () => {
    try {
      return await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: 'user' } });
    } catch {
      try { return await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch { setError('Разреши доступ к камере и микрофону в настройках браузера'); return null; }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let net;
    (async () => {
      net = await createNet({
        secret, name,
        on: {
          status: (s, pname) => { if (!cancelled) { setStatus(s); if (pname) setPartnerName(pname); } },
          connect: (pname) => { if (!cancelled) { setStatus('online'); setPartnerName(pname); } },
          disconnect: () => { if (!cancelled) { setStatus('waiting'); setCallState('idle'); setRemoteStream(null); } },
          message: (msg) => {
            if (cancelled) return;
            if (msg.t === 'call-invite') {
              setCallState((s) => {
                if (s === 'calling') { // позвонили одновременно — набирает роль "b"
                  if (net.role === 'b') { isDialerRef.current = true; net.send({ t: 'call-accept' }); return 'connecting'; }
                  return s;
                }
                if (s === 'idle') return 'ringing';
                return s;
              });
            } else if (msg.t === 'call-accept') {
              setCallState((s) => (s === 'calling' ? 'connecting' : s));
            } else if (msg.t === 'call-end') {
              setCallState('idle'); setRemoteStream(null); callRef.current?.close(); callRef.current = null;
            } else if (msg.t === 'chat') {
              setMessages((m) => [...m, { from: 'them', text: msg.text, at: Date.now() }]);
            }
          },
          media: (call) => {
            if (cancelled) return;
            setCallState((s) => {
              if (s === 'connecting' || s === 'ringing') {
                // Свою камеру уже открыли в accept(); если по какой-то причине ещё нет — откроем сейчас.
                (localStreamRef.current ? Promise.resolve(localStreamRef.current) : getMedia()).then((stream) => {
                  if (cancelled) return;
                  if (!stream) return;
                  setLocalStream(stream);
                  call.answer(stream);
                  attachMedia(call);
                  setCallState('active');
                });
                return 'connecting';
              }
              call.close();
              return s;
            });
          },
        },
      });
      netRef.current = net;
      net.start();
    })();
    return () => { cancelled = true; net?.destroy(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secret, name]);

  const invite = useCallback(async () => {
    if (callState !== 'idle' || status !== 'online') return;
    isDialerRef.current = true;
    setCallState('calling');
    const stream = await getMedia();
    if (!stream) return setCallState('idle');
    setLocalStream(stream);
    netRef.current.send({ t: 'call-invite' });
  }, [callState, status, getMedia]);

  const accept = useCallback(async () => {
    if (callState !== 'ringing') return;
    setCallState('connecting');
    const stream = await getMedia();
    if (!stream) return setCallState('idle');
    setLocalStream(stream);
    netRef.current.send({ t: 'call-accept' });
  }, [callState, getMedia]);

  // Инициатор поднимает сам медиа-вызов сразу после своего localStream и подтверждения.
  const dialedRef = useRef(false);
  useEffect(() => {
    if (callState === 'connecting' && localStream && isDialerRef.current && !callRef.current && !dialedRef.current) {
      dialedRef.current = true;
      const call = netRef.current.call(localStream);
      attachMedia(call);
      setCallState('active');
    }
    if (callState === 'idle') { dialedRef.current = false; isDialerRef.current = false; }
  }, [callState, localStream, attachMedia]);

  useEffect(() => {
    if (callState !== 'active') { setElapsed(0); return; }
    const started = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(id);
  }, [callState]);

  const decline = useCallback(() => {
    netRef.current?.send({ t: 'call-end' });
    setCallState('idle');
  }, []);

  const hangup = useCallback(() => {
    if (callState !== 'idle') netRef.current?.send({ t: 'call-end' });
    callRef.current?.close(); callRef.current = null;
    localStream?.getTracks().forEach((t) => t.stop());
    setLocalStream(null); setRemoteStream(null); setCallState('idle');
  }, [callState, localStream]);

  const toggleMic = useCallback(() => {
    const track = localStream?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  }, [localStream]);

  const toggleCam = useCallback(() => {
    const track = localStream?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setCamOn(track.enabled);
  }, [localStream]);

  const sendChat = useCallback((text) => {
    if (!text.trim()) return;
    netRef.current?.send({ t: 'chat', text });
    setMessages((m) => [...m, { from: 'me', text, at: Date.now() }]);
  }, []);

  return {
    status, partnerName, callState, localStream, remoteStream, micOn, camOn,
    localSpeaking, remoteSpeaking, messages, error, elapsed,
    invite, accept, decline, hangup, toggleMic, toggleCam, sendChat,
  };
}
