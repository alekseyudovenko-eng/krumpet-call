import { useEffect, useState } from 'react';
import { Phone, PhoneOff, Moon, Sun, Wifi, WifiOff, Settings, Smartphone, Download, MessageCircle, Gamepad2, Camera } from 'lucide-react';
import { useCall } from '../hooks/useCall.js';
import { startRing, stopRing } from '../lib/ring.js';
import { useInstall } from '../hooks/useInstall.js';
import { enabled as selfieEnabled } from '../lib/selfie.js';
import ParticipantTile from './ParticipantTile.jsx';
import ControlBar from './ControlBar.jsx';
import ChatPanel from './ChatPanel.jsx';
import GamesPanel from './GamesPanel.jsx';
import SelfiePanel from './SelfiePanel.jsx';
import Tooltip from './Tooltip.jsx';
import PairDeviceModal from './PairDeviceModal.jsx';
import InstallModal from './InstallModal.jsx';
import CheckModal from './CheckModal.jsx';

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export default function CallScreen({ secret, who, me, defaultPartnerName, theme, toggleTheme, onReset }) {
  const call = useCall({ secret, name: me, who });
  const install = useInstall();
  const [gridView, setGridView] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pairOpen, setPairOpen] = useState(false);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [selfieOpen, setSelfieOpen] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const partnerName = call.partnerName || defaultPartnerName;
  const inCall = call.callState === 'active';

  useEffect(() => {
    if (call.callState === 'ringing') startRing('incoming');
    else if (call.callState === 'calling') startRing('outgoing');
    else stopRing();
    return stopRing;
  }, [call.callState]);

  const statusLabel =
    call.status === 'online' ? 'на связи' : call.status === 'waiting' ? 'ждём собеседника' : call.status === 'busy' ? 'это место занято' : 'подключаемся…';

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      {/* Верхняя панель */}
      <header className="glass z-10 flex items-center gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5">
        <div className="grid h-8 w-8 flex-none place-items-center rounded-full bg-[var(--color-accent)]/15 text-sm font-semibold text-[var(--color-accent)] sm:h-9 sm:w-9">
          {partnerName?.[0]?.toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="tracking-tight-head truncate text-sm font-semibold leading-tight">{partnerName}</p>
          <button onClick={() => setCheckOpen(true)} className="flex items-center gap-1 truncate text-xs text-[var(--color-ink-1)] underline-offset-2 hover:underline">
            {call.status === 'online' ? <Wifi size={11} strokeWidth={1.5} className="flex-none" /> : <WifiOff size={11} strokeWidth={1.5} className="flex-none" />}
            <span className="truncate">{statusLabel}</span>
            {inCall && <span className="font-mono ml-1 flex-none text-[var(--color-ink-1)]">· {fmt(call.elapsed)}</span>}
          </button>
        </div>
        {!inCall && call.callState === 'idle' && (
          <Tooltip label={`Позвонить: ${partnerName}`}>
            <button
              onClick={call.invite}
              disabled={call.status !== 'online'}
              aria-label="Позвонить"
              className="press flex flex-none items-center gap-2 rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-3 py-2 text-sm font-medium text-[var(--color-surface-0)] disabled:opacity-40 sm:px-4"
            >
              <Phone size={15} strokeWidth={1.5} />
              <span className="hidden sm:inline">Позвонить</span>
            </button>
          </Tooltip>
        )}
        {!inCall && (
          <Tooltip label="Чат">
            <button
              onClick={() => setChatOpen(true)}
              className="press grid h-8 w-8 flex-none place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)] sm:h-9 sm:w-9"
              aria-label="Чат"
            >
              <MessageCircle size={16} strokeWidth={1.5} />
            </button>
          </Tooltip>
        )}
        <div className="group relative flex-none">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="press grid h-8 w-8 flex-none place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)] sm:h-9 sm:w-9"
            aria-label="Ещё"
          >
            <Settings size={16} strokeWidth={1.5} />
          </button>
          {menuOpen && (
            <div className="glass absolute right-0 top-10 w-56 rounded-[var(--radius-panel)] p-1.5 text-sm sm:top-11">
              <button
                onClick={() => { setMenuOpen(false); setGamesOpen(true); }}
                className="press flex w-full items-center gap-2 rounded-[var(--radius-btn)] px-3 py-2 text-left hover:bg-[var(--color-surface-2)]"
              >
                <Gamepad2 size={15} strokeWidth={1.5} /> Игры
              </button>
              {selfieEnabled() && (
                <button
                  onClick={() => { setMenuOpen(false); setSelfieOpen(true); }}
                  className="press flex w-full items-center gap-2 rounded-[var(--radius-btn)] px-3 py-2 text-left hover:bg-[var(--color-surface-2)]"
                >
                  <Camera size={15} strokeWidth={1.5} /> Селфи
                </button>
              )}
              <button
                onClick={() => { setMenuOpen(false); toggleTheme(); }}
                className="press flex w-full items-center gap-2 rounded-[var(--radius-btn)] px-3 py-2 text-left hover:bg-[var(--color-surface-2)]"
              >
                {theme === 'dark' ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
                {theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
              </button>
              {!install.installed && (
                <button
                  onClick={async () => { setMenuOpen(false); if (!(await install.install())) setInstallHelpOpen(true); }}
                  className="press flex w-full items-center gap-2 rounded-[var(--radius-btn)] px-3 py-2 text-left hover:bg-[var(--color-surface-2)]"
                >
                  <Download size={15} strokeWidth={1.5} /> Установить на телефон
                </button>
              )}
              <button
                onClick={() => { setMenuOpen(false); setPairOpen(true); }}
                className="press flex w-full items-center gap-2 rounded-[var(--radius-btn)] px-3 py-2 text-left hover:bg-[var(--color-surface-2)]"
              >
                <Smartphone size={15} strokeWidth={1.5} /> Привязать устройство
              </button>
              <button
                onClick={onReset}
                className="press w-full rounded-[var(--radius-btn)] px-3 py-2 text-left text-[var(--color-danger)] hover:bg-[var(--color-surface-2)]"
              >
                Сбросить устройство
              </button>
            </div>
          )}
        </div>
      </header>

      {pairOpen && <PairDeviceModal who={who} secret={secret} onClose={() => setPairOpen(false)} />}
      {installHelpOpen && <InstallModal ios={install.ios} onClose={() => setInstallHelpOpen(false)} />}
      <CheckModal open={checkOpen} onClose={() => setCheckOpen(false)} call={call} />

      {/* Основная область */}
      <main className="relative flex-1 bg-[var(--color-surface-0)] p-4">
        {call.error && (
          <p className="absolute left-1/2 top-4 z-20 -translate-x-1/2 rounded-[var(--radius-panel)] bg-[var(--color-danger)]/15 px-4 py-2 text-xs text-[var(--color-danger)]">
            {call.error}
          </p>
        )}

        {!inCall && call.callState === 'idle' && (
          <div className="grid h-full place-items-center text-center">
            <div>
              <div className="mx-auto mb-5 grid h-20 w-20 place-items-center rounded-[var(--radius-card)] bg-[var(--color-accent)]/10 text-2xl font-semibold text-[var(--color-accent)]">
                {partnerName?.[0]?.toUpperCase()}
              </div>
              <p className="text-sm text-[var(--color-ink-1)]">Нажми «Позвонить», чтобы начать видеозвонок</p>
            </div>
          </div>
        )}

        {call.callState === 'calling' && (
          <div className="grid h-full place-items-center text-center">
            <div>
              <p className="tracking-tight-head mb-1 text-lg font-semibold">Звоним {partnerName}…</p>
              <p className="text-sm text-[var(--color-ink-1)]">Ждём ответа</p>
              <button onClick={call.hangup} className="press mt-6 grid h-12 w-12 place-items-center rounded-full bg-[var(--color-danger)] text-white">
                <PhoneOff size={18} strokeWidth={1.5} />
              </button>
            </div>
          </div>
        )}

        {call.callState === 'ringing' && (
          <div className="grid h-full place-items-center text-center">
            <div className="glass rounded-[var(--radius-card)] px-8 py-7">
              <p className="tracking-tight-head mb-5 text-lg font-semibold">{partnerName} звонит</p>
              <div className="flex justify-center gap-4">
                <button onClick={call.decline} className="press grid h-12 w-12 place-items-center rounded-full bg-[var(--color-danger)] text-white" aria-label="Отклонить">
                  <PhoneOff size={18} strokeWidth={1.5} />
                </button>
                <button onClick={call.accept} className="press grid h-12 w-12 place-items-center rounded-full bg-[var(--color-accent)] text-[var(--color-surface-0)]" aria-label="Ответить">
                  <Phone size={18} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>
        )}

        {call.callState === 'connecting' && (
          <div className="grid h-full place-items-center text-sm text-[var(--color-ink-1)]">Соединяем…</div>
        )}

        {inCall && (
          <div className="h-full">
            {gridView ? (
              <div className="grid h-full grid-cols-1 gap-3 sm:grid-cols-2">
                <ParticipantTile stream={call.localStream} name={me} muted mirrored micOff={!call.micOn} camOff={!call.camOn} speaking={call.localSpeaking} />
                <ParticipantTile stream={call.remoteStream} name={partnerName} speaking={call.remoteSpeaking} />
              </div>
            ) : (
              <div className="relative h-full">
                <ParticipantTile stream={call.remoteStream} name={partnerName} speaking={call.remoteSpeaking} large />
                <div className="absolute bottom-24 right-4 w-32 sm:w-44">
                  <ParticipantTile
                    stream={call.localStream} name={me} muted mirrored
                    micOff={!call.micOn} camOff={!call.camOn} speaking={call.localSpeaking}
                  />
                </div>
              </div>
            )}
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2">
              <ControlBar
                micOn={call.micOn} camOn={call.camOn} gridView={gridView} chatOpen={chatOpen}
                onMic={call.toggleMic} onCam={call.toggleCam}
                onGrid={() => setGridView((v) => !v)} onChat={() => setChatOpen((v) => !v)}
                onHangup={call.hangup}
              />
            </div>
          </div>
        )}
      </main>

      <ChatPanel
        open={chatOpen} onClose={() => setChatOpen(false)} messages={call.messages} onSend={call.sendChat}
        partnerName={partnerName} botEnabled={call.botEnabled} thinking={call.thinking}
      />
      <GamesPanel open={gamesOpen} onClose={() => setGamesOpen(false)} call={call} />
      <SelfiePanel open={selfieOpen} onClose={() => setSelfieOpen(false)} />
    </div>
  );
}
