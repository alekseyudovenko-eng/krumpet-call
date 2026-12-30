import { useEffect, useRef, useState } from 'react';
import { X, Copy } from 'lucide-react';
import { runCheck } from '../lib/check.js';

export default function CheckModal({ open, onClose, call }) {
  const [lines, setLines] = useState([]); // { title, ok, note }
  const [verdict, setVerdict] = useState('Проверяем, это займёт до 20 секунд…');
  const [running, setRunning] = useState(false);
  const runningRef = useRef(false);

  const run = async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    setRunning(true);
    setLines([]);
    setVerdict('Проверяем, это займёт до 20 секунд…');
    try {
      const v = await runCheck(
        { netReady: call.status === 'online', connection: call.netRef.current?.connection, activePC: call.activePC },
        (title, ok, note) => setLines((ls) => [...ls.filter((l) => l.title !== title), { title, ok, note }]),
      );
      setVerdict(v);
    } catch {
      setVerdict('Проверка не удалась. Обновите страницу и попробуйте ещё раз.');
    }
    runningRef.current = false;
    setRunning(false);
  };

  useEffect(() => { if (open) run(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const copy = async () => {
    const report = [`Крумпет, проверка связи ${new Date().toLocaleString('ru')}`,
      ...lines.map((l) => `${l.ok ? '✅' : '❌'} ${l.title}${l.note ? ` — ${l.note}` : ''}`), verdict].join('\n');
    try { await navigator.clipboard.writeText(report); } catch { /* ignore */ }
  };

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-6" onClick={onClose}>
      <div className="glass w-full max-w-md rounded-[var(--radius-card)] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="tracking-tight-head text-sm font-semibold">Проверка связи</h2>
          <button onClick={onClose} className="press grid h-8 w-8 place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)]" aria-label="Закрыть">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        <ul className="max-h-72 space-y-1.5 overflow-y-auto text-sm">
          {lines.map((l) => (
            <li key={l.title} className="flex gap-2">
              <span>{l.ok ? '✅' : '❌'}</span>
              <span className="text-[var(--color-ink-0)]">{l.title}{l.note && <span className="text-[var(--color-ink-1)]"> — {l.note}</span>}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-[var(--radius-panel)] bg-[var(--color-surface-2)] p-3 text-sm text-[var(--color-ink-0)]">{verdict}</p>
        <div className="mt-4 flex gap-2">
          <button onClick={run} disabled={running} className="press flex-1 rounded-[var(--radius-pill)] border border-black/[0.08] py-2 text-sm disabled:opacity-40 dark:border-white/[0.08]">
            Проверить ещё раз
          </button>
          <button onClick={copy} className="press flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-4 py-2 text-sm text-[var(--color-surface-0)]">
            <Copy size={14} strokeWidth={1.5} /> Скопировать
          </button>
        </div>
      </div>
    </div>
  );
}
