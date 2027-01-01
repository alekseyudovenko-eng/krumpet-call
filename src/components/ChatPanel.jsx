import { useRef, useState, useEffect } from 'react';
import { Send, X, Sparkles } from 'lucide-react';
import { BOT_NAME } from '../lib/companion.js';
import krumpetAvatar from '../assets/krumpet.png';

export default function ChatPanel({ open, onClose, messages, onSend, partnerName, botEnabled, thinking }) {
  const [text, setText] = useState('');
  const listRef = useRef(null);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [messages.length, thinking]);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim() || thinking) return;
    onSend(text);
    setText('');
  };

  const askBot = () => {
    if (thinking) return;
    const q = text.trim() || 'расскажи что-нибудь интересное';
    onSend(/^\s*крумпет(?![а-яё])/i.test(q) ? q : `Крумпет, ${q}`);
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
        {messages.map((m) => (
          <div key={m.id} className={`flex items-end gap-1.5 ${m.bot ? 'justify-start' : m.mine ? 'justify-end' : 'justify-start'}`}>
            {m.bot && <img src={krumpetAvatar} alt="" className="h-6 w-6 flex-none rounded-full" />}
            <div
              className={`max-w-[80%] rounded-[var(--radius-panel)] px-3.5 py-2 text-sm leading-snug
                ${m.bot ? 'border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/10 text-[var(--color-ink-0)]'
                  : m.mine ? 'bg-[var(--color-accent)]/20 text-[var(--color-ink-0)]' : 'bg-[var(--color-surface-2)] text-[var(--color-ink-0)]'}`}
            >
              {m.bot && <p className="mb-0.5 text-xs font-semibold text-[var(--color-accent)]">{BOT_NAME}</p>}
              {m.text}
            </div>
          </div>
        ))}
        {thinking && (
          <div className="flex items-end justify-start gap-1.5">
            <img src={krumpetAvatar} alt="" className="h-6 w-6 flex-none rounded-full" />
            <div className="max-w-[80%] rounded-[var(--radius-panel)] border border-[var(--color-accent)]/30 bg-[var(--color-accent)]/10 px-3.5 py-2 text-sm text-[var(--color-ink-1)]">
              Крумпет придумывает…
            </div>
          </div>
        )}
      </div>
      <form onSubmit={submit} className="flex items-center gap-2 border-t border-black/[0.06] p-3.5 dark:border-white/[0.06]">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Напиши что-нибудь…"
          className="min-w-0 flex-1 rounded-[var(--radius-btn)] border border-black/[0.08] bg-[var(--color-surface-1)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--color-accent)] dark:border-white/[0.08]"
        />
        {botEnabled && (
          <button
            type="button" onClick={askBot} disabled={thinking}
            className="press grid h-10 w-10 flex-none place-items-center rounded-full border border-[var(--color-accent)]/40 text-[var(--color-accent)] disabled:opacity-40"
            aria-label="Спросить Крумпета"
          >
            <Sparkles size={16} strokeWidth={1.5} />
          </button>
        )}
        <button
          type="submit" disabled={thinking}
          className="press grid h-10 w-10 flex-none place-items-center rounded-full bg-[var(--color-accent)] text-[var(--color-surface-0)] disabled:opacity-40"
          aria-label="Отправить"
        >
          <Send size={16} strokeWidth={1.5} />
        </button>
      </form>
    </aside>
  );
}
