import { useRef, useState, useEffect } from 'react';
import { Send, X } from 'lucide-react';

export default function ChatPanel({ open, onClose, messages, onSend, partnerName }) {
  const [text, setText] = useState('');
  const listRef = useRef(null);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [messages.length]);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <aside
      className={`glass fixed inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col rounded-l-[var(--radius-card)]
                  transition-transform duration-300 ease-out ${open ? 'translate-x-0' : 'translate-x-full'}`}
    >
      <div className="flex items-center justify-between border-b border-black/[0.06] px-5 py-4 dark:border-white/[0.06]">
        <h2 className="tracking-tight-head text-sm font-semibold">Чат с {partnerName}</h2>
        <button onClick={onClose} className="press grid h-8 w-8 place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)]" aria-label="Закрыть чат">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>
      <div ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto px-5 py-4">
        {messages.length === 0 && <p className="text-center text-xs text-[var(--color-ink-1)]">Сообщений пока нет</p>}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] rounded-[var(--radius-panel)] px-3.5 py-2 text-sm leading-snug
                ${m.from === 'me' ? 'bg-[var(--color-accent)]/20 text-[var(--color-ink-0)]' : 'bg-[var(--color-surface-2)] text-[var(--color-ink-0)]'}`}
            >
              {m.text}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={submit} className="flex items-center gap-2 border-t border-black/[0.06] p-3.5 dark:border-white/[0.06]">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Напиши что-нибудь…"
          className="min-w-0 flex-1 rounded-[var(--radius-btn)] border border-black/[0.08] bg-[var(--color-surface-1)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--color-accent)] dark:border-white/[0.08]"
        />
        <button
          type="submit"
          className="press grid h-10 w-10 flex-none place-items-center rounded-full bg-[var(--color-accent)] text-[var(--color-surface-0)]"
          aria-label="Отправить"
        >
          <Send size={16} strokeWidth={1.5} />
        </button>
      </form>
    </aside>
  );
}
