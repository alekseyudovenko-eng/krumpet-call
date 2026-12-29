import { useEffect, useRef } from 'react';
import { MicOff, VideoOff } from 'lucide-react';

export default function ParticipantTile({ stream, name, muted, mirrored, speaking, micOff, camOff, large }) {
  const ref = useRef(null);
  useEffect(() => { if (ref.current) ref.current.srcObject = stream ?? null; }, [stream]);

  return (
    <div
      className={`speaking-wrap relative overflow-hidden rounded-[var(--radius-card)] bg-[var(--color-surface-2)]
                  ${large ? 'h-full w-full' : 'aspect-video w-full'} ${speaking ? 'speaking' : 'ring-1 ring-black/[0.08] dark:ring-white/[0.08]'}`}
    >
      {stream && !camOff ? (
        <video
          ref={ref}
          autoPlay
          playsInline
          muted={muted}
          className={`h-full w-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
        />
      ) : (
        <div className="grid h-full w-full place-items-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-[var(--color-accent)]/15 text-lg font-semibold text-[var(--color-accent)]">
            {name?.[0]?.toUpperCase() ?? '?'}
          </div>
        </div>
      )}
      <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 rounded-[var(--radius-pill)] glass px-2.5 py-1 text-xs font-medium">
        <span>{name}</span>
        {micOff && <MicOff size={12} strokeWidth={1.5} className="text-[var(--color-danger)]" />}
      </div>
      {camOff && stream && (
        <div className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full glass text-[var(--color-ink-1)]">
          <VideoOff size={13} strokeWidth={1.5} />
        </div>
      )}
    </div>
  );
}
