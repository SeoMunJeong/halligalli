import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { randomBytes } from 'crypto';
import helmet from 'helmet';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { initGame, flipCard, ringBell, continueGame, isBellConditionMet } from './gameEngine.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || (isProd ? undefined : 'http://localhost:5173');

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '10kb' }));

app.get('/health', (_, res) => res.json({ status: 'ok' }));

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: ALLOWED_ORIGIN ?? false,
    methods: ['GET', 'POST'],
  },
  maxHttpBufferSize: 1e4, // 10 KB max payload
});

// rooms: Map<code, Room>
const rooms = new Map();
const ROOM_TTL_MS = 2 * 60 * 60 * 1000; // 2 hours

// Per-socket rate limiting
const RATE_WINDOW_MS = 1000;
const RATE_MAX = 15;
const rateCounts = new Map(); // socketId -> { ts, count }

function rateCheck(socketId) {
  const now = Date.now();
  const entry = rateCounts.get(socketId);
  if (!entry || now - entry.ts > RATE_WINDOW_MS) {
    rateCounts.set(socketId, { ts: now, count: 1 });
    return true;
  }
  entry.count++;
  return entry.count <= RATE_MAX;
}

function sanitizeName(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>&"'`]/g, '').trim().slice(0, 20) || '플레이어';
}

function sanitizeChat(str) {
  if (typeof str !== 'string') return '';
  return str.replace(/[<>&"'`]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[c])).trim().slice(0, 120);
}

function generateCode() {
  return randomBytes(3).toString('hex').toUpperCase(); // 6-char, crypto-random
}

function touchRoom(room) {
  room.lastActivity = Date.now();
}

function broadcast(code) {
  const room = rooms.get(code);
  if (!room) return;
  io.to(code).emit('game-state', { gameState: room.gameState });
}

const AI_REACTION = {
  easy:   { min: 1500, max: 3000, hitRate: 0.70, falseRate: 0.12 },
  medium: { min: 700,  max: 1500, hitRate: 0.85, falseRate: 0.06 },
  hard:   { min: 250,  max: 700,  hitRate: 0.97, falseRate: 0.02 },
};

function scheduleAIFlip(room) {
  if (!room || room.gameState?.phase !== 'playing') return;
  const gs = room.gameState;
  const player = gs.players[gs.currentPlayerIndex];
  if (!player?.isAI || player.eliminated) return;

  const delay = 600 + Math.random() * 900;
  const flipCountSnapshot = gs.flipCount;

  setTimeout(() => {
    const r = rooms.get(room.code);
    if (!r || r.gameState?.phase !== 'playing') return;
    if (r.gameState.flipCount !== flipCountSnapshot) return;

    r.gameState = flipCard(r.gameState);
    touchRoom(r);
    broadcast(r.code);
    scheduleAIBell(r, r.gameState);
    scheduleAIFlip(r);
  }, delay);
}

function scheduleAIBell(room, gs) {
  if (!gs || gs.phase !== 'playing' || !gs.lastFlippedCard) return;
  const flipCountSnapshot = gs.flipCount;
  const isCorrect = isBellConditionMet(gs.players, gs.totalPlayers);

  gs.players.forEach(player => {
    if (!player.isAI || player.eliminated) return;
    const cfg = AI_REACTION[player.aiDifficulty] || AI_REACTION.medium;
    const willRing = isCorrect
      ? Math.random() < cfg.hitRate
      : Math.random() < cfg.falseRate;
    if (!willRing) return;

    const delay = cfg.min + Math.random() * (cfg.max - cfg.min);
    setTimeout(() => {
      const r = rooms.get(room.code);
      if (!r || r.gameState?.phase !== 'playing') return;
      if (r.gameState.flipCount !== flipCountSnapshot) return;

      const newState = ringBell(r.gameState, player.id);
      if (newState === r.gameState) return;
      r.gameState = newState;
      touchRoom(r);
      broadcast(r.code);

      if (newState.phase === 'bell_result') {
        setTimeout(() => {
          const r2 = rooms.get(room.code);
          if (!r2 || r2.gameState?.phase !== 'bell_result') return;
          r2.gameState = continueGame(r2.gameState);
          touchRoom(r2);
          broadcast(r2.code);
          scheduleAIFlip(r2);
        }, 1800);
      }
    }, delay);
  });
}

// Expire idle rooms every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (now - room.lastActivity > ROOM_TTL_MS) {
      rooms.delete(code);
      io.to(code).emit('room-closed', '방이 만료되었습니다');
    }
  }
}, 10 * 60 * 1000);

io.on('connection', socket => {
  if (isProd) {
    // Silence noisy connect logs in production
  } else {
    console.log('+ connect:', socket.id);
  }

  function guard() {
    if (!rateCheck(socket.id)) {
      socket.emit('error-msg', '요청이 너무 빠릅니다. 잠시 후 다시 시도해주세요.');
      return false;
    }
    return true;
  }

  socket.on('create-room', ({ playerName } = {}) => {
    if (!guard()) return;
    const name = sanitizeName(playerName) || '방장';
    const code = generateCode();
    const player = { socketId: socket.id, name, id: 0, isAI: false };
    const room = { code, host: socket.id, players: [player], gameState: null, status: 'lobby', lastActivity: Date.now() };
    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;
    socket.data.playerId = 0;
    socket.emit('room-created', { code, playerId: 0 });
    io.to(code).emit('room-updated', { players: room.players });
  });

  socket.on('join-room', ({ code, playerName } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.toUpperCase().slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room) return socket.emit('join-error', '방을 찾을 수 없습니다');
    if (room.status !== 'lobby') return socket.emit('join-error', '이미 게임이 시작된 방입니다');
    if (room.players.length >= 4) return socket.emit('join-error', '방이 가득 찼습니다 (최대 4명)');

    const name = sanitizeName(playerName) || `플레이어 ${room.players.length + 1}`;
    const playerId = room.players.length;
    const player = { socketId: socket.id, name, id: playerId, isAI: false };
    room.players.push(player);
    touchRoom(room);
    socket.join(key);
    socket.data.roomCode = key;
    socket.data.playerId = playerId;
    socket.emit('room-joined', { code: key, playerId, players: room.players });
    io.to(key).emit('room-updated', { players: room.players });
  });

  socket.on('add-ai', ({ code, difficulty } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room || room.host !== socket.id || room.status !== 'lobby') return;
    if (room.players.length >= 4) return;
    const safeD = ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium';
    const names = { easy: 'AI 쉬움 🤖', medium: 'AI 보통 🤖', hard: 'AI 강함 🤖' };
    room.players.push({
      socketId: null,
      name: names[safeD],
      id: room.players.length,
      isAI: true,
      aiDifficulty: safeD,
    });
    touchRoom(room);
    io.to(key).emit('room-updated', { players: room.players });
  });

  socket.on('remove-player', ({ code, playerId } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room || room.host !== socket.id || room.status !== 'lobby') return;
    const pid = Number(playerId);
    if (!Number.isInteger(pid) || pid === 0) return;
    const removed = room.players.find(p => p.id === pid);
    room.players = room.players.filter(p => p.id !== pid).map((p, i) => ({ ...p, id: i }));
    touchRoom(room);
    if (removed?.socketId) {
      io.sockets.sockets.get(removed.socketId)?.emit('kicked');
    }
    io.to(key).emit('room-updated', { players: room.players });
  });

  socket.on('start-game', ({ code } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room || room.host !== socket.id) return;
    if (room.status !== 'lobby') return; // prevent double-start
    if (room.players.length < 2) return socket.emit('join-error', '최소 2명이 필요합니다');

    room.gameState = initGame(room.players);
    room.status = 'playing';
    touchRoom(room);
    broadcast(key);
    scheduleAIFlip(room);
  });

  socket.on('flip-card', ({ code } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room || room.gameState?.phase !== 'playing') return;
    if (room.gameState.currentPlayerIndex !== socket.data.playerId) return;

    room.gameState = flipCard(room.gameState);
    touchRoom(room);
    broadcast(key);
    scheduleAIBell(room, room.gameState);
    scheduleAIFlip(room);
  });

  socket.on('ring-bell', ({ code } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room || room.gameState?.phase !== 'playing') return;
    const hasTable = room.gameState.players.some(p => !p.eliminated && p.tableCards.length > 0);
    if (!hasTable) return;

    const newState = ringBell(room.gameState, socket.data.playerId);
    if (newState === room.gameState) return;
    room.gameState = newState;
    touchRoom(room);
    broadcast(key);
  });

  socket.on('chat-message', ({ code, text } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room) return;
    const player = room.players.find(p => p.socketId === socket.id);
    if (!player) return;
    const clean = sanitizeChat(text);
    if (!clean) return;
    const msg = {
      playerId: player.id,
      playerName: player.name,
      text: clean,
      timestamp: Date.now(),
    };
    io.to(key).emit('chat-message', msg);
  });

  socket.on('continue-game', ({ code } = {}) => {
    if (!guard()) return;
    const key = typeof code === 'string' ? code.slice(0, 8) : '';
    const room = rooms.get(key);
    if (!room || room.gameState?.phase !== 'bell_result') return;
    room.gameState = continueGame(room.gameState);
    touchRoom(room);
    broadcast(key);
    scheduleAIFlip(room);
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    rateCounts.delete(socket.id);
    if (!code) return;
    const room = rooms.get(code);
    if (!room) return;

    if (!isProd) console.log('- disconnect:', socket.id, 'room:', code);

    if (room.status === 'lobby') {
      if (room.host === socket.id) {
        rooms.delete(code);
        io.to(code).emit('room-closed', '방장이 나갔습니다');
      } else {
        room.players = room.players.filter(p => p.socketId !== socket.id).map((p, i) => ({ ...p, id: i }));
        touchRoom(room);
        io.to(code).emit('room-updated', { players: room.players });
      }
    }
  });
});

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  if (!isProd) console.log(`🔔 할리갈리 서버 실행 중 → http://localhost:${PORT}`);
});
