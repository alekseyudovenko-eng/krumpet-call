import { useCallback, useEffect, useRef, useState } from 'react';

export const TITLES = { ttt: '❌ Крестики-нолики', four: '🔴 Четыре в ряд', memory: '🧠 Найди пару', draw: '🎨 Рисуем вместе' };
export const PICTURES = ['🐱', '🐶', '🦊', '🐼', '🦄', '🐙', '🍓', '🧁'];
export const COLORS = ['#43301f', '#d9534f', '#f6b755', '#2e8b45', '#3b7dd8', '#a259c4', '#ffffff']; // последний — ластик

function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Ищет ряд из len одинаковых фишек на поле w×h
export function findLine(cells, w, h, len) {
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
        const line = [];
        for (let k = 0; k < len; k++) {
          const cx = x + dx * k, cy = y + dy * k;
          if (cx < 0 || cx >= w || cy < 0 || cy >= h) break;
          line.push(cy * w + cx);
        }
        if (line.length === len && cells[line[0]] && line.every((i) => cells[i] === cells[line[0]])) return line;
      }
  return null;
}

export const other = (r) => (r === 'a' ? 'b' : 'a');

const fresh = (key, role) => {
  const base = { id: Date.now(), n: 0, turn: role };
  if (key === 'ttt') return { ...base, cells: Array(9).fill('') };
  if (key === 'four') return { ...base, cells: Array(42).fill('') };
  return { ...base, cards: shuffled([...PICTURES, ...PICTURES]), found: Array(16).fill(''), open: [] };
};

const newer = (a, b) => !b || a.id > b.id || (a.id === b.id && a.n > b.n);
const validStroke = (s) => s && [s.x1, s.y1, s.x2, s.y2].every(Number.isFinite) && Number.isInteger(s.c) && s.c >= 0 && s.c < COLORS.length;

export function useGames({ sendRaw, getRole, addGameListener, ready }) {
  const [current, setCurrent] = useState('ttt');
  const [games, setGames] = useState({}); // key -> state
  const [strokes, setStrokes] = useState([]);
  const gamesRef = useRef(games);
  gamesRef.current = games;
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;

  useEffect(() => addGameListener((msg) => {
    if (msg.t === '_connected') {
      Object.entries(gamesRef.current).forEach(([key, state]) => sendRaw({ t: 'game', key, state }));
      return;
    }
    if (msg.t === 'game' && Object.hasOwn(TITLES, msg.key) && msg.key !== 'draw') {
      if (!newer(msg.state, gamesRef.current[msg.key])) return;
      const isNewGame = gamesRef.current[msg.key]?.id !== msg.state.id;
      setGames((g) => ({ ...g, [msg.key]: msg.state }));
      if (isNewGame) setCurrent(msg.key);
    } else if (msg.t === 'stroke' && validStroke(msg.s)) {
      setStrokes((s) => [...s, msg.s]);
    } else if (msg.t === 'wipe') {
      setStrokes([]);
    }
  }), [addGameListener, sendRaw]);

  const commit = useCallback((key, state) => {
    const next = { ...state, n: state.n + 1 };
    setGames((g) => ({ ...g, [key]: next }));
    sendRaw({ t: 'game', key, state: next });
  }, [sendRaw]);

  const restart = useCallback((key) => {
    if (!ready) return;
    const state = fresh(key, getRole());
    setGames((g) => ({ ...g, [key]: state }));
    sendRaw({ t: 'game', key, state });
  }, [ready, getRole, sendRaw]);

  const play = useCallback((key, index) => {
    const role = getRole();
    const game = gamesRef.current[key];
    if (!game || game.turn !== role || !ready) return;
    if (key === 'memory') {
      const visible = game.found[index] || game.open.includes(index);
      if (visible || game.open.length > 1) return;
      const open = [...game.open, index];
      let next = { ...game, open };
      if (open.length === 2 && game.cards[open[0]] === game.cards[open[1]]) {
        const found = [...game.found];
        found[open[0]] = found[open[1]] = role;
        next = { ...next, found, open: [] };
      }
      commit('memory', next);
      return;
    }
    const [w] = key === 'ttt' ? [3, 3, 3] : [7, 6, 4];
    let at = index;
    if (key === 'four') { for (at = 35 + (index % 7); at >= 0 && game.cells[at]; at -= 7); }
    if (at < 0 || game.cells[at]) return;
    const cells = [...game.cells];
    cells[at] = role;
    commit(key, { ...game, cells, turn: other(role) });
  }, [getRole, ready, commit]);

  // Несовпавшую пару в "Найди пару" показываем секунду, потом передаём ход
  useEffect(() => {
    const game = games.memory;
    const role = getRole();
    if (!game || game.open.length !== 2 || game.turn !== role || !ready) return;
    const t = setTimeout(() => commit('memory', { ...game, open: [] , turn: other(role) }), 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [games.memory, ready]);

  const addStroke = useCallback((s) => {
    setStrokes((arr) => [...arr, s]);
    sendRaw({ t: 'stroke', s });
  }, [sendRaw]);

  const wipe = useCallback(() => { setStrokes([]); sendRaw({ t: 'wipe' }); }, [sendRaw]);

  return { current, setCurrent, games, strokes, play, restart, addStroke, wipe, getRole };
}
