// Сервер поиска собеседника (сигналинг), совместимый с протоколом PeerJS — замена публичного
// 0.peerjs.com на случай, если он заблокирован у кого-то из семьи. Сам видео/звук/чат по-прежнему
// идёт напрямую между устройствами (WebRTC) — эта функция только помогает им найти друг друга и
// обменяться предложением/ответом/ICE-кандидатами, ничего не видит и не сохраняет.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const ALLOWED_ORIGIN = /^https:\/\/alekseyudovenko-eng\.github\.io$|^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/;

type Peer = { socket: WebSocket; token: string | null };
const peers = new Map<string, Peer>();

Deno.serve((req) => {
  const origin = req.headers.get("origin");
  if (req.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("ok");
  if (!origin || !ALLOWED_ORIGIN.test(origin)) return new Response("forbidden", { status: 403 });

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const token = url.searchParams.get("token");
  if (!id) return new Response("missing id", { status: 400 });

  const { socket, response } = Deno.upgradeWebSocket(req);

  socket.onopen = () => {
    const existing = peers.get(id);
    // Чужой уже держит этот id активным соединением — отказываем новому (ID-TAKEN), как настоящий
    // сервер PeerJS; клиент сам попробует другую роль/id. Не выгоняем старого.
    if (existing && existing.socket.readyState === WebSocket.OPEN && existing.token !== token) {
      socket.send(JSON.stringify({ type: "ID-TAKEN" }));
      socket.close();
      return;
    }
    peers.set(id, { socket, token });
    socket.send(JSON.stringify({ type: "OPEN" }));
  };

  const heartbeat = setInterval(() => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "HEARTBEAT" }));
  }, 20_000);

  socket.onmessage = (ev) => {
    let msg: { type?: string; dst?: string } | null = null;
    try { msg = JSON.parse(ev.data); } catch { return; }
    if (!msg?.dst) return;
    const target = peers.get(msg.dst);
    if (!target || target.socket.readyState !== WebSocket.OPEN) {
      socket.send(JSON.stringify({ type: "LEAVE", src: msg.dst }));
      return;
    }
    target.socket.send(JSON.stringify({ ...msg, src: id }));
  };

  socket.onclose = () => {
    clearInterval(heartbeat);
    if (peers.get(id)?.socket === socket) peers.delete(id);
  };

  return response;
});
