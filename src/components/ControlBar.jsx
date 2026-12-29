import { Mic, MicOff, Video, VideoOff, LayoutGrid, MessageCircle, PhoneOff } from 'lucide-react';
import Tooltip from './Tooltip.jsx';

function CtrlButton({ label, onClick, active, danger, children }) {
  return (
    <Tooltip label={label}>
      <button
        onClick={onClick}
        aria-label={label}
        className={`press grid h-12 w-12 place-items-center rounded-full border transition-colors
          ${danger
            ? 'border-transparent bg-[var(--color-danger)] text-white'
            : active
              ? 'border-[var(--color-danger)]/30 bg-[var(--color-danger)]/15 text-[var(--color-danger)]'
              : 'border-black/[0.08] dark:border-white/[0.08] bg-[var(--color-surface-1)] text-[var(--color-ink-0)] hover:bg-[var(--color-surface-2)]'}`}
      >
        {children}
      </button>
    </Tooltip>
  );
}

export default function ControlBar({ micOn, camOn, gridView, chatOpen, onMic, onCam, onGrid, onChat, onHangup }) {
  return (
    <div className="glass flex items-center gap-2.5 rounded-[var(--radius-pill)] px-3 py-2.5">
      <CtrlButton label={micOn ? 'Выключить микрофон' : 'Включить микрофон'} onClick={onMic} active={!micOn}>
        {micOn ? <Mic size={18} strokeWidth={1.5} /> : <MicOff size={18} strokeWidth={1.5} />}
      </CtrlButton>
      <CtrlButton label={camOn ? 'Выключить камеру' : 'Включить камеру'} onClick={onCam} active={!camOn}>
        {camOn ? <Video size={18} strokeWidth={1.5} /> : <VideoOff size={18} strokeWidth={1.5} />}
      </CtrlButton>
      <CtrlButton label={gridView ? 'Вид: спикер' : 'Вид: сетка'} onClick={onGrid}>
        <LayoutGrid size={18} strokeWidth={1.5} />
      </CtrlButton>
      <CtrlButton label="Чат" onClick={onChat} active={chatOpen}>
        <MessageCircle size={18} strokeWidth={1.5} />
      </CtrlButton>
      <div className="mx-1 h-6 w-px bg-black/[0.08] dark:bg-white/[0.08]" />
      <CtrlButton label="Завершить звонок" onClick={onHangup} danger>
        <PhoneOff size={18} strokeWidth={1.5} />
      </CtrlButton>
    </div>
  );
}
