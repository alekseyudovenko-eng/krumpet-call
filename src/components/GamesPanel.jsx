import { useEffect, useRef, useState } from 'react';
import { X, Eraser } from 'lucide-react';
import { useGames, TITLES, COLORS, findLine, other } from '../hooks/useGames.js';

const MARKS = { ttt: { a: '❌', b: '⭕' }, four: { a: '🔴', b: '🟡' } };

function statusText(ready, role, turn, winner) {
  if (!ready) return 'Ждём, пока вы оба будете в сети…';
  if (winner === 'draw') return 'Ничья! 🤝';
  if (winner) return winner === role ? 'Ты побеждаешь! 🎉' : 'В этот раз победа у соперника 👏';
  return turn === role ? 'Твой ход' : 'Ход соперника…';
}

function LineBoard({ gkey, game, role, ready, onPlay }) {
  const [w, h, len] = gkey === 'ttt' ? [3, 3, 3] : [7, 6, 4];
  const line = findLine(game.cells, w, h, len);
  const winner = line ? game.cells[line[0]] : game.cells.every(Boolean) ? 'draw' : '';
  const marks = MARKS[gkey];
  return (
    <>
      <p className="mb-3 text-center text-sm text-[var(--color-ink-1)]">
        {statusText(ready, role, game.turn, winner)} <span className="font-mono">(ты: {marks[role]})</span>
      </p>
      <div
        className="mx-auto grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${w}, minmax(0,1fr))`, maxWidth: gkey === 'ttt' ? 280 : 420 }}
      >
        {game.cells.map((cell, i) => (
          <button
            key={i}
            onClick={() => onPlay(i)}
            disabled={!!winner || game.turn !== role || !ready}
            aria-label={`Клетка ${i + 1}`}
            className={`press grid aspect-square place-items-center rounded-[var(--radius-btn)] border text-2xl
              ${line?.includes(i) ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/15' : 'border-black/[0.08] bg-[var(--color-surface-1)] dark:border-white/[0.08]'}`}
          >
            {marks[cell] ?? ''}
          </button>
        ))}
      </div>
    </>
  );
}

function MemoryBoard({ game, role, ready, onPlay }) {
  const mine = game.found.filter((f) => f === role).length / 2;
  const theirs = game.found.filter((f) => f && f !== role).length / 2;
  const done = game.found.every(Boolean);
  const winner = done ? (mine === theirs ? 'draw' : mine > theirs ? role : other(role)) : '';
  return (
    <>
      <p className="mb-3 text-center text-sm text-[var(--color-ink-1)]">
        {statusText(ready, role, game.turn, winner)} · Пары: ты {mine}, соперник {theirs}
      </p>
      <div className="mx-auto grid grid-cols-4 gap-1.5" style={{ maxWidth: 360 }}>
        {game.cards.map((card, i) => {
          const visible = game.found[i] || game.open.includes(i);
          return (
            <button
              key={i}
              onClick={() => onPlay(i)}
              disabled={visible || game.turn !== role || game.open.length > 1 || !ready}
              aria-label={`Карта ${i + 1}`}
              className={`press grid aspect-square place-items-center rounded-[var(--radius-btn)] border text-2xl
                ${game.found[i] ? 'border-[var(--color-accent)] bg-[var(--color-accent)]/15' : 'border-black/[0.08] bg-[var(--color-surface-1)] dark:border-white/[0.08]'}`}
            >
              {visible ? card : '❔'}
            </button>
          );
        })}
      </div>
    </>
  );
}

function DrawBoard({ strokes, color, setColor, onStroke, onWipe }) {
  const canvasRef = useRef(null);
  const lastRef = useRef(null);

  const draw = (s) => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = COLORS[s.c];
    ctx.lineWidth = s.c === 6 ? 36 : 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s.x1 * canvasRef.current.width, s.y1 * canvasRef.current.height);
    ctx.lineTo(s.x2 * canvasRef.current.width, s.y2 * canvasRef.current.height);
    ctx.stroke();
  };

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    strokes.forEach(draw);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes.length === 0]);

  useEffect(() => {
    if (strokes.length) draw(strokes[strokes.length - 1]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes.length]);

  const point = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-center gap-1.5">
        {COLORS.map((c, i) => (
          <button
            key={i}
            onClick={() => setColor(i)}
            aria-label={i === 6 ? 'Ластик' : `Цвет ${i + 1}`}
            className={`press grid h-8 w-8 place-items-center rounded-full border-2 ${color === i ? 'border-[var(--color-accent)]' : 'border-transparent'}`}
            style={{ background: i === 6 ? '#fff' : c, boxShadow: i === 6 ? 'inset 0 0 0 1px rgba(0,0,0,.15)' : undefined }}
          >
            {i === 6 && <Eraser size={14} strokeWidth={1.5} className="text-black/50" />}
          </button>
        ))}
      </div>
      <canvas
        ref={canvasRef}
        width={800} height={600}
        className="mx-auto block w-full max-w-xl touch-none rounded-[var(--radius-panel)] border border-black/[0.08] bg-white dark:border-white/[0.08]"
        onPointerDown={(e) => { e.target.setPointerCapture(e.pointerId); lastRef.current = point(e); }}
        onPointerUp={() => (lastRef.current = null)}
        onPointerCancel={() => (lastRef.current = null)}
        onPointerMove={(e) => {
          if (!lastRef.current) return;
          const [x2, y2] = point(e);
          const s = { x1: lastRef.current[0], y1: lastRef.current[1], x2, y2, c: color };
          lastRef.current = [x2, y2];
          onStroke(s);
        }}
      />
      <button onClick={onWipe} className="press mx-auto mt-3 block rounded-[var(--radius-pill)] border border-black/[0.08] px-4 py-2 text-sm dark:border-white/[0.08]">
        Очистить лист
      </button>
    </div>
  );
}

export default function GamesPanel({ open, onClose, call }) {
  const { sendRaw, getRole, addGameListener, status } = call;
  const ready = status === 'online';
  const games = useGames({ sendRaw, getRole, addGameListener, ready });
  const [color, setColor] = useState(2);
  const role = getRole();

  if (!open) return null;
  const game = games.games[games.current];

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[var(--color-surface-0)]">
      <div className="glass flex items-center justify-between px-5 py-3.5">
        <h2 className="tracking-tight-head text-sm font-semibold">Игры</h2>
        <button onClick={onClose} className="press grid h-9 w-9 place-items-center rounded-full text-[var(--color-ink-1)] hover:bg-[var(--color-surface-2)]" aria-label="Закрыть игры">
          <X size={16} strokeWidth={1.5} />
        </button>
      </div>
      <div className="flex gap-2 overflow-x-auto px-5 py-3">
        {Object.entries(TITLES).map(([key, title]) => (
          <button
            key={key}
            onClick={() => games.setCurrent(key)}
            className={`press flex-none rounded-[var(--radius-pill)] border px-3.5 py-1.5 text-sm
              ${games.current === key ? 'border-transparent bg-[var(--color-accent)] text-[var(--color-surface-0)]' : 'border-black/[0.08] dark:border-white/[0.08]'}`}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto px-5 pb-8">
        {games.current === 'draw' ? (
          <DrawBoard strokes={games.strokes} color={color} setColor={setColor} onStroke={games.addStroke} onWipe={games.wipe} />
        ) : game ? (
          games.current === 'memory'
            ? <MemoryBoard game={game} role={role} ready={ready} onPlay={(i) => games.play('memory', i)} />
            : <LineBoard gkey={games.current} game={game} role={role} ready={ready} onPlay={(i) => games.play(games.current, i)} />
        ) : (
          <p className="pt-10 text-center text-sm text-[var(--color-ink-1)]">{ready ? 'Начнём?' : 'Ждём, пока вы оба будете в сети…'}</p>
        )}
        {games.current !== 'draw' && (
          <button
            onClick={() => games.restart(games.current)}
            disabled={!ready}
            className="press mx-auto mt-5 block rounded-[var(--radius-pill)] bg-[var(--color-accent)] px-5 py-2.5 text-sm font-medium text-[var(--color-surface-0)] disabled:opacity-40"
          >
            {game ? 'Новая игра' : 'Играть'}
          </button>
        )}
      </div>
    </div>
  );
}
