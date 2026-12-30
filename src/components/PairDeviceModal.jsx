import { useEffect, useRef, useState } from 'react';
import { X, CheckCircle2 } from 'lucide-react';
import { randomCode, hostPairing } from '../lib/pairing.js';
import { otherWho } from '../lib/config.js';

export default function PairDeviceModal({ who, secret, onClose }) {
  const [code] = useState(randomCode);
  const [joined, setJoined] = useState(false);
  const stopRef = useRef(null);

  useEffect(() => {
    stopRef.current = hostPairing(code, { secret, who: otherWho(who) }, { onJoined: () => setJoined(true) });
    return () => stopRef.current?.();
  }, [code, secret, who]);

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-6" onClick={onClose}>
      <div className="glass w-full max-w-sm rounded-[var(--radius-card)] p-7 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="tracking-tight-head text-sm font-semibold">Привязать устройство</h2>
          <button onClick={onClose} className="press grid h-8 w-8 place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)]" aria-label="Закрыть">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        {joined ? (
          <div className="flex flex-col items-center gap-2 py-4">
            <CheckCircle2 size={32} strokeWidth={1.5} className="text-[var(--color-accent)]" />
            <p className="text-sm text-[var(--color-ink-1)]">Устройство подключено</p>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-[var(--color-ink-1)]">
              На новом телефоне открой приложение и введи этот код на экране настройки:
            </p>
            <p className="font-mono text-4xl font-semibold tracking-[0.2em] text-[var(--color-accent)]">{code}</p>
            <p className="mt-4 text-xs text-[var(--color-ink-1)]">Код действует 5 минут</p>
          </>
        )}
      </div>
    </div>
  );
}
