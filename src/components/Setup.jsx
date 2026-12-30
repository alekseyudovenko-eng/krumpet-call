import { useState } from 'react';
import { Moon, Sun, Smartphone, Loader2, Download } from 'lucide-react';
import { joinPairing } from '../lib/pairing.js';
import { useInstall } from '../hooks/useInstall.js';
import InstallModal from './InstallModal.jsx';

export default function Setup({ theme, toggleTheme, onClaim }) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('idle'); // idle | joining | error
  const [showLink, setShowLink] = useState(false);
  const install = useInstall();
  const [installHelpOpen, setInstallHelpOpen] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const clean = code.replace(/\D/g, '');
    if (clean.length !== 6) return;
    setStatus('joining');
    try {
      const payload = await joinPairing(clean);
      if (!payload?.who || !payload?.secret) throw new Error('bad payload');
      onClaim(payload);
    } catch {
      setStatus('error');
    }
  };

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
          Введи код, который покажет на своём телефоне тот, кто уже пользуется приложением —
          меню → «Привязать устройство».
        </p>

        <form onSubmit={submit} className="mt-5 flex flex-col items-center gap-3">
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setStatus('idle'); }}
            placeholder="000000"
            className="w-40 rounded-[var(--radius-btn)] border border-black/[0.08] bg-[var(--color-surface-1)]
                       px-4 py-3 text-center font-mono text-2xl tracking-[0.3em] outline-none focus:border-[var(--color-accent)]
                       dark:border-white/[0.08]"
          />
          <button
            type="submit"
            disabled={code.length !== 6 || status === 'joining'}
            className="press flex items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-5 py-2.5
                       text-sm font-medium text-[var(--color-surface-0)] disabled:opacity-40"
          >
            {status === 'joining' && <Loader2 size={15} strokeWidth={1.5} className="animate-spin" />}
            Подключиться
          </button>
          {status === 'error' && (
            <p className="text-xs text-[var(--color-danger)]">Код устарел или неверный. Попроси показать новый.</p>
          )}
        </form>

        {!install.installed && (
          <button
            onClick={async () => { if (!(await install.install())) setInstallHelpOpen(true); }}
            className="press mt-5 flex w-full items-center justify-center gap-2 rounded-[var(--radius-btn)] border border-black/[0.08] px-4 py-2.5 text-sm text-[var(--color-ink-0)] hover:bg-[var(--color-surface-2)] dark:border-white/[0.08]"
          >
            <Download size={15} strokeWidth={1.5} /> Установить на телефон
          </button>
        )}

        <button onClick={() => setShowLink((v) => !v)} className="mt-5 text-xs text-[var(--color-ink-1)] underline underline-offset-2">
          У меня нет кода, но есть личная ссылка
        </button>
        {showLink && (
          <p className="mt-2 text-xs leading-relaxed text-[var(--color-ink-1)]">
            Открой её прямо на этом устройстве — настройка пройдёт сама.
          </p>
        )}
      </div>
      {installHelpOpen && <InstallModal ios={install.ios} onClose={() => setInstallHelpOpen(false)} />}
    </div>
  );
}
