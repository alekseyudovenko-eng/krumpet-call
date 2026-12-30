import { useCallback, useEffect, useRef, useState } from 'react';
import { X, Camera, RotateCcw, SwitchCamera, Download, Sparkles, Loader2 } from 'lucide-react';
import { useCamera } from '../hooks/useCamera.js';
import { captureFrame } from '../lib/image.js';
import { EMOTIONS, DEFAULT_INTENSITY, transform } from '../lib/selfie.js';

function BeforeAfterSlider({ before, after }) {
  const [pos, setPos] = useState(50);
  return (
    <div className="relative h-full w-full select-none overflow-hidden rounded-[var(--radius-card)] bg-black">
      <img src={before} alt="" className="absolute inset-0 h-full w-full object-contain" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={after} alt="" className="absolute inset-0 h-full w-full object-contain" />
      </div>
      <div className="absolute inset-y-0 w-0.5 bg-white/80" style={{ left: `${pos}%` }} />
      <input
        type="range" min={0} max={100} value={pos} onChange={(e) => setPos(Number(e.target.value))}
        aria-label="До / После" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

export default function SelfiePanel({ open, onClose }) {
  const video = useRef(null);
  const job = useRef(null);
  const [facing, setFacing] = useState('user');
  const [photo, setPhoto] = useState(null); // { blob, url, width, height }
  const [result, setResult] = useState(null); // { blob, url }
  const [emotion, setEmotion] = useState('smile');
  const [intensities, setIntensities] = useState({});
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const camera = useCamera(open && !photo, facing);
  const intensity = intensities[emotion] ?? DEFAULT_INTENSITY;

  useEffect(() => {
    if (video.current) video.current.srcObject = camera.stream;
  }, [camera.stream]);

  useEffect(() => () => void (photo && URL.revokeObjectURL(photo.url)), [photo]);
  useEffect(() => () => void (result && URL.revokeObjectURL(result.url)), [result]);

  useEffect(() => {
    if (!open) { job.current?.abort(); setPhoto(null); setResult(null); setProcessing(false); setError(''); }
  }, [open]);

  const reset = useCallback(() => {
    job.current?.abort();
    setPhoto(null); setResult(null); setProcessing(false); setError('');
  }, []);

  const shoot = async () => {
    if (!video.current?.videoWidth) return;
    try {
      const blob = await captureFrame(video.current, facing === 'user');
      const url = URL.createObjectURL(blob);
      const img = await createImageBitmap(blob);
      setPhoto({ blob, url, width: img.width, height: img.height });
      setResult(null);
    } catch { setError('Не удалось сделать снимок'); }
  };

  const apply = async () => {
    if (!photo) return;
    job.current?.abort();
    const controller = (job.current = new AbortController());
    setProcessing(true); setError('');
    try {
      const blob = await transform(photo.blob, emotion, intensity, photo.width, photo.height, controller.signal);
      if (!controller.signal.aborted) setResult({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message || 'Не получилось обработать фото');
    } finally {
      if (!controller.signal.aborted) setProcessing(false);
    }
  };

  const save = () => {
    if (!result) return;
    const link = document.createElement('a');
    link.href = result.url;
    link.download = `krumpet-selfie-${emotion}.jpg`;
    link.click();
  };

  if (!open) return null;
  const current = result && !processing;

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[var(--color-surface-0)]">
      <div className="glass flex items-center justify-between px-5 py-3.5">
        <h2 className="tracking-tight-head text-sm font-semibold">Селфи</h2>
        <button onClick={onClose} className="press grid h-9 w-9 place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)]" aria-label="Закрыть селфи">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="relative m-4 min-h-0 flex-1 overflow-hidden rounded-[var(--radius-card)] bg-black">
        {!photo ? (
          camera.error ? (
            <div className="grid h-full place-items-center text-center text-sm text-white/70">
              <div>
                <p>{camera.error}</p>
                <button onClick={camera.retry} className="press mt-3 rounded-[var(--radius-pill)] border border-white/20 px-4 py-2 text-sm text-white">Повторить</button>
              </div>
            </div>
          ) : (
            <video ref={video} autoPlay playsInline muted className={`h-full w-full object-cover ${facing === 'user' ? '-scale-x-100' : ''}`} />
          )
        ) : current ? (
          <BeforeAfterSlider before={photo.url} after={result.url} />
        ) : (
          <img src={photo.url} alt="" className="h-full w-full object-contain" />
        )}

        {processing && (
          <div className="absolute inset-0 grid place-items-center bg-black/50 text-white">
            <div className="text-center">
              <Loader2 size={28} strokeWidth={1.5} className="mx-auto mb-2 animate-spin" />
              <p className="text-sm">Крумпет колдует над фото…</p>
            </div>
          </div>
        )}

        {!photo && (
          <button
            onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
            className="press absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm"
            aria-label="Сменить камеру"
          >
            <SwitchCamera size={16} strokeWidth={1.5} />
          </button>
        )}
        {photo && (
          <button
            onClick={reset}
            className="press absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm"
            aria-label="Переснять"
          >
            <RotateCcw size={16} strokeWidth={1.5} />
          </button>
        )}

        {error && (
          <p className="absolute inset-x-0 top-3 z-10 mx-auto w-fit rounded-[var(--radius-panel)] bg-[var(--color-danger)]/90 px-4 py-2 text-xs text-white">
            {error}
          </p>
        )}
      </div>

      <div className="shrink-0 px-5 pb-6">
        {photo && (
          <>
            <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
              {EMOTIONS.map((e) => (
                <button
                  key={e.id}
                  onClick={() => setEmotion(e.id)}
                  disabled={processing}
                  className={`press flex-none rounded-[var(--radius-pill)] border px-3.5 py-1.5 text-sm disabled:opacity-40
                    ${emotion === e.id ? 'border-transparent bg-[var(--color-accent)] text-[var(--color-surface-0)]' : 'border-black/[0.08] dark:border-white/[0.08]'}`}
                >
                  {e.title}
                </button>
              ))}
            </div>
            <input
              type="range" min={0} max={100} step={5} value={intensity} disabled={processing}
              onChange={(e) => setIntensities((all) => ({ ...all, [emotion]: Number(e.target.value) }))}
              className="mb-4 w-full accent-[var(--color-accent)]"
              aria-label="Интенсивность эмоции"
            />
          </>
        )}

        <div className="flex justify-center gap-3">
          {!photo ? (
            <button
              onClick={shoot}
              disabled={!camera.stream}
              aria-label="Сделать снимок"
              className="press grid h-16 w-16 place-items-center rounded-full border-4 border-[var(--color-accent)] bg-[var(--color-surface-1)] disabled:opacity-40"
            >
              <Camera size={22} strokeWidth={1.5} />
            </button>
          ) : current ? (
            <>
              <button onClick={apply} className="press flex items-center gap-2 rounded-[var(--radius-pill)] border border-black/[0.08] px-5 py-2.5 text-sm dark:border-white/[0.08]">
                <Sparkles size={15} strokeWidth={1.5} /> Ещё раз
              </button>
              <button onClick={save} className="press flex items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-5 py-2.5 text-sm font-medium text-[var(--color-surface-0)]">
                <Download size={15} strokeWidth={1.5} /> Сохранить
              </button>
            </>
          ) : (
            <button
              onClick={apply}
              disabled={processing}
              className="press flex items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-5 py-2.5 text-sm font-medium text-[var(--color-surface-0)] disabled:opacity-40"
            >
              {processing ? <Loader2 size={15} strokeWidth={1.5} className="animate-spin" /> : <Sparkles size={15} strokeWidth={1.5} />}
              Применить AI
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
