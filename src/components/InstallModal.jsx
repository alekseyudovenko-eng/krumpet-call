import { X, Share, PlusSquare, MoreVertical } from 'lucide-react';

export default function InstallModal({ ios, onClose }) {
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/40 p-6" onClick={onClose}>
      <div className="glass w-full max-w-sm rounded-[var(--radius-card)] p-7" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="tracking-tight-head text-sm font-semibold">Установка на телефон</h2>
          <button onClick={onClose} className="press grid h-8 w-8 place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)]" aria-label="Закрыть">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        {ios ? (
          <ol className="space-y-3 text-sm leading-relaxed text-[var(--color-ink-1)]">
            <li className="flex gap-2"><Share size={16} strokeWidth={1.5} className="mt-0.5 flex-none" /> Нажми «Поделиться» внизу экрана Safari</li>
            <li className="flex gap-2"><PlusSquare size={16} strokeWidth={1.5} className="mt-0.5 flex-none" /> Выбери «На экран „Домой“»</li>
            <li>Готово — иконка появится рядом с остальными приложениями</li>
          </ol>
        ) : (
          <ol className="space-y-3 text-sm leading-relaxed text-[var(--color-ink-1)]">
            <li className="flex gap-2"><MoreVertical size={16} strokeWidth={1.5} className="mt-0.5 flex-none" /> Открой меню браузера (⋮ справа сверху)</li>
            <li>Выбери «Установить приложение» или «Добавить на главный экран»</li>
          </ol>
        )}
      </div>
    </div>
  );
}
