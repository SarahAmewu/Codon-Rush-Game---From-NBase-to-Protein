import crypto from 'node:crypto';
import {
  chooseBotPlayCard,
  chooseLeastUsefulCard,
  shouldBotMulligan,
} from '../src/game/botLogic.ts';
import {
  BOT_NAMES,
  CODON_BY_ID,
  DNA_BASE_INFO,
  DNA_STRIPS,
  DNA_TO_MRNA,
  MRNA_CARD_STYLE,
  TABLE_REACTIONS,
  buildDeck,
  createEmptyStats,
  decodeCodon,
  drawCardsWithReshuffle,
  findLatestBaseInDiscard,
  findRepairShieldCard,
  getCodonBasesAt,
  getExpectedDnaBase,
  getExpectedMrnaBase,
  getStripsForDifficulty,
  getUnclaimedCodonIndex,
  getUncompletedCodonCount,
  shuffle,
} from '../src/game/constants.ts';
import type {
  ClientWsMessage,
  OnlineRoomSettings,
  OnlineRoomSnapshot,
  ServerWsMessage,
  SoundHint,
} from '../src/game/multiplayerTypes.ts';
import type {
  AminoAcidId,
  DifficultyMode,
  DnaStripDefinition,
  FeedbackBanner,
  GameCard,
  Player,
  PlayerStats,
  ReactionId,
  TurnLogEntry,
  TurnPhase,
  TurnTimerOption,
} from '../src/game/types.ts';

interface ServerPlayer {
  id: string;
  name: string;
  isBot: boolean;
  connected: boolean;
  reconnectToken: string;
  strip: DnaStripDefinition | null;
  hand: GameCard[];
  placedMrna: Player['placedMrna'];
  beads: AminoAcidId[];
  stats: PlayerStats;
}

interface Room {
  code: string;
  status: 'LOBBY' | 'PLAYING' | 'VICTORY';
  hostPlayerId: string;
  settings: OnlineRoomSettings;
  players: ServerPlayer[];
  drawPile: GameCard[];
  discardPile: GameCard[];
  currentPlayerIndex: number;
  turnNumber: number;
  turnPhase: TurnPhase;
  basePlayedThisTurn: number;
  turnDeadlineMs: number | null;
  winnerId: string | null;
  feedback: FeedbackBanner | null;
  turnLog: TurnLogEntry[];
  eventCounter: number;
  lastActivityAt: number;
  botTimer: ReturnType<typeof setTimeout> | null;
  turnTimer: ReturnType<typeof setTimeout> | null;
  lastReactionByPlayer: Map<string, number>;
}

export interface ClientConnection {
  id: string;
  roomCode: string | null;
  playerId: string | null;
  send: (msg: ServerWsMessage) => void;
}

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z2-9]{5}$/;
const MAX_ROOMS = 200;
const IDLE_ROOM_TTL_MS = 30 * 60 * 1000;
const REACTION_COOLDOWN_MS = 2000;

export function sanitizePlayerName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.replace(/[\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 18);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function normalizeRoomCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toUpperCase();
  return ROOM_CODE_REGEX.test(normalized) ? normalized : null;
}

function sanitizeDifficulty(raw: unknown): DifficultyMode {
  return raw === 'CHALLENGE' ? 'CHALLENGE' : 'STANDARD';
}

function sanitizeTurnTimer(raw: unknown): TurnTimerOption {
  if (raw === 30 || raw === 60) return raw;
  return 0;
}

function sanitizeSettings(raw?: Partial<OnlineRoomSettings>): OnlineRoomSettings {
  return {
    difficulty: sanitizeDifficulty(raw?.difficulty),
    includeMutations: Boolean(raw?.includeMutations ?? true),
    guidedHints: Boolean(raw?.guidedHints ?? true),
    turnTimerSeconds: sanitizeTurnTimer(raw?.turnTimerSeconds),
  };
}

export class RoomManager {
  private rooms = new Map<string, Room>();
  private connections = new Map<string, ClientConnection>();
  private cleanupTimer: ReturnType<typeof setInterval>;

  constructor() {
    this.cleanupTimer = setInterval(() => this.pruneIdleRooms(), 5 * 60 * 1000);
    this.cleanupTimer.unref?.();
  }

  public dispose() {
    clearInterval(this.cleanupTimer);
    for (const room of this.rooms.values()) {
      if (room.botTimer) clearTimeout(room.botTimer);
      if (room.turnTimer) clearTimeout(room.turnTimer);
    }
    this.rooms.clear();
    this.connections.clear();
  }

  public registerConnection(conn: ClientConnection) {
    this.connections.set(conn.id, conn);
  }

  public unregisterConnection(connId: string) {
    const conn = this.connections.get(connId);
    if (!conn) return;
    this.connections.delete(connId);

    if (conn.roomCode && conn.playerId) {
      const room = this.rooms.get(conn.roomCode);
      if (!room) return;
      const player = room.players.find((p) => p.id === conn.playerId);
      if (player) {
        const stillHasSocket = Array.from(this.connections.values()).some(
          (c) => c.roomCode === room.code && c.playerId === player.id,
        );
        if (!stillHasSocket) {
          player.connected = false;
          room.lastActivityAt = Date.now();
          this.pushLog(room, 'Table', `${player.name} disconnected.`);
          this.broadcastState(room);
        }
      }
    }
  }

  public getRoomSummary(rawCode: string): {
    exists: boolean;
    roomCode?: string;
    status?: Room['status'];
    playerCount?: number;
    maxPlayers?: number;
  } {
    const code = normalizeRoomCode(rawCode);
    if (!code) return { exists: false };
    const room = this.rooms.get(code);
    if (!room) return { exists: false };
    return {
      exists: true,
      roomCode: room.code,
      status: room.status,
      playerCount: room.players.length,
      maxPlayers: 4,
    };
  }

  public handleMessage(connId: string, msg: ClientWsMessage) {
    const conn = this.connections.get(connId);
    if (!conn) return;

    if (msg.type === 'PING') {
      conn.send({ type: 'PONG' });
      return;
    }

    if (msg.type === 'CREATE_ROOM') {
      this.createRoom(conn, msg.playerName, msg.settings);
      return;
    }

    if (msg.type === 'JOIN_ROOM') {
      this.joinRoom(conn, msg.roomCode, msg.playerName);
      return;
    }

    if (msg.type === 'RECONNECT_ROOM') {
      this.reconnectRoom(conn, msg.roomCode, msg.playerId, msg.reconnectToken);
      return;
    }

    if (msg.type === 'LEAVE_ROOM') {
      this.leaveRoom(conn);
      return;
    }

    if (!conn.roomCode || !conn.playerId) {
      conn.send({ type: 'ERROR', message: 'You are not currently in a room.' });
      return;
    }

    const room = this.rooms.get(conn.roomCode);
    if (!room) {
      conn.send({ type: 'ERROR', message: 'Room no longer exists.' });
      return;
    }

    room.lastActivityAt = Date.now();

    switch (msg.type) {
      case 'UPDATE_SETTINGS':
        this.updateSettings(room, conn, msg.settings);
        break;
      case 'ADD_BOT':
        this.addBot(room, conn);
        break;
      case 'REMOVE_BOT':
        this.removeBot(room, conn, msg.botId);
        break;
      case 'START_GAME':
      case 'REMATCH':
        this.startMatch(room, conn);
        break;
      case 'DRAW_CARD':
        this.handleDrawCard(room, conn.playerId);
        break;
      case 'MULLIGAN':
        this.handleMulligan(room, conn.playerId);
        break;
      case 'PLAY_BASE':
        this.handlePlayBase(room, conn, msg.cardId);
        break;
      case 'DECODE_CODON':
        this.handleDecodeCodon(room, conn, msg.aminoAcidId);
        break;
      case 'PLAY_FRAMESHIFT':
        this.handleFrameshift(room, conn, msg.cardId, msg.targetPlayerId);
        break;
      case 'PLAY_POINT_MUTATION':
        this.handlePointMutation(room, conn, msg.cardId, msg.targetPlayerId, msg.giveCardId);
        break;
      case 'PLAY_REPAIR_ENZYME':
        this.handlePlayRepairEnzyme(room, conn, msg.cardId);
        break;
      case 'SEND_REACTION':
        this.handleSendReaction(room, conn, msg.reactionId);
        break;
      case 'END_TURN':
        this.handleEndTurn(room, conn);
        break;
      case 'DISCARD_CARD':
        this.handleDiscard(room, conn, msg.cardId);
        break;
      case 'SHOUT_PROTEIN':
        this.handleShoutProtein(room, conn.playerId);
        break;
    }
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 50; attempt++) {
      let code = '';
      const bytes = crypto.randomBytes(5);
      for (let i = 0; i < 5; i++) {
        code += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('Could not allocate room code');
  }

  private createRoom(
    conn: ClientConnection,
    rawName: string,
    rawSettings: OnlineRoomSettings,
  ) {
    this.pruneIdleRooms();
    if (this.rooms.size >= MAX_ROOMS) {
      conn.send({ type: 'ERROR', message: 'Server room capacity reached. Try again shortly.' });
      return;
    }

    if (conn.roomCode) {
      this.leaveRoom(conn);
    }

    const code = this.generateRoomCode();
    const playerId = `p-${crypto.randomUUID().slice(0, 8)}`;
    const reconnectToken = crypto.randomBytes(18).toString('hex');
    const name = sanitizePlayerName(rawName, 'Host Ribosome');
    const settings = sanitizeSettings(rawSettings);

    const hostPlayer: ServerPlayer = {
      id: playerId,
      name,
      isBot: false,
      connected: true,
      reconnectToken,
      strip: null,
      hand: [],
      placedMrna: [],
      beads: [],
      stats: createEmptyStats(),
    };

    const room: Room = {
      code,
      status: 'LOBBY',
      hostPlayerId: playerId,
      settings,
      players: [hostPlayer],
      drawPile: [],
      discardPile: [],
      currentPlayerIndex: 0,
      turnNumber: 1,
      turnPhase: 'START_TURN',
      basePlayedThisTurn: 0,
      turnDeadlineMs: null,
      winnerId: null,
      feedback: null,
      turnLog: [],
      eventCounter: 1,
      lastActivityAt: Date.now(),
      botTimer: null,
      turnTimer: null,
      lastReactionByPlayer: new Map(),
    };

    this.pushLog(room, 'Table', `${name} created room ${code}.`);
    this.rooms.set(code, room);
    conn.roomCode = code;
    conn.playerId = playerId;

    conn.send({
      type: 'ROOM_JOINED',
      roomCode: code,
      playerId,
      reconnectToken,
      state: this.buildSnapshotForPlayer(room, playerId),
    });
  }

  private joinRoom(conn: ClientConnection, rawCode: string, rawName: string) {
    const code = normalizeRoomCode(rawCode);
    if (!code) {
      conn.send({ type: 'ERROR', message: 'Enter a valid 5-character room code.' });
      return;
    }

    const room = this.rooms.get(code);
    if (!room) {
      conn.send({ type: 'ERROR', message: `Room ${code} was not found.` });
      return;
    }

    if (room.status !== 'LOBBY') {
      conn.send({ type: 'ERROR', message: `Room ${code} has already started playing.` });
      return;
    }

    if (room.players.length >= 4) {
      conn.send({ type: 'ERROR', message: `Room ${code} is already full (4/4 players).` });
      return;
    }

    if (conn.roomCode) {
      this.leaveRoom(conn);
    }

    const playerId = `p-${crypto.randomUUID().slice(0, 8)}`;
    const reconnectToken = crypto.randomBytes(18).toString('hex');
    const name = sanitizePlayerName(rawName, `Player ${room.players.length + 1}`);

    const newPlayer: ServerPlayer = {
      id: playerId,
      name,
      isBot: false,
      connected: true,
      reconnectToken,
      strip: null,
      hand: [],
      placedMrna: [],
      beads: [],
      stats: createEmptyStats(),
    };

    room.players.push(newPlayer);
    room.lastActivityAt = Date.now();
    this.pushLog(room, 'Table', `${name} joined the table.`);

    conn.roomCode = code;
    conn.playerId = playerId;

    conn.send({
      type: 'ROOM_JOINED',
      roomCode: code,
      playerId,
      reconnectToken,
      state: this.buildSnapshotForPlayer(room, playerId),
    });

    this.broadcastState(room, 'draw');
  }

  private reconnectRoom(
    conn: ClientConnection,
    rawCode: string,
    playerId: string,
    reconnectToken: string,
  ) {
    const code = normalizeRoomCode(rawCode);
    if (!code || typeof playerId !== 'string' || typeof reconnectToken !== 'string') {
      conn.send({ type: 'ERROR', message: 'Invalid reconnection credentials.' });
      return;
    }

    const room = this.rooms.get(code);
    if (!room) {
      conn.send({ type: 'ERROR', message: 'Room expired or closed.' });
      return;
    }

    const player = room.players.find((p) => p.id === playerId && !p.isBot);
    if (!player) {
      conn.send({ type: 'ERROR', message: 'Player seat not found in room.' });
      return;
    }

    const expectedBuf = Buffer.from(player.reconnectToken, 'utf8');
    const providedBuf = Buffer.from(reconnectToken, 'utf8');
    if (
      expectedBuf.length !== providedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, providedBuf)
    ) {
      conn.send({ type: 'ERROR', message: 'Session token could not be verified.' });
      return;
    }

    player.connected = true;
    room.lastActivityAt = Date.now();
    conn.roomCode = code;
    conn.playerId = playerId;

    this.pushLog(room, 'Table', `${player.name} reconnected.`);

    conn.send({
      type: 'ROOM_JOINED',
      roomCode: code,
      playerId,
      reconnectToken: player.reconnectToken,
      state: this.buildSnapshotForPlayer(room, playerId),
    });
    this.broadcastState(room);
  }

  private leaveRoom(conn: ClientConnection) {
    if (!conn.roomCode || !conn.playerId) return;
    const room = this.rooms.get(conn.roomCode);
    const departingId = conn.playerId;

    conn.roomCode = null;
    conn.playerId = null;

    if (!room) return;

    const departing = room.players.find((p) => p.id === departingId);
    if (!departing) return;

    if (room.status === 'LOBBY') {
      room.players = room.players.filter((p) => p.id !== departingId);
      const remainingHumans = room.players.filter((p) => !p.isBot);
      if (remainingHumans.length === 0) {
        this.deleteRoom(room.code);
        return;
      }
      if (room.hostPlayerId === departingId) {
        room.hostPlayerId = remainingHumans[0].id;
      }
      this.pushLog(room, 'Table', `${departing.name} left the lobby.`);
      this.broadcastState(room);
    } else {
      departing.connected = false;
      this.pushLog(room, 'Table', `${departing.name} left the table.`);
      const anyConnectedHuman = room.players.some((p) => !p.isBot && p.connected);
      if (!anyConnectedHuman) {
        this.deleteRoom(room.code);
        return;
      }
      if (room.hostPlayerId === departingId) {
        const nextHost = room.players.find((p) => !p.isBot && p.connected);
        if (nextHost) room.hostPlayerId = nextHost.id;
      }
      this.broadcastState(room);
    }
  }

  private updateSettings(room: Room, conn: ClientConnection, next: OnlineRoomSettings) {
    if (room.hostPlayerId !== conn.playerId) {
      conn.send({ type: 'ERROR', message: 'Only the room host can change game settings.' });
      return;
    }
    if (room.status !== 'LOBBY') return;

    room.settings = sanitizeSettings(next);
    this.broadcastState(room);
  }

  private addBot(room: Room, conn: ClientConnection) {
    if (room.hostPlayerId !== conn.playerId || room.status !== 'LOBBY') return;
    if (room.players.length >= 4) return;

    const existingBots = room.players.filter((p) => p.isBot).length;
    const botName = BOT_NAMES[existingBots] ?? `Ribosome Bot ${existingBots + 1}`;
    room.players.push({
      id: `bot-${crypto.randomUUID().slice(0, 8)}`,
      name: botName,
      isBot: true,
      connected: true,
      reconnectToken: '',
      strip: null,
      hand: [],
      placedMrna: [],
      beads: [],
      stats: createEmptyStats(),
    });
    this.pushLog(room, 'Table', `Host added ${botName} to the table.`);
    this.broadcastState(room);
  }

  private removeBot(room: Room, conn: ClientConnection, botId: string) {
    if (room.hostPlayerId !== conn.playerId || room.status !== 'LOBBY') return;
    const bot = room.players.find((p) => p.id === botId && p.isBot);
    if (!bot) return;
    room.players = room.players.filter((p) => p.id !== botId);
    this.pushLog(room, 'Table', `Host removed ${bot.name}.`);
    this.broadcastState(room);
  }

  private startMatch(room: Room, conn: ClientConnection) {
    if (room.hostPlayerId !== conn.playerId) {
      conn.send({ type: 'ERROR', message: 'Only the room host can start or restart the match.' });
      return;
    }
    if (room.players.length < 2) {
      conn.send({
        type: 'ERROR',
        message: 'At least 2 players are required. Share the room code or add a Lab Bot!',
      });
      return;
    }

    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    this.clearTurnTimer(room);

    const stripsPool = getStripsForDifficulty(room.settings.difficulty);
    const shuffledStrips = shuffle(stripsPool).slice(0, room.players.length);
    const deck = buildDeck(room.settings.includeMutations, room.settings.difficulty);

    room.players.forEach((p, idx) => {
      p.strip = shuffledStrips[idx];
      p.hand = deck.splice(-3, 3);
      p.placedMrna = [];
      p.beads = [];
      p.stats = createEmptyStats();
    });

    room.status = 'PLAYING';
    room.drawPile = deck;
    room.discardPile = [];
    room.currentPlayerIndex = 0;
    room.turnNumber = 1;
    room.turnPhase = 'START_TURN';
    room.basePlayedThisTurn = 0;
    room.winnerId = null;
    room.turnLog = [];

    const first = room.players[0];
    const modeLabel =
      room.settings.difficulty === 'CHALLENGE' ? 'Challenge (15-base)' : 'Standard (12-base)';
    this.pushLog(
      room,
      'Table',
      `${modeLabel} match started! Dealt 3 mRNA cards each (${deck.length} in Draw Deck).`,
    );
    this.setFeedback(
      room,
      'info',
      `${first.name}'s Turn — Step 1: Draw 1 Card`,
      'Draw 1 card from the center deck or choose Mulligan if all 3 cards are stuck.',
    );

    this.armTurnTimer(room);
    this.broadcastState(room, 'draw');
    this.scheduleBotIfNeeded(room);
  }

  private requireActivePlayer(room: Room, playerId: string): ServerPlayer | null {
    if (room.status !== 'PLAYING') return null;
    const active = room.players[room.currentPlayerIndex];
    if (!active || active.id !== playerId) return null;
    return active;
  }

  private handleDrawCard(room: Room, playerId: string) {
    const active = this.requireActivePlayer(room, playerId);
    if (!active || room.turnPhase !== 'START_TURN') return;

    const { drawn, nextDrawPile, nextDiscardPile, didReshuffle } = drawCardsWithReshuffle(
      room.drawPile,
      room.discardPile,
      1,
    );

    active.hand.push(...drawn);
    room.drawPile = nextDrawPile;
    room.discardPile = nextDiscardPile;
    room.turnPhase = 'PLAY_PHASE';
    room.basePlayedThisTurn = 0;

    const reshuffleNote = didReshuffle ? ' (Discard pile reshuffled into Draw Deck!)' : '';
    this.pushLog(room, active.name, `Drew 1 card.${reshuffleNote}`);
    this.setFeedback(
      room,
      'info',
      `${active.name} drew 1 card${reshuffleNote}`,
      'Step 2: Play 1–3 matching mRNA cards in left-to-right order, play an Action card, or end turn.',
    );

    this.broadcastState(room, 'draw');
    this.scheduleBotIfNeeded(room);
  }

  private handleMulligan(room: Room, playerId: string) {
    const active = this.requireActivePlayer(room, playerId);
    if (!active || room.turnPhase !== 'START_TURN' || active.hand.length === 0) return;

    const oldCount = active.hand.length;
    const returned = [...room.discardPile, ...active.hand];
    const { drawn, nextDrawPile, nextDiscardPile, didReshuffle } = drawCardsWithReshuffle(
      room.drawPile,
      returned,
      3,
    );

    active.hand = drawn;
    room.drawPile = nextDrawPile;
    room.discardPile = nextDiscardPile;

    const reshuffleNote = didReshuffle ? ' Reshuffled Discard Pile.' : '';
    this.pushLog(
      room,
      active.name,
      `Used Mulligan: discarded ${oldCount} cards and drew 3 fresh cards.${reshuffleNote}`,
    );
    this.setFeedback(
      room,
      'info',
      `${active.name} took a Mulligan`,
      `Discarded stuck hand and drew 3 fresh mRNA cards.${reshuffleNote}`,
    );

    this.advanceTurn(room, 'mulligan');
  }

  private handlePlayBase(room: Room, conn: ClientConnection | null, cardId: string) {
    const active = room.players[room.currentPlayerIndex];
    if (!active || room.status !== 'PLAYING' || room.turnPhase !== 'PLAY_PHASE') return;
    if (conn && active.id !== conn.playerId) return;
    if (!active.strip) return;

    if (room.basePlayedThisTurn >= 3) {
      conn?.send({
        type: 'ACTION_REJECTED',
        reason: 'Turn Play Limit Reached (Max 3 mRNA Cards)',
        detail: 'You already played 3 mRNA cards this turn. Click End Turn to continue.',
        shakeCardId: cardId,
      });
      return;
    }

    const card = active.hand.find((c) => c.id === cardId);
    if (!card || card.kind !== 'BASE') return;

    const playerView = this.toEnginePlayer(active);
    const expectedMrna = getExpectedMrnaBase(playerView);
    const expectedDna = getExpectedDnaBase(playerView);
    if (!expectedMrna || !expectedDna) return;

    if (card.base !== expectedMrna) {
      active.stats.baseMistakes += 1;
      const dnaInfo = DNA_BASE_INFO[expectedDna];
      conn?.send({
        type: 'ACTION_REJECTED',
        reason: 'Base Mismatch — Check the Golden Base-Pairing Rule',
        detail: `Next DNA letter is ${expectedDna} (${dnaInfo.fullName}), which pairs with mRNA ${expectedMrna} (${dnaInfo.pairsName}), not ${card.base}.`,
        shakeCardId: cardId,
      });
      return;
    }

    active.hand = active.hand.filter((c) => c.id !== card.id);
    active.placedMrna.push(card);
    active.stats.baseCorrect += 1;
    room.basePlayedThisTurn += 1;

    const totalBases = active.strip.dnaBases.length;
    this.pushLog(
      room,
      active.name,
      `Transcribed DNA ${expectedDna} → mRNA ${card.base} (slot ${active.placedMrna.length}/${totalBases}).`,
    );

    const updatedView = this.toEnginePlayer(active);
    const unclaimedIdx = getUnclaimedCodonIndex(updatedView);
    if (unclaimedIdx !== null) {
      const codonBases = getCodonBasesAt(updatedView, unclaimedIdx);
      room.turnPhase = 'DECODE_CODON';
      this.setFeedback(
        room,
        'success',
        `${active.name} completed Codon ${unclaimedIdx + 1}: ${codonBases?.join(' - ')}!`,
        active.isBot
          ? `${active.name} is decoding ${codonBases?.join('-')} on the Mini Decoder Menu.`
          : `Click the matching Amino Acid for ${codonBases?.join(' - ')} in the Mini Decoder Menu to attach the bead.`,
      );
    } else {
      const nextDna = getExpectedDnaBase(updatedView);
      const nextMrna = nextDna ? DNA_TO_MRNA[nextDna] : null;
      this.setFeedback(
        room,
        'success',
        `${active.name} transcribed DNA ${expectedDna} → mRNA ${card.base}`,
        nextDna && nextMrna && room.settings.guidedHints
          ? `Next DNA base for ${active.name} is ${nextDna} (needs mRNA ${nextMrna}).`
          : `${active.name} can keep playing matching cards or end turn.`,
      );
    }

    this.broadcastState(room, 'place');
    this.scheduleBotIfNeeded(room);
  }

  private handleDecodeCodon(
    room: Room,
    conn: ClientConnection | null,
    aminoAcidId: AminoAcidId,
  ) {
    const active = room.players[room.currentPlayerIndex];
    if (!active || room.status !== 'PLAYING' || room.turnPhase !== 'DECODE_CODON') return;
    if (conn && active.id !== conn.playerId) return;
    if (!active.strip) return;

    const entry = CODON_BY_ID[aminoAcidId];
    if (!entry) return;

    const playerView = this.toEnginePlayer(active);
    const unclaimedIdx = getUnclaimedCodonIndex(playerView);
    if (unclaimedIdx === null) return;
    const codonBases = getCodonBasesAt(playerView, unclaimedIdx);
    if (!codonBases) return;

    if (entry.codon !== codonBases.join('')) {
      active.stats.decodeMistakes += 1;
      conn?.send({
        type: 'ACTION_REJECTED',
        reason: `Not quite — ${entry.bases.join('-')} codes for ${entry.name}`,
        detail: `Your completed codon is ${codonBases.join(' - ')}. Find ${codonBases.join('-')} in the Mini Decoder Menu!`,
        wrongCodonId: entry.id,
      });
      return;
    }

    active.beads.push(entry.id);
    active.stats.decodeCorrect += 1;
    const totalCodons = active.strip.codons.length;
    this.pushLog(
      room,
      active.name,
      `Translated ${entry.bases.join('-')} → ${entry.name} (${entry.id}) bead attached (${active.beads.length}/${totalCodons}).`,
    );

    if (active.beads.length >= totalCodons) {
      room.turnPhase = 'READY_TO_SHOUT';
      this.setFeedback(
        room,
        'success',
        `${active.name} linked all ${totalCodons} Amino Acid beads!`,
        active.isBot
          ? `${active.name} is ready to shout "PROTEIN!"`
          : `Polypeptide chain complete! Click "SHOUT PROTEIN!" to win the match!`,
      );
    } else {
      room.turnPhase = 'PLAY_PHASE';
      this.setFeedback(
        room,
        'success',
        `${active.name} snapped ${entry.name} (${entry.id}) bead`,
        `Codon ${entry.bases.join('-')} translated. ${active.name} may continue playing or End Turn.`,
      );
    }

    this.broadcastState(room, 'bead');
    this.scheduleBotIfNeeded(room);
  }

  private handleFrameshift(
    room: Room,
    conn: ClientConnection | null,
    cardId: string,
    targetPlayerId: string,
  ) {
    const active = room.players[room.currentPlayerIndex];
    if (!active || room.status !== 'PLAYING' || room.turnPhase !== 'PLAY_PHASE') return;
    if (conn && active.id !== conn.playerId) return;

    const card = active.hand.find((c) => c.id === cardId);
    if (!card || card.kind !== 'MUTATION' || card.mutation !== 'FRAMESHIFT') return;

    const target = room.players.find((p) => p.id === targetPlayerId && p.id !== active.id);
    if (!target || !target.strip) return;

    const partialCount = getUncompletedCodonCount(this.toEnginePlayer(target));
    if (partialCount <= 0) {
      conn?.send({
        type: 'ACTION_REJECTED',
        reason: 'Invalid Frameshift Target',
        detail: `${target.name} has no uncompleted codon to disrupt.`,
      });
      return;
    }

    // Proofread Enzyme auto-shield check
    const shieldCard = findRepairShieldCard(target.hand);
    if (shieldCard) {
      active.hand = active.hand.filter((c) => c.id !== card.id);
      target.hand = target.hand.filter((c) => c.id !== shieldCard.id);
      room.discardPile.push(card, shieldCard);

      this.pushLog(
        room,
        target.name,
        `Proofread Enzyme automatically blocked ${active.name}'s Frameshift Mutation!`,
      );
      this.setFeedback(
        room,
        'success',
        `Proofread Enzyme Blocked Frameshift!`,
        `${target.name}'s Proofread Enzyme neutralized ${active.name}'s Frameshift before the reading frame shifted.`,
      );
      this.broadcastState(room, 'repair');
      this.scheduleBotIfNeeded(room);
      return;
    }

    const removed = target.placedMrna.slice(-partialCount);
    target.placedMrna = target.placedMrna.slice(0, -partialCount);
    active.hand = active.hand.filter((c) => c.id !== card.id);
    room.discardPile.push(card, ...removed);

    this.pushLog(
      room,
      active.name,
      `Played Frameshift on ${target.name}, knocking ${partialCount} uncompleted mRNA card${partialCount === 1 ? '' : 's'} to Discard!`,
    );
    this.setFeedback(
      room,
      'mutation',
      `Frameshift Mutation on ${target.name}!`,
      `${active.name} removed ${partialCount} uncompleted mRNA base${partialCount === 1 ? '' : 's'} (${removed.map((c) => c.base).join(', ')}).`,
    );

    this.broadcastState(room, 'mutation');
    this.scheduleBotIfNeeded(room);
  }

  private handlePointMutation(
    room: Room,
    conn: ClientConnection | null,
    cardId: string,
    targetPlayerId: string,
    giveCardId: string | null,
  ) {
    const active = room.players[room.currentPlayerIndex];
    if (!active || room.status !== 'PLAYING' || room.turnPhase !== 'PLAY_PHASE') return;
    if (conn && active.id !== conn.playerId) return;

    const card = active.hand.find((c) => c.id === cardId);
    if (!card || card.kind !== 'MUTATION' || card.mutation !== 'POINT_MUTATION') return;

    const target = room.players.find((p) => p.id === targetPlayerId && p.id !== active.id);
    if (!target || target.hand.length === 0) {
      conn?.send({
        type: 'ACTION_REJECTED',
        reason: 'Invalid Point Mutation Target',
        detail: 'Target player has no cards in hand to swap.',
      });
      return;
    }

    // Proofread Enzyme auto-shield check
    const shieldCard = findRepairShieldCard(target.hand);
    if (shieldCard) {
      active.hand = active.hand.filter((c) => c.id !== card.id);
      target.hand = target.hand.filter((c) => c.id !== shieldCard.id);
      room.discardPile.push(card, shieldCard);

      this.pushLog(
        room,
        target.name,
        `Proofread Enzyme automatically blocked ${active.name}'s Point Mutation swap!`,
      );
      this.setFeedback(
        room,
        'success',
        `Proofread Enzyme Blocked Point Mutation!`,
        `${target.name}'s Proofread Enzyme caught and canceled ${active.name}'s nucleotide swap.`,
      );
      this.broadcastState(room, 'repair');
      this.scheduleBotIfNeeded(room);
      return;
    }

    const randomIdx = Math.floor(Math.random() * target.hand.length);
    const takenCard = target.hand[randomIdx];
    const remainingActiveHand = active.hand.filter((c) => c.id !== card.id);
    const givenCard = giveCardId
      ? remainingActiveHand.find((c) => c.id === giveCardId) ?? null
      : null;

    active.hand = remainingActiveHand.filter((c) => c.id !== givenCard?.id);
    active.hand.push(takenCard);

    target.hand = target.hand.filter((c) => c.id !== takenCard.id);
    if (givenCard) {
      target.hand.push(givenCard);
    }

    room.discardPile.push(card);

    this.pushLog(
      room,
      active.name,
      `Played Point Mutation on ${target.name} and swapped 1 card.`,
    );
    this.setFeedback(
      room,
      'mutation',
      `Point Mutation Swap!`,
      `${active.name} swapped 1 card with ${target.name}.`,
    );

    this.broadcastState(room, 'mutation');
    this.scheduleBotIfNeeded(room);
  }

  private handlePlayRepairEnzyme(room: Room, conn: ClientConnection | null, cardId: string) {
    const active = room.players[room.currentPlayerIndex];
    if (!active || room.status !== 'PLAYING' || room.turnPhase !== 'PLAY_PHASE') return;
    if (conn && active.id !== conn.playerId) return;

    const card = active.hand.find((c) => c.id === cardId);
    if (!card || card.kind !== 'MUTATION' || card.mutation !== 'REPAIR_ENZYME') return;

    const recovered = findLatestBaseInDiscard(room.discardPile);
    if (!recovered || recovered.kind !== 'BASE') {
      conn?.send({
        type: 'ACTION_REJECTED',
        reason: 'No mRNA Base in Discard Pile',
        detail:
          'No mRNA base cards have been discarded yet. Keep Proofread Enzyme in hand to auto-block an incoming Mutation!',
        shakeCardId: cardId,
      });
      return;
    }

    active.hand = active.hand.filter((c) => c.id !== card.id);
    room.discardPile = room.discardPile.filter((c) => c.id !== recovered.id);
    room.discardPile.push(card);
    active.hand.push(recovered);

    const baseName = MRNA_CARD_STYLE[recovered.base].name;
    this.pushLog(
      room,
      active.name,
      `Played Proofread Enzyme to recover mRNA ${recovered.base} (${baseName}) from Discard.`,
    );
    this.setFeedback(
      room,
      'success',
      `Proofread Enzyme Recovered mRNA ${recovered.base}!`,
      `${active.name} salvaged ${recovered.base} (${baseName}) from the Discard Pile back into hand.`,
    );

    this.broadcastState(room, 'repair');
    this.scheduleBotIfNeeded(room);
  }

  private handleSendReaction(room: Room, conn: ClientConnection, reactionId: ReactionId) {
    if (!conn.playerId) return;
    const sender = room.players.find((p) => p.id === conn.playerId);
    if (!sender) return;

    const found = TABLE_REACTIONS.find((r) => r.id === reactionId);
    if (!found) return;

    const now = Date.now();
    const lastSent = room.lastReactionByPlayer.get(sender.id) ?? 0;
    if (now - lastSent < REACTION_COOLDOWN_MS) return;
    room.lastReactionByPlayer.set(sender.id, now);

    room.eventCounter += 1;
    const payload: ServerWsMessage = {
      type: 'REACTION',
      reaction: {
        id: room.eventCounter,
        playerId: sender.id,
        playerName: sender.name,
        reactionId: found.id,
        text: found.label,
      },
    };

    for (const peer of this.connections.values()) {
      if (peer.roomCode === room.code && peer.playerId) {
        peer.send(payload);
      }
    }
  }

  private handleEndTurn(room: Room, conn: ClientConnection) {
    const active = this.requireActivePlayer(room, conn.playerId ?? '');
    if (!active || room.turnPhase !== 'PLAY_PHASE') return;

    if (active.hand.length > 3) {
      room.turnPhase = 'DISCARD_PHASE';
      this.setFeedback(
        room,
        'warning',
        `${active.name} — Step 3: Discard 1 Card (Max 3)`,
        'You hold 4 cards. Click 1 unwanted card to place it face-up on the Discard Pile.',
      );
      this.broadcastState(room);
      return;
    }

    this.pushLog(room, active.name, `Ended turn with ${active.hand.length} cards.`);
    this.advanceTurn(room);
  }

  private handleDiscard(room: Room, conn: ClientConnection | null, cardId: string) {
    const active = room.players[room.currentPlayerIndex];
    if (!active || room.status !== 'PLAYING') return;
    if (
      room.turnPhase !== 'DISCARD_PHASE' &&
      !(room.turnPhase === 'PLAY_PHASE' && active.hand.length > 3)
    ) {
      return;
    }
    if (conn && active.id !== conn.playerId) return;

    const card = active.hand.find((c) => c.id === cardId);
    if (!card) return;

    active.hand = active.hand.filter((c) => c.id !== card.id);
    room.discardPile.push(card);

    const label =
      card.kind === 'BASE'
        ? `mRNA ${card.base} (${MRNA_CARD_STYLE[card.base].name})`
        : card.mutation === 'POINT_MUTATION'
          ? 'Point Mutation'
          : card.mutation === 'FRAMESHIFT'
            ? 'Frameshift'
            : 'Proofread Enzyme';

    this.pushLog(room, active.name, `Discarded ${label} (hand limit 3).`);
    this.advanceTurn(room, 'discard');
  }

  private handleShoutProtein(room: Room, playerId: string) {
    const active = this.requireActivePlayer(room, playerId);
    if (!active || room.turnPhase !== 'READY_TO_SHOUT') return;

    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }
    this.clearTurnTimer(room);

    room.winnerId = active.id;
    room.status = 'VICTORY';
    const totalBases = active.strip?.dnaBases.length ?? 12;
    const totalCodons = active.strip?.codons.length ?? 4;
    this.pushLog(room, active.name, 'Shouted "PROTEIN!" and won the race!');
    this.setFeedback(
      room,
      'success',
      `"PROTEIN!" — ${active.name} Wins!`,
      `All ${totalBases} DNA bases transcribed and all ${totalCodons} Amino Acid beads linked.`,
    );
    this.broadcastState(room, 'victory');
  }

  private advanceTurn(room: Room, soundHint?: SoundHint) {
    const nextIdx = (room.currentPlayerIndex + 1) % room.players.length;
    if (nextIdx === 0) {
      room.turnNumber += 1;
    }
    room.currentPlayerIndex = nextIdx;
    room.turnPhase = 'START_TURN';
    room.basePlayedThisTurn = 0;

    const nextPlayer = room.players[nextIdx];
    this.setFeedback(
      room,
      'info',
      `${nextPlayer.name}'s Turn — Step 1: Draw 1 Card`,
      nextPlayer.isBot
        ? `${nextPlayer.name} is preparing to synthesize...`
        : 'Draw 1 card from the center deck or spend the turn on a Mulligan.',
    );

    this.armTurnTimer(room);
    this.broadcastState(room, soundHint);
    this.scheduleBotIfNeeded(room);
  }

  private clearTurnTimer(room: Room) {
    if (room.turnTimer) {
      clearTimeout(room.turnTimer);
      room.turnTimer = null;
    }
    room.turnDeadlineMs = null;
  }

  private armTurnTimer(room: Room) {
    this.clearTurnTimer(room);
    if (room.status !== 'PLAYING' || room.settings.turnTimerSeconds <= 0) return;

    const active = room.players[room.currentPlayerIndex];
    if (!active || active.isBot) return;

    const durationMs = room.settings.turnTimerSeconds * 1000;
    room.turnDeadlineMs = Date.now() + durationMs;

    room.turnTimer = setTimeout(() => {
      room.turnTimer = null;
      room.turnDeadlineMs = null;
      this.handleTurnTimeout(room, active.id);
    }, durationMs);
  }

  private handleTurnTimeout(room: Room, expectedPlayerId: string) {
    if (room.status !== 'PLAYING') return;
    const active = room.players[room.currentPlayerIndex];
    if (!active || active.id !== expectedPlayerId || !active.strip) return;

    if (room.turnPhase === 'READY_TO_SHOUT') {
      this.handleShoutProtein(room, active.id);
      return;
    }

    if (room.turnPhase === 'DECODE_CODON') {
      const view = this.toEnginePlayer(active);
      const unclaimedIdx = getUnclaimedCodonIndex(view);
      if (unclaimedIdx !== null) {
        const bases = getCodonBasesAt(view, unclaimedIdx);
        const entry = bases ? decodeCodon(bases) : null;
        if (entry) {
          active.beads.push(entry.id);
          active.stats.decodeCorrect += 1;
          if (active.beads.length >= active.strip.codons.length) {
            room.turnPhase = 'READY_TO_SHOUT';
            this.handleShoutProtein(room, active.id);
            return;
          }
        }
      }
    }

    if (room.turnPhase === 'START_TURN') {
      const { drawn, nextDrawPile, nextDiscardPile } = drawCardsWithReshuffle(
        room.drawPile,
        room.discardPile,
        1,
      );
      active.hand.push(...drawn);
      room.drawPile = nextDrawPile;
      room.discardPile = nextDiscardPile;
    }

    let discarded = false;
    if (active.hand.length > 3) {
      const worst = chooseLeastUsefulCard(this.toEnginePlayer(active), active.hand);
      if (worst) {
        active.hand = active.hand.filter((c) => c.id !== worst.id);
        room.discardPile.push(worst);
        discarded = true;
      }
    }

    this.pushLog(
      room,
      active.name,
      `Turn timer expired — auto-completed turn${discarded ? ' and discarded 1 card' : ''}.`,
    );
    this.advanceTurn(room, discarded ? 'discard' : undefined);
  }

  private scheduleBotIfNeeded(room: Room) {
    if (room.botTimer) {
      clearTimeout(room.botTimer);
      room.botTimer = null;
    }

    if (room.status !== 'PLAYING') return;
    const active = room.players[room.currentPlayerIndex];
    if (!active || !active.isBot) return;

    room.botTimer = setTimeout(() => {
      room.botTimer = null;
      this.executeBotStep(room);
    }, 780);
  }

  private executeBotStep(room: Room) {
    if (room.status !== 'PLAYING') return;
    const bot = room.players[room.currentPlayerIndex];
    if (!bot || !bot.isBot || !bot.strip) return;

    const botView = this.toEnginePlayer(bot);
    const allViews = room.players
      .filter((p) => p.strip !== null)
      .map((p) => this.toEnginePlayer(p));

    if (room.turnPhase === 'START_TURN') {
      if (shouldBotMulligan(botView)) {
        this.handleMulligan(room, bot.id);
      } else {
        this.handleDrawCard(room, bot.id);
      }
      return;
    }

    if (room.turnPhase === 'DECODE_CODON') {
      const unclaimedIdx = getUnclaimedCodonIndex(botView);
      if (unclaimedIdx !== null) {
        const bases = getCodonBasesAt(botView, unclaimedIdx);
        const entry = bases ? decodeCodon(bases) : null;
        if (entry) {
          this.handleDecodeCodon(room, null, entry.id);
          return;
        }
      }
      room.turnPhase = 'PLAY_PHASE';
      this.broadcastState(room);
      this.scheduleBotIfNeeded(room);
      return;
    }

    if (room.turnPhase === 'READY_TO_SHOUT') {
      this.handleShoutProtein(room, bot.id);
      return;
    }

    if (room.turnPhase === 'PLAY_PHASE') {
      const decision = chooseBotPlayCard(
        botView,
        allViews,
        room.basePlayedThisTurn,
        room.discardPile,
      );
      if (decision) {
        if (decision.type === 'BASE') {
          this.handlePlayBase(room, null, decision.card.id);
          return;
        }
        if (decision.type === 'REPAIR_ENZYME') {
          this.handlePlayRepairEnzyme(room, null, decision.card.id);
          return;
        }
        if (decision.type === 'FRAMESHIFT') {
          this.handleFrameshift(room, null, decision.card.id, decision.targetPlayerId);
          return;
        }
        if (decision.type === 'POINT_MUTATION') {
          this.handlePointMutation(
            room,
            null,
            decision.card.id,
            decision.targetPlayerId,
            decision.giveCardId,
          );
          return;
        }
      }

      if (bot.hand.length > 3) {
        room.turnPhase = 'DISCARD_PHASE';
        this.broadcastState(room);
        this.scheduleBotIfNeeded(room);
      } else {
        this.pushLog(room, bot.name, `Ended turn with ${bot.hand.length} cards.`);
        this.advanceTurn(room);
      }
      return;
    }

    if (room.turnPhase === 'DISCARD_PHASE') {
      const worst = chooseLeastUsefulCard(botView, bot.hand);
      if (worst) {
        this.handleDiscard(room, null, worst.id);
      } else {
        this.advanceTurn(room);
      }
    }
  }

  private toEnginePlayer(sp: ServerPlayer): Player {
    return {
      id: sp.id,
      name: sp.name,
      isBot: sp.isBot,
      strip: sp.strip ?? DNA_STRIPS[0],
      hand: sp.hand,
      placedMrna: sp.placedMrna,
      beads: sp.beads,
      stats: sp.stats,
    };
  }

  private setFeedback(
    room: Room,
    tone: FeedbackBanner['tone'],
    title: string,
    detail: string,
  ) {
    room.eventCounter += 1;
    room.feedback = { id: room.eventCounter, tone, title, detail };
  }

  private pushLog(room: Room, playerName: string, message: string) {
    room.eventCounter += 1;
    room.turnLog = [
      { id: room.eventCounter, turnNumber: room.turnNumber, playerName, message },
      ...room.turnLog,
    ].slice(0, 10);
  }

  private buildSnapshotForPlayer(room: Room, viewerPlayerId: string): OnlineRoomSnapshot {
    const topDiscard =
      room.discardPile.length > 0 ? room.discardPile[room.discardPile.length - 1] : null;

    return {
      roomCode: room.code,
      status: room.status,
      hostPlayerId: room.hostPlayerId,
      selfPlayerId: viewerPlayerId,
      settings: room.settings,
      players: room.players.map((p) => ({
        id: p.id,
        name: p.name,
        isBot: p.isBot,
        isHost: p.id === room.hostPlayerId,
        connected: p.connected,
        strip: p.strip,
        handCount: p.hand.length,
        // Strictly hide opponent hands on the server so clients can never peek
        hand: p.id === viewerPlayerId ? p.hand : [],
        placedMrna: p.placedMrna,
        beads: p.beads,
        stats: p.stats,
      })),
      currentPlayerIndex: room.currentPlayerIndex,
      turnNumber: room.turnNumber,
      turnPhase: room.turnPhase,
      basePlayedThisTurn: room.basePlayedThisTurn,
      turnDeadlineMs: room.turnDeadlineMs,
      drawPileCount: room.drawPile.length,
      discardPileCount: room.discardPile.length,
      topDiscard,
      winnerId: room.winnerId,
      feedback: room.feedback,
      turnLog: room.turnLog,
    };
  }

  private broadcastState(room: Room, soundHint?: SoundHint) {
    for (const conn of this.connections.values()) {
      if (conn.roomCode === room.code && conn.playerId) {
        conn.send({
          type: 'ROOM_STATE',
          state: this.buildSnapshotForPlayer(room, conn.playerId),
          soundHint,
        });
      }
    }
  }

  private deleteRoom(code: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    if (room.botTimer) clearTimeout(room.botTimer);
    if (room.turnTimer) clearTimeout(room.turnTimer);
    this.rooms.delete(code);
  }

  private pruneIdleRooms() {
    const cutoff = Date.now() - IDLE_ROOM_TTL_MS;
    for (const [code, room] of this.rooms.entries()) {
      const anyConnected = room.players.some((p) => !p.isBot && p.connected);
      if (!anyConnected && room.lastActivityAt < cutoff) {
        this.deleteRoom(code);
      }
    }
  }
}
