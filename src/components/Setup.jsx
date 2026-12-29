import { Moon, Sun, Smartphone } from 'lucide-react';

export default function Setup({ theme, toggleTheme }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center px-6">
      <button
        onClick={toggleTheme}
        className="press glass absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-[var(--radius-btn)] text-[var(--color-ink-1)]"
        aria-label="Переключить тему"
      >
        {theme === 'dark' ? <Sun size={18} strokeWidth={1.5} /> : <Moon size={18} strokeWidth={1.5} />}
      </button>
      <div className="glass w-full max-w-sm rounded-[var(--radius-card)] p-8 text-center">
        <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-[var(--radius-btn)] bg-[var(--color-accent)]/15">
          <Smartphone size={22} strokeWidth={1.5} className="text-[var(--color-accent)]" />
        </div>
        <h1 className="tracking-tight-head text-xl font-semibold">Устройство не настроено</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--color-ink-1)]">
          Откройте на этом устройстве личную ссылку для настройки — после этого здесь останется
          только одна кнопка вызова, без кодов и форм.
        </p>
      </div>
    </div>
  );
}
