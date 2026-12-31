/*
 * 额间猜猜乐 · 2–8 人联机服务器
 * 零第三方依赖：Node 原生 http + crypto 实现静态托管与 RFC6455 WebSocket。
 * 运行：node server.js  （默认端口 8765，可用环境变量 PORT 修改）
 */
"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const os = require("os");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8765);
const FAST = process.env.FAST === "1";
const AUTO_ASK_MS = FAST ? 3500 : 20000; // 轮到后未点击提问，20 秒自动开始倒计时
const DRUM_MS = FAST ? 500 : 3000;
const RESULT_HOLD_MS = FAST ? 700 : 1600;
const ROUND_MAX_MS = FAST ? 0 : 15 * 60 * 1000;

// 加载卡牌数据（cards.js 挂载在 window.GAME_DATA 上）
global.window = {};
require(path.join(ROOT, "cards.js"));
const PACKS = global.window.GAME_DATA.PACKS;
const PACK_MAP = Object.fromEntries(PACKS.map((p) => [p.id, p]));
const CARD_MAP = {};
Object.values(PACK_MAP).forEach((p) => p.cards.forEach((c) => { CARD_MAP[c.id] = c; }));

const VALID_SPECIES = ["bear", "cat", "penguin", "shiba", "rabbit", "fox", "sheep", "owl"];
const ALLOWED_ASK_SECONDS = [15, 20, 30, 45, 60];
const ALLOWED_ROUNDS = [1, 3, 5];
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function getLanUrls(port) {
  const urls = [];
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    if (!list) continue;
    for (const n of list) {
      if (n.family === "IPv4" && !n.internal) urls.push(`http://${n.address}:${port}`);
    }
  }
  return urls;
}

/* ---------------- 静态 HTTP 服务 ---------------- */
const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, "http://localhost");
  if (urlObj.pathname === "/healthz") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
    res.end("ok");
    return;
  }
  if (urlObj.pathname === "/api/info") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ ok: true, port: PORT, duo: true, lanUrls: getLanUrls(PORT), publicUrl: process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || "", rooms: rooms.size }));
    return;
  }
  let pathname = decodeURIComponent(urlObj.pathname);
  if (pathname === "/") pathname = "/index.html";
  const filePath = path.normalize(path.join(ROOT, pathname));
  const rel = path.relative(ROOT, filePath);
  const segs = rel.split(path.sep);
  const hiddenSeg = segs.some((s) => s.startsWith("."));
  const blocked = rel.startsWith("..") || path.isAbsolute(rel) || hiddenSeg ||
    /\.(json|md|ya?ml|exe|msi|zip|map)$/i.test(filePath) ||
    path.basename(filePath) === "server.js";
  if (blocked) {
    res.writeHead(403); res.end("Forbidden"); return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end("Not found"); return; }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  });
});

/* ---------------- RFC6455 WebSocket 最小实现 ---------------- */
const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

function encodeFrame(str, opcode = 0x1) {
  const payload = Buffer.from(str, "utf8");
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function send(ws, obj) {
  if (!ws || ws.destroyed || !ws.writable) return;
  try { ws.write(encodeFrame(JSON.stringify(obj))); } catch (_) {}
}

server.on("upgrade", (req, socket) => {
  const urlObj = new URL(req.url, "http://localhost");
  if (urlObj.pathname !== "/ws") { socket.destroy(); return; }
  const key = req.headers["sec-websocket-key"];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash("sha1").update(key + WS_GUID).digest("base64");
  socket.write([
    "HTTP/1.1 101 Switching Protocols",
    "Upgrade: websocket",
    "Connection: Upgrade",
    `Sec-WebSocket-Accept: ${accept}`,
    "\r\n"
  ].join("\r\n"));
  socket.setNoDelay(true);
  socket.wsState = { buf: Buffer.alloc(0), frags: [], roomCode: null, playerId: null };

  socket.on("data", (chunk) => {
    try {
      socket.wsState.buf = Buffer.concat([socket.wsState.buf, chunk]);
      drainSocket(socket);
    } catch (e) {
      try { socket.destroy(); } catch (_) {}
    }
  });
  const cleanup = () => handleSocketClose(socket);
  socket.on("close", cleanup);
  socket.on("error", cleanup);
});

function drainSocket(socket) {
  const st = socket.wsState;
  while (true) {
    const b = st.buf;
    if (b.length < 2) return;
    const fin = (b[0] & 0x80) !== 0;
    const opcode = b[0] & 0x0f;
    const masked = (b[1] & 0x80) !== 0;
    let len = b[1] & 0x7f;
    let offset = 2;
    if (len === 126) {
      if (b.length < 4) return;
      len = b.readUInt16BE(2); offset = 4;
    } else if (len === 127) {
      if (b.length < 10) return;
      len = Number(b.readBigUInt64BE(2)); offset = 10;
    }
    if (len > 256 * 1024) { socket.destroy(); return; }
    const maskLen = masked ? 4 : 0;
    if (b.length < offset + maskLen + len) return;
    const mask = masked ? b.subarray(offset, offset + 4) : null;
    const payload = Buffer.alloc(len);
    for (let i = 0; i < len; i++) payload[i] = b[offset + maskLen + i] ^ (masked ? mask[i % 4] : 0);
    st.buf = b.subarray(offset + maskLen + len);

    if (opcode === 0x8) { try { socket.end(encodeFrame("", 0x8)); } catch (_) {} handleSocketClose(socket); return; }
    if (opcode === 0x9) { socket.write(encodeFrame(payload.toString("utf8"), 0xa)); continue; }
    if (opcode === 0xa) continue;
    if (opcode !== 0x1 && opcode !== 0x2 && opcode !== 0x0) continue;
    if (opcode === 0x1 || opcode === 0x2 || opcode === 0x0) {
      st.frags.push(payload);
      if (fin) {
        const full = Buffer.concat(st.frags).toString("utf8");
        st.frags = [];
        let msg;
        try { msg = JSON.parse(full); } catch (_) { continue; }
        handleMessage(socket, msg);
      }
    }
  }
}

/* ---------------- 房间与游戏逻辑 ---------------- */
const rooms = new Map();

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function genCode() {
  for (let tries = 0; tries < 100; tries++) {
    let s = "";
    for (let i = 0; i < 4; i++) s += CODE_CHARS[crypto.randomInt(CODE_CHARS.length)];
    if (!rooms.has(s)) return s;
  }
  return "R" + Date.now().toString().slice(-3);
}
function cleanName(v) {
  const s = String(v || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 10);
  return s || "小伙伴";
}
const MAX_PLAYERS = 8;
const MIN_PLAYERS = 2;
const THEME_PACK_IDS = PACKS.filter((p) => !p.mixed).map((p) => p.id);

function resolvePackIds(settings) {
  if (Array.isArray(settings.packIds) && settings.packIds.length) {
    const valid = [...new Set(settings.packIds.filter((id) => PACK_MAP[id] && !PACK_MAP[id].mixed))];
    if (valid.length) return valid.slice(0, THEME_PACK_IDS.length);
  }
  const id = settings && settings.packId;
  if (id === "mixed") return THEME_PACK_IDS.slice();
  if (id && PACK_MAP[id] && !PACK_MAP[id].mixed) return [id];
  return [THEME_PACK_IDS[0]];
}

function packLabel(settings) {
  const ids = resolvePackIds(settings);
  if (ids.length === 1) return (PACK_MAP[ids[0]] || {}).name || "";
  if (ids.length >= THEME_PACK_IDS.length) return "大杂烩大乱斗";
  return `${(PACK_MAP[ids[0]] || {}).name || ""} 等 ${ids.length} 包混编`;
}

function publicCard(cardId) {
  const c = CARD_MAP[cardId];
  return c ? { id: c.id, name: c.name, hue: c.hue, emoji: c.emoji || "" } : null;
}

function createRoom(hostName, hostSpecies, ws) {
  const code = genCode();
  const host = makePlayer(1, hostName, hostSpecies, ws);
  const room = {
    code,
    hostId: host.id,
    nextPlayerId: 2,
    players: [host],
    phase: "lobby",
    settings: { packId: "animal", packIds: ["animal"], totalRounds: 3, askSeconds: 30 },
    round: 0,
    currentTurn: -1,
    askPhase: "wait",
    askEndsAt: 0,
    autoStartAt: 0,
    askSeq: 0,
    question: null,
    questionSeq: 0,
    answers: [],
    roundFirstGuesser: null,
    roundStartedAt: 0,
    guess: null,
    pendingAdvance: false,
    usedCardIds: new Set(),
    logs: [],
    logSeq: 0,
    timers: { auto: null, turn: null, guess: null, after: null, max: null, sweep: null, offline: null },
    emptySince: null
  };
  rooms.set(code, room);
  addLog(room, `房间 ${code} 已创建，等待伙伴们加入`, "score");
  bindSocketToPlayer(ws, room.code, host.id);
  send(ws, { type: "joined", roomCode: code, playerId: host.id, token: host.token });
  broadcastState(room);
  return room;
}

function makePlayer(id, name, species, ws) {
  return {
    id, token: crypto.randomBytes(16).toString("hex"),
    name: cleanName(name), species: VALID_SPECIES.includes(species) ? species : "bear",
    ws: ws || null, connected: !!ws,
    score: 0, status: "playing",
    rack: [], knocked: [], secretCardId: null, guessedCardId: null,
    roundPoints: 0, totalHits: 0, totalPops: 0, totalAsks: 0,
    lastToyAt: 0, lastAnsAt: 0
  };
}

function bindSocketToPlayer(ws, roomCode, playerId) {
  // 如果同一个 socket 之前绑过别的座位，先解绑
  if (ws.wsState.roomCode) handleSocketClose(ws, true);
  ws.wsState.roomCode = roomCode;
  ws.wsState.playerId = playerId;
}

function clearRoomTimers(room) {
  Object.keys(room.timers).forEach((k) => {
    if (room.timers[k]) clearTimeout(room.timers[k]);
    room.timers[k] = null;
  });
}

function addLog(room, text, type = "") {
  room.logs.push({ id: ++room.logSeq, text, type });
  if (room.logs.length > 60) room.logs.shift();
}

function broadcast(room, obj) {
  for (const p of room.players) if (p.connected) send(p.ws, obj);
}

function broadcastEvent(room, ev, data) {
  broadcast(room, { type: "event", ev, data: data || {} });
}

function sendErrorTo(ws, text) {
  send(ws, { type: "error", message: text });
}

function getRoomOf(socket) {
  if (!socket.wsState || !socket.wsState.roomCode) return null;
  return rooms.get(socket.wsState.roomCode) || null;
}
function getPlayerOf(socket) {
  const room = getRoomOf(socket);
  if (!room) return null;
  return room.players.find((p) => p.id === socket.wsState.playerId) || null;
}

function getPackCards(settings) {
  const ids = resolvePackIds(settings || {});
  const seen = new Set();
  const out = [];
  ids.forEach((id) => {
    const pack = PACK_MAP[id];
    if (!pack) return;
    pack.cards.forEach((c) => {
      if (!seen.has(c.id)) { seen.add(c.id); out.push(c); }
    });
  });
  return out;
}

function dealRound(room) {
  clearRoomTimers(room);
  room.round++;
  room.phase = "playing";
  room.guess = null;
  room.pendingAdvance = false;
  room.answers = [];
  room.roundFirstGuesser = null;
  room.roundStartedAt = Date.now();

  const pool = getPackCards(room.settings);
  // 共享不重复卡池尽量让 24 张候选不重复；玩家人数多或包小时允许从牌架内抽
  room.players.forEach((p, idx) => {
    const fresh = shuffle(pool.filter((c) => !room.usedCardIds.has(c.id)));
    const old = shuffle(pool.filter((c) => room.usedCardIds.has(c.id)));
    const rack = [...fresh, ...old].slice(0, 24);
    rack.forEach((c) => room.usedCardIds.add(c.id));
    p.rack = rack;
    p.knocked = [];
    // 自己的额头牌从自己的 24 张候选牌中抽取（允许和别人撞牌）
    p.secretCardId = choice(rack).id;
    p.guessedCardId = null;
    p.status = "playing";
    p.roundPoints = 0;
  });

  addLog(room, `—— 第 ${room.round} / ${room.settings.totalRounds} 小轮开始，新牌已贴上额头 ——`, "score");
  const startIdx = room.round === 1 ? crypto.randomInt(room.players.length) : (room.round - 1) % room.players.length;
  enterWaitTurn(room, room.players[startIdx].id);

  room.timers.max = setTimeout(() => {
    if (room.phase === "playing") { addLog(room, "本小轮时间到，自动进入小结"); endRound(room); }
  }, ROUND_MAX_MS || 999999999);

  broadcastEvent(room, "round-start", { round: room.round, totalRounds: room.settings.totalRounds });
  broadcastState(room);
}

function enterWaitTurn(room, playerId) {
  if (room.timers.turn) clearTimeout(room.timers.turn);
  if (room.timers.auto) clearTimeout(room.timers.auto);
  if (room.timers.offlineTurn) { clearTimeout(room.timers.offlineTurn); room.timers.offlineTurn = null; }
  room.currentTurn = playerId;
  room.askPhase = "wait";
  room.askEndsAt = 0;
  room.answers = [];
  room.question = null;
  room.askSeq++;
  const p = room.players.find((x) => x.id === playerId);
  if (!p) return;
  const autoDelay = p.connected ? AUTO_ASK_MS : Math.min(2500, AUTO_ASK_MS);
  room.autoStartAt = Date.now() + autoDelay;
  room.timers.auto = setTimeout(() => startAsking(room, true), autoDelay);
  addLog(room, p.connected ? `轮到 ${p.name} 提问（点击「开始提问」启动倒计时）` : `${p.name} 暂时离线，稍后自动跳过其提问`, "ask");
}

function startAsking(room, isAuto) {
  if (room.phase !== "playing" || room.askPhase !== "wait") return;
  if (room.guess) {
    if (room.timers.auto) clearTimeout(room.timers.auto);
    room.timers.auto = setTimeout(() => startAsking(room, isAuto), 600);
    return;
  }
  const p = room.players.find((x) => x.id === room.currentTurn);
  if (!p || p.status !== "playing") { advanceTurn(room); return; }
  if (!p.connected) { advanceTurn(room); return; }

  if (room.timers.auto) { clearTimeout(room.timers.auto); room.timers.auto = null; }
  room.askPhase = "asking";
  room.autoStartAt = 0;
  room.askEndsAt = Date.now() + room.settings.askSeconds * 1000;
  room.answers = [];
  room.question = null;
  room.askSeq++;
  p.totalAsks++;
  addLog(room, `${p.name} 开始提问！限时 ${room.settings.askSeconds} 秒${isAuto ? "（自动开始）" : ""}`, "ask");
  room.timers.turn = setTimeout(() => {
    if (room.phase !== "playing") return;
    if (room.guess) room.pendingAdvance = true;
    else advanceTurn(room, "timeout");
  }, room.settings.askSeconds * 1000);

  broadcastEvent(room, "ask-begin", { playerId: p.id, auto: !!isAuto, durationMs: room.settings.askSeconds * 1000 });
  broadcastState(room);
}

function advanceTurn(room, reason) {
  if (room.phase !== "playing") return;
  if (room.guess) { room.pendingAdvance = true; return; }
  if (reason === "timeout") {
    const prev = room.players.find((p) => p.id === room.currentTurn);
    if (prev) addLog(room, `${prev.name} 的提问倒计时结束`, "ask");
  }
  const candidates = room.players.filter((p) => p.status === "playing" && p.connected);
  if (!candidates.length) { endRound(room); return; }
  const curIdx = room.players.findIndex((p) => p.id === room.currentTurn);
  let next = null;
  for (let step = 1; step <= room.players.length; step++) {
    const idx = (Math.max(curIdx, 0) + step) % room.players.length;
    const cand = room.players[idx];
    if (cand.status === "playing" && cand.connected) { next = cand; break; }
  }
  if (!next) next = candidates[0];
  enterWaitTurn(room, next.id);
  broadcastState(room);
}

function startGuess(room, p, cardId) {
  if (room.phase !== "playing" || p.status !== "playing" || !p.connected) {
    sendErrorTo(p.ws, "当前状态不能竞猜（已猜中或已爆开的玩家本轮不能再猜）"); return;
  }
  if (room.guess) { sendErrorTo(p.ws, "场上正在揭晓另一份猜测，稍等两秒再提交！"); return; }
  const card = p.rack.find((c) => String(c.id) === String(cardId));
  if (!card) { sendErrorTo(p.ws, "这张牌不在你的候选牌架上"); return; }

  const correct = card.id === p.secretCardId;
  room.guess = { playerId: p.id, cardId: card.id, correct };
  room.pendingAdvance = false;
  p.guessedCardId = card.id;
  addLog(room, `${p.name} 提交了秘密猜测……`, "guess");
  broadcastEvent(room, "guess-start", { playerId: p.id, playerName: p.name, species: p.species, drumMs: DRUM_MS });
  broadcastState(room);

  room.timers.guess = setTimeout(() => resolveGuess(room), DRUM_MS);
}

function resolveGuess(room) {
  if (!room.guess || room.phase !== "playing") return;
  const g = room.guess;
  const p = room.players.find((x) => x.id === g.playerId);
  room.guess = null;
  if (!p) { broadcastState(room); return; }

  const guessCard = CARD_MAP[g.cardId];
  const actualCard = CARD_MAP[p.secretCardId];
  let breakdown = [];
  if (g.correct) {
    const first = room.roundFirstGuesser == null ? 5 : 0;
    const fast = (Date.now() - room.roundStartedAt < 45000) ? 2 : 0;
    if (first) room.roundFirstGuesser = p.id;
    const base = 3;
    const pts = base + first + fast;
    p.score += pts;
    p.roundPoints += pts;
    p.status = "correct";
    p.totalHits++;
    breakdown.push({ label: "猜对基础分", pts: base });
    if (first) breakdown.push({ label: "本轮首个猜中", pts: first });
    if (fast) breakdown.push({ label: "开轮 45 秒内猜中", pts: fast });
    addLog(room, `${p.name} 猜中了「${guessCard.name}」！+${pts} 分`, "score");
  } else {
    p.status = "popped";
    p.totalPops++;
    breakdown.push({ label: "猜错惩罚：玩偶爆成棉花", pts: 0 });
    addLog(room, `${p.name} 猜错爆开了！（正解是 ${actualCard.name}），本轮继续帮别人作答`, "pop");
  }

  const payload = {
    playerId: p.id, playerName: p.name, species: p.species,
    correct: g.correct, guessedCard: publicCard(guessCard.id), actualCard: publicCard(actualCard.id),
    points: g.correct ? breakdown.reduce((s, b) => s + b.pts, 0) : 0,
    totalScore: p.score, breakdown, holdMs: RESULT_HOLD_MS
  };
  broadcastEvent(room, "guess-result", payload);
  broadcastState(room);

  room.timers.after = setTimeout(() => {
    if (room.phase !== "playing") return;
    const left = room.players.filter((x) => x.status === "playing" && x.connected);
    if (!left.length) { endRound(room); return; }
    const turnOwnerChanged = room.currentTurn === p.id && p.status !== "playing";
    const timerExpired = room.askPhase === "asking" && room.askEndsAt <= Date.now();
    if (room.pendingAdvance || turnOwnerChanged || timerExpired) {
      advanceTurn(room);
    } else {
      if (room.askPhase === "wait" && room.autoStartAt && room.autoStartAt <= Date.now() + 300) {
        startAsking(room, true);
      } else {
        broadcastState(room);
      }
    }
  }, RESULT_HOLD_MS);
}

function endRound(room) {
  if (room.phase !== "playing") return;
  clearRoomTimers(room);
  room.guess = null;
  room.phase = "round-end";
  room.askPhase = "wait";
  room.askEndsAt = 0;
  room.autoStartAt = 0;
  const leftPlaying = room.players.filter((p) => p.status === "playing").length;
  addLog(room, `第 ${room.round} 小轮结束！` + (leftPlaying ? `（${leftPlaying} 位伙伴尚未猜中）` : "全员已决出胜负！"), "score");
  broadcastEvent(room, "round-end", { round: room.round });
  broadcastState(room);
}

function nextRoundOrFinal(room) {
  if (room.phase !== "round-end") return;
  if (room.round < room.settings.totalRounds) dealRound(room);
  else {
    room.phase = "final";
    addLog(room, `茶会圆满结束！皇冠属于总得分最高的玩家。`, "score");
    broadcastEvent(room, "final", {});
    broadcastState(room);
  }
}

function backToLobby(room, reasonText) {
  clearRoomTimers(room);
  room.phase = "lobby";
  room.round = 0;
  room.currentTurn = -1;
  room.askPhase = "wait";
  room.askEndsAt = 0;
  room.autoStartAt = 0;
  room.answers = [];
  room.question = null;
  room.guess = null;
  room.players.forEach((p) => {
    p.score = 0; p.status = "playing"; p.roundPoints = 0;
    p.totalHits = 0; p.totalPops = 0; p.totalAsks = 0;
    p.rack = []; p.knocked = []; p.secretCardId = null;
  });
  room.usedCardIds = new Set();
  if (reasonText) addLog(room, reasonText, "score");
  broadcastEvent(room, "back-lobby", {});
  broadcastState(room);
}

function removeFromRoom(room, p, reasonText) {
  if (p.ws) p.ws.wsState = { buf: Buffer.alloc(0), frags: [] };
  const wasCurrent = room.currentTurn === p.id;
  room.players = room.players.filter((x) => x.id !== p.id);
  addLog(room, `${p.name} ${reasonText || "离开了房间"}`, "pop");
  if (room.hostId === p.id || !room.players.some((x) => x.id === room.hostId && x.connected)) {
    const nextHost = room.players.find((x) => x.connected);
    room.hostId = nextHost ? nextHost.id : -1;
  }
  const connectedCount = room.players.filter((x) => x.connected).length;
  if (room.phase !== "lobby" && connectedCount < 2) {
    backToLobby(room, "当前连接人数不足 2 人，已回到房间大厅");
    return;
  }
  if (room.phase === "playing" && wasCurrent) {
    if (room.guess) room.pendingAdvance = true;
    else advanceTurn(room);
  } else {
    if (room.phase === "playing") {
      const left = room.players.filter((x) => x.status === "playing" && x.connected);
      if (!left.length) { endRound(room); return; }
    }
    broadcastState(room);
  }
}

function handleSocketClose(socket, soft) {
  if (!socket.wsState || !socket.wsState.roomCode) return;
  const code = socket.wsState.roomCode;
  const playerId = socket.wsState.playerId;
  socket.wsState.roomCode = null;
  socket.wsState.playerId = null;
  const room = rooms.get(code);
  if (!room) return;
  const p = room.players.find((x) => x.id === playerId);
  if (!p || p.ws !== socket) return; // 旧 socket 关闭，不影响已重连的新连接
  p.connected = false;
  p.ws = null;
  addLog(room, `${p.name} 掉线了（重新打开页面可自动回到座位）`);

  const connectedCount = room.players.filter((x) => x.connected).length;
  if (connectedCount === 0) {
    room.emptySince = Date.now();
    clearTimeout(room.timers.sweep);
    room.timers.sweep = setTimeout(() => {
      const r = rooms.get(code);
      if (r && !r.players.some((x) => x.connected)) { clearRoomTimers(r); rooms.delete(code); }
    }, 120000);
    return;
  }
  // 房主只在房间大厅阶段迁移，避免对局中短暂掉线重连后权限错乱
  if (room.hostId === p.id && room.phase === "lobby") {
    const nextHost = room.players.find((x) => x.connected);
    if (nextHost) { room.hostId = nextHost.id; addLog(room, `${nextHost.name} 接任房主`, "score"); }
  }
  if (room.phase === "playing") {
    if (room.currentTurn === p.id) {
      clearTimeout(room.timers.offlineTurn);
      room.timers.offlineTurn = setTimeout(() => {
        const liveNow = room.players.filter((x) => x.connected).length;
        if (room.phase === "playing" && room.currentTurn === p.id && !p.connected && liveNow >= 2) advanceTurn(room);
      }, 2000);
    }
    // 手机切后台/锁屏常见：保留座位与牌局 90 秒，宽限内重连可原样继续；超时仍不足 2 人在线才回大厅
    if (connectedCount < 2) {
      addLog(room, `已保留座位与牌局，等待 90 秒供掉线伙伴回来`, "score");
      clearTimeout(room.timers.offline);
      room.timers.offline = setTimeout(() => {
        if (room.phase === "playing" && room.players.filter((x) => x.connected).length < 2) {
          backToLobby(room, "伙伴掉线超过 90 秒未归，已退回房间大厅（席位保留，可重新开局）");
        }
      }, FAST ? 8000 : 90000);
    }
    const left = room.players.filter((x) => x.status === "playing" && x.connected);
    if (!left.length && !room.guess) { endRound(room); return; }
  }
  if (!soft) broadcastState(room);
  else broadcastState(room);
}

/* ---------------- 消息路由 ---------------- */
function handleMessage(ws, msg) {
  if (!msg || typeof msg.type !== "string") return;

  if (msg.type === "create") {
    // 建房前若已在其它房间，先干净离开
    leaveCurrentSocket(ws, false);
    createRoom(msg.name, msg.avatar, ws);
    return;
  }
  if (msg.type === "join") {
    const code = String(msg.roomCode || "").toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) { sendErrorTo(ws, `找不到房间 ${code || "（空）"}，请检查房间号`); return; }
    if (room.phase !== "lobby") { sendErrorTo(ws, "该房间的对局已经开始啦，等本局结束后再加入吧"); return; }
    if (room.players.length >= MAX_PLAYERS) {
      // 大厅满员时，允许新加入的伙伴顶掉当前已掉线的非房主空座
      room.players.slice().filter((x) => !x.connected && x.id !== room.hostId).forEach((x) => {
        removeFromRoom(room, x, "的离线席位已让给新伙伴");
      });
    }
    if (room.players.length >= MAX_PLAYERS) { sendErrorTo(ws, `房间已经满员啦（最多 ${MAX_PLAYERS} 人）`); return; }
    leaveCurrentSocket(ws, false);
    const takenNames = new Set(room.players.map((p) => p.name));
    let name = cleanName(msg.name);
    if (takenNames.has(name)) name = (name + Math.floor(Math.random() * 90 + 10)).slice(0, 12);
    const p = makePlayer(room.nextPlayerId++, name, msg.avatar, ws);
    room.players.push(p);
    room.emptySince = null;
    if (room.hostId === -1 || !room.players.some((x) => x.id === room.hostId && x.connected)) room.hostId = p.id;
    bindSocketToPlayer(ws, code, p.id);
    addLog(room, `${p.name} 加入了茶会（当前 ${room.players.length} 人）`, "score");
    send(ws, { type: "joined", roomCode: code, playerId: p.id, token: p.token });
    broadcastEvent(room, "player-join", { name: p.name });
    broadcastState(room);
    return;
  }
  if (msg.type === "rejoin") {
    const code = String(msg.roomCode || "").toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) { sendErrorTo(ws, "原房间已结束或已解散"); return; }
    const p = room.players.find((x) => x.id === Number(msg.playerId) && x.token === msg.token);
    if (!p) { sendErrorTo(ws, "座位已失效，请重新加入房间"); return; }
    leaveCurrentSocket(ws, false);
    p.ws = ws;
    p.connected = true;
    room.emptySince = null;
    if (room.players.filter((x) => x.connected).length >= 2 && room.timers.offline) {
      clearTimeout(room.timers.offline);
      room.timers.offline = null;
    }
    if (room.timers.offlineTurn) { clearTimeout(room.timers.offlineTurn); room.timers.offlineTurn = null; }
    bindSocketToPlayer(ws, code, p.id);
    addLog(room, `${p.name} 重新连接回来了`, "score");
    send(ws, { type: "joined", roomCode: code, playerId: p.id, token: p.token });
    broadcastState(room);
    return;
  }
  if (msg.type === "ping") { send(ws, { type: "pong", t: Date.now() }); return; }

  const room = getRoomOf(ws);
  const me = getPlayerOf(ws);
  if (!room || !me || !me.connected) return;

  switch (msg.type) {
    case "leave": {
      leaveCurrentSocket(ws, true);
      send(ws, { type: "left" });
      break;
    }
    case "lobby-settings": {
      if (room.hostId !== me.id || room.phase !== "lobby") return;
      if (Array.isArray(msg.packIds)) {
        let ids = msg.packIds.map(String);
        if (ids.includes("mixed")) ids = THEME_PACK_IDS.slice();
        ids = [...new Set(ids.filter((id) => PACK_MAP[id] && !PACK_MAP[id].mixed))].slice(0, THEME_PACK_IDS.length);
        if (ids.length) {
          room.settings.packIds = ids;
          room.settings.packId = ids.length === 1 ? ids[0] : (ids.length === THEME_PACK_IDS.length ? "mixed" : "custom");
        }
      } else if (msg.packId && PACK_MAP[msg.packId]) {
        if (msg.packId === "mixed") { room.settings.packIds = THEME_PACK_IDS.slice(); room.settings.packId = "mixed"; }
        else { room.settings.packIds = [msg.packId]; room.settings.packId = msg.packId; }
      }
      if (ALLOWED_ROUNDS.includes(Number(msg.totalRounds))) room.settings.totalRounds = Number(msg.totalRounds);
      if (ALLOWED_ASK_SECONDS.includes(Number(msg.askSeconds))) room.settings.askSeconds = Number(msg.askSeconds);
      broadcastState(room);
      break;
    }
    case "change-avatar": {
      if (room.phase !== "lobby" || !VALID_SPECIES.includes(msg.avatar)) return;
      me.species = msg.avatar;
      if (msg.name) me.name = cleanName(msg.name);
      broadcastState(room);
      break;
    }
    case "start-game": {
      if (room.hostId !== me.id || (room.phase !== "lobby" && room.phase !== "final")) return;
      const active = room.players.filter((p) => p.connected);
      if (active.length < 2) { sendErrorTo(ws, `至少需要 2 名玩家在线才能开局（当前 ${active.length} 人）`); return; }
      room.players = room.players.filter((p) => p.connected);
      room.players.forEach((p) => { p.score = 0; p.totalHits = 0; p.totalPops = 0; p.totalAsks = 0; });
      room.round = 0;
      room.usedCardIds = new Set();
      room.logs = []; room.logSeq = 0;
      room.settings.packIds = resolvePackIds(room.settings);
      addLog(room, `茶会开始！${active.length} 位伙伴围坐，卡包「${packLabel(room.settings)}」，共 ${room.settings.totalRounds} 小轮`, "score");
      dealRound(room);
      break;
    }
    case "begin-ask": {
      if (room.phase !== "playing" || room.currentTurn !== me.id || me.status !== "playing") return;
      startAsking(room, false);
      break;
    }
    case "send-question": {
      if (room.phase !== "playing" || room.askPhase !== "asking" || room.currentTurn !== me.id || me.status !== "playing") {
        sendErrorTo(ws, "现在不是你的提问倒计时时间，无法发送问题");
        break;
      }
      const text = String(msg.text || "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (!text) { sendErrorTo(ws, "请先输入想问的问题再点提问"); break; }
      room.questionSeq = (room.questionSeq || 0) + 1;
      room.question = { text, fromId: me.id, seq: room.questionSeq, at: Date.now() };
      addLog(room, `${me.name} 发来问题：「${text}」`, "ask");
      broadcastEvent(room, "question-sent", { playerId: me.id, name: me.name, text, seq: room.questionSeq });
      broadcastState(room);
      break;
    }
    case "end-turn": {
      if (room.phase !== "playing" || room.currentTurn !== me.id) return;
      addLog(room, `${me.name} 主动结束提问`, "ask");
      advanceTurn(room, "manual");
      break;
    }
    case "answer": {
      if (room.phase !== "playing" || room.askPhase !== "asking" || room.currentTurn === me.id) return;
      if (!["yes", "no", "unsure"].includes(msg.value)) return;
      const now = Date.now();
      if (now - me.lastAnsAt < 250) return;
      me.lastAnsAt = now;
      const found = room.answers.find((a) => a.playerId === me.id);
      if (found) found.value = msg.value;
      else room.answers.push({ playerId: me.id, value: msg.value });
      broadcastState(room);
      break;
    }
    case "guess": {
      startGuess(room, me, msg.cardId);
      break;
    }
    case "knock": {
      if (room.phase !== "playing" || !Array.isArray(msg.ids)) return;
      const valid = new Set(me.rack.map((c) => c.id));
      me.knocked = msg.ids.filter((id) => valid.has(id)).slice(0, 24);
      break;
    }
    case "next-round": {
      if (room.hostId !== me.id || room.phase !== "round-end") return;
      nextRoundOrFinal(room);
      break;
    }
    case "back-lobby": {
      if (room.hostId !== me.id) return;
      backToLobby(room, `${me.name} 将茶会退回了房间大厅`);
      break;
    }
    case "end-round-early": {
      if (room.hostId !== me.id || room.phase !== "playing") return;
      addLog(room, `房主 ${me.name} 提前结束了本小轮`, "score");
      endRound(room);
      break;
    }
    case "kick": {
      if (room.hostId !== me.id || room.phase !== "lobby") return;
      const target = room.players.find((x) => x.id === Number(msg.playerId) && x.id !== room.hostId);
      if (!target) return;
      const tws = target.ws;
      removeFromRoom(room, target, "被房主请出了房间");
      send(tws, { type: "kicked", message: "你已被房主移出房间" });
      break;
    }
    case "toy": {
      const kind = String(msg.kind || "");
      if (!["paper", "popcorn", "cat", "music"].includes(kind)) return;
      const now = Date.now();
      if (now - me.lastToyAt < 700) return;
      me.lastToyAt = now;
      if (kind !== "music") {
        let targetId = null;
        if (kind === "paper" && room.players.length > 1) {
          const others = room.players.filter((x) => x.id !== me.id);
          targetId = choice(others).id;
        }
        broadcastEvent(room, "toy", { kind, fromId: me.id, fromName: me.name, targetId });
        if (kind === "paper") {
          const t = room.players.find((x) => x.id === targetId);
          addLog(room, `${me.name} 朝 ${t ? t.name : "桌上"} 扔了一个纸团`, "");
          broadcastState(room);
        }
      } else {
        broadcastEvent(room, "toy", { kind, fromId: me.id, fromName: me.name });
      }
      break;
    }
    case "debug-peek": {
      // 仅测试模式（FAST=1）开放，用于自动化测试确定性猜中自己的牌
      if (FAST) send(ws, { type: "debug-secret", cardId: me.secretCardId });
      break;
    }
    default: break;
  }
}

function leaveCurrentSocket(ws, broadcastChange) {
  const room = getRoomOf(ws);
  const me = getPlayerOf(ws);
  ws.wsState.roomCode = null;
  ws.wsState.playerId = null;
  if (!room || !me) return;
  // 显式离开则释放座位；建房/换房也释放旧座位（浏览器刷新走断线保留）
  removeFromRoom(room, me, "离开了房间");
}

/* ---------------- 状态下发（按接收者裁剪秘密信息） ---------------- */
function personalizedState(room, viewer) {
  const revealAll = room.phase === "round-end" || room.phase === "final";
  const revealOwn = revealAll || viewer.status !== "playing" || room.phase !== "playing";

  const players = room.players.map((p) => {
    // 你能看见其他所有人额头上的牌；只有你自己那张在猜出/爆开/结算前不下发
    const canSeeCard = p.id !== viewer.id || revealOwn;
    return {
      id: p.id,
      name: p.name,
      species: p.species,
      score: p.score,
      roundPoints: p.roundPoints,
      totalHits: p.totalHits,
      totalPops: p.totalPops,
      status: p.status,
      connected: p.connected,
      isHost: p.id === room.hostId,
      card: canSeeCard && p.secretCardId != null ? publicCard(p.secretCardId) : null
    };
  });

  const myMe = room.players.find((p) => p.id === viewer.id);
  return {
    code: room.code,
    phase: room.phase,
    round: room.round,
    totalRounds: room.settings.totalRounds,
    settings: { ...room.settings, packIds: resolvePackIds(room.settings), packLabel: packLabel(room.settings) },
    hostId: room.hostId,
    meId: viewer.id,
    players,
    me: {
      id: viewer.id,
      status: viewer.status,
      score: viewer.score,
      roundPoints: viewer.roundPoints,
      rack: viewer.rack.map((c) => ({ id: c.id, name: c.name, hue: c.hue, emoji: c.emoji || "" })),
      card: revealOwn ? publicCard(viewer.secretCardId) : null,
      knocked: viewer.knocked
    },
    currentTurn: room.currentTurn,
    askPhase: room.askPhase,
    askEndsAt: room.askEndsAt,
    autoStartAt: room.autoStartAt,
    askSeq: room.askSeq,
    question: room.question ? { text: room.question.text, fromId: room.question.fromId, seq: room.question.seq } : null,
    answers: room.answers.filter((a) => room.players.some((p) => p.id === a.playerId && p.connected)),
    guessingPlayerId: room.guess ? room.guess.playerId : null,
    logs: room.logs.slice(-45),
    serverNow: Date.now()
  };
}

function broadcastState(room) {
  const now = Date.now();
  for (const p of room.players) {
    if (p.connected && p.ws) send(p.ws, { type: "state", state: personalizedState(room, p), serverNow: now });
  }
}

// 全局心跳：每 20 秒发 ping（opcode 0x9），浏览器自动回 pong（0xA），防止云托管代理空闲断连
const allSockets = new Set();
server.on("upgrade", (req, socket) => { allSockets.add(socket); socket.on("close", () => allSockets.delete(socket)); });
setInterval(() => {
  for (const s of allSockets) {
    if (s.destroyed || !s.writable || !s.wsState) { allSockets.delete(s); continue; }
    try { s.write(Buffer.from([0x89, 0x00])); } catch (_) { try { s.destroy(); } catch (__) {} }
  }
}, 20000).unref();

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[额间猜猜乐·2-8人版] 服务器已启动: http://localhost:${PORT}`);
});
