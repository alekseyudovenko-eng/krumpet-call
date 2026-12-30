import { useEffect, useState } from 'react';

// Держит поток камеры, пока active; останавливает его при смене камеры и уходе с экрана.
export function useCamera(active, facing) {
  const [stream, setStream] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let current;
    setError(null);

    (async () => {
      try {
        current = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (cancelled) current.getTracks().forEach((t) => t.stop());
        else setStream(current);
      } catch {
        if (!cancelled) setError('Нет доступа к камере');
      }
    })();

    return () => {
      cancelled = true;
      current?.getTracks().forEach((t) => t.stop());
      setStream(null);
    };
  }, [active, facing, attempt]);

  return { stream, error, retry: () => setAttempt((n) => n + 1) };
}
