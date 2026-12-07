import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  Eye,
  Lightbulb,
  LogOut,
  MessageSquare,
  Music,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DecoderMenu } from './components/DecoderMenu';
import { DnaStripBoard } from './components/DnaStripBoard';
import { DownloadPackageModal } from './components/DownloadPackageModal';
import { GuidedWalkthrough } from './components/GuidedWalkthrough';
import { MrnaCard, MrnaCardBack } from './components/MrnaCard';
import { MutationModal } from './components/MutationModal';
import { OnlineLobby } from './components/OnlineLobby';
import { OpponentTray } from './components/OpponentTray';
import { PolypeptideString } from './components/PolypeptideString';
import { PrintableKitModal } from './components/PrintableKitModal';
import { RulesModal } from './components/RulesModal';
import { ThemeSwitcher } from './components/ThemeSwitcher';
import { TitleScreen } from './components/TitleScreen';
import { VictoryModal } from './components/VictoryModal';
import {
  chooseBotPlayCard,
  chooseLeastUsefulCard,
  shouldBotMulligan,
} from './game/botLogic';
import {
  ASSETS,
  BOT_NAMES,
  DNA_BASE_INFO,
  DNA_STRIPS,
  DNA_TO_MRNA,
  MRNA_CARD_STYLE,
  TABLE_REACTIONS,
  THEMES,
  buildDeck,
  decodeCodon,
  drawCardsWithReshuffle,
  findLatestBaseInDiscard,
  findRepairShieldCard,
  getCodonBasesAt,
  getExpectedDnaBase,
  getExpectedMrnaBase,
  getMatchingCardIds,
  getStripsForDifficulty,
  getUnclaimedCodonIndex,
  getUncompletedCodonCount,
  shuffle,
} from './game/constants';
import type {
  OnlineRoomSettings,
  OnlineRoomSnapshot,
  ServerWsMessage,
  SoundHint,
} from './game/multiplayerTypes';
import { OnlineRoomClient, type ConnectionStatus } from './game/onlineClient';
import { soundFx } from './game/sound';
import type {
  AppScreen,
  CodonEntry,
  DifficultyMode,
  FeedbackBanner,
  GameCard,
  GameConfig,
  MutationCard,
  Player,
  ReactionId,
  TableReactionEvent,
  ThemeId,
  TurnLogEntry,
  TurnPhase,
} from './game/types';

function readInitialInviteCode(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room') ?? '';
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z2-9]/g, '');
  return cleaned.length === 5 ? cleaned : '';
}

function readInitialTheme(): ThemeId {
  try {
    const saved = window.localStorage.getItem('ribosome-race-theme');
    if (saved && THEMES.some((t) => t.id === saved)) {
      return saved as ThemeId;
    }
  } catch {
    // Ignore storage restriction
  }
  return 'felt';
}

const INITIAL_INVITE_CODE = readInitialInviteCode();

const DEFAULT_CONFIG: GameConfig = {
  mode: INITIAL_INVITE_CODE ? 'ONLINE' : 'VS_BOTS',
  playerCount: 3,
  difficulty: 'STANDARD',
  includeMutations: true,
  guidedHints: true,
  turnTimerSeconds: 0,
  showWalkthrough: true,
  playerNames: ['You (Ribosome 1)', 'Player 2', 'Player 3', 'Player 4'],
};

function playSoundHint(hint?: SoundHint) {
  switch (hint) {
    case 'draw':
      soundFx.playCardDraw();
      break;
    case 'discard':
      soundFx.playCardDiscard();
      break;
    case 'place':
      soundFx.playCardPlace();
      break;
    case 'bead':
      soundFx.playBeadSnap();
      break;
    case 'mutation':
      soundFx.playMutation();
      break;
    case 'repair':
      soundFx.playRepairShield();
      break;
    case 'mulligan':
      soundFx.playMulligan();
      break;
    case 'error':
      soundFx.playError();
      break;
    case 'victory':
      soundFx.playProteinVictory();
      break;
  }
}

function ThemeBackdrop({ theme, feltFailed, onFeltError }: { theme: ThemeId; feltFailed: boolean; onFeltError: () => void }) {
  if (theme === 'felt') {
    if (feltFailed) return null;
    return (
      <div className="pointer-events-none fixed inset-0 z-0 opacity-35 no-print" aria-hidden="true">
        <img
          src={ASSETS.feltTexture}
          alt=""
          referrerPolicy="no-referrer"
          onError={onFeltError}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (theme === 'molecular') {
    return (
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden no-print" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 18% 12%, rgba(34, 211, 238, 0.14), transparent 44%), radial-gradient(circle at 86% 82%, rgba(56, 189, 248, 0.12), transparent 42%)',
          }}
        />
        <svg
          className="h-full w-full opacity-[0.14]"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="xMidYMid slice"
          viewBox="0 0 1440 900"
        >
          {/* Subtle phospholipid membrane arc & nuclear envelope */}
          <circle cx="1320" cy="140" r="240" fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="8 8" />
          <circle cx="1320" cy="140" r="222" fill="none" stroke="#22D3EE" strokeWidth="1" />
          <circle cx="110" cy="790" r="210" fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="6 10" />
          {/* Ribosome subunit silhouettes */}
          <ellipse cx="210" cy="180" rx="46" ry="26" fill="none" stroke="#22D3EE" strokeWidth="1.2" />
          <ellipse cx="210" cy="212" rx="30" ry="15" fill="none" stroke="#22D3EE" strokeWidth="1.2" />
          {/* Gentle double helix wave across background */}
          <path
            d="M -40 460 Q 180 350 400 460 T 840 460 T 1280 460 T 1520 460"
            fill="none"
            stroke="#38BDF8"
            strokeWidth="1.6"
          />
          <path
            d="M -40 460 Q 180 570 400 460 T 840 460 T 1280 460 T 1520 460"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="1.6"
          />
          {/* Base-pair rungs */}
          {[80, 160, 240, 320, 500, 580, 660, 740, 940, 1020, 1100, 1180].map((x) => (
            <line
              key={x}
              x1={x}
              y1="422"
              x2={x}
              y2="498"
              stroke="#7DD3FC"
              strokeWidth="1"
              strokeOpacity="0.65"
            />
          ))}
        </svg>
      </div>
    );
  }

  if (theme === 'lab') {
    return (
      <div
        className="pointer-events-none fixed inset-0 z-0 rr-lab-grid opacity-80 no-print"
        aria-hidden="true"
      />
    );
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-0 rr-helix-grid no-print" aria-hidden="true">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 0%, rgba(212, 168, 83, 0.12), transparent 52%)',
        }}
      />
    </div>
  );
}

export default function App() {
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [screen, setScreen] = useState<AppScreen>('TITLE_MENU');
  const [theme, setTheme] = useState<ThemeId>(readInitialTheme);
  const [inviteCode, setInviteCode] = useState<string>(INITIAL_INVITE_CODE);

  // --- LOCAL GAME STATE ---
  const [players, setPlayers] = useState<Player[]>([]);
  const [drawPile, setDrawPile] = useState<GameCard[]>([]);
  const [discardPile, setDiscardPile] = useState<GameCard[]>([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [turnNumber, setTurnNumber] = useState(1);
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('START_TURN');
  const [basePlayedThisTurn, setBasePlayedThisTurn] = useState(0);
  const [botStepTick, setBotStepTick] = useState(0);
  const [winnerId, setWinnerId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [turnLog, setTurnLog] = useState<TurnLogEntry[]>([]);
  const [localTurnDeadlineMs, setLocalTurnDeadlineMs] = useState<number | null>(null);

  // --- ONLINE MULTIPLAYER STATE ---
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomSnapshot | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineDiscardPicking, setOnlineDiscardPicking] = useState(false);
  const [roomCodeCopied, setRoomCodeCopied] = useState(false);
  const [activeReactionToast, setActiveReactionToast] = useState<TableReactionEvent | null>(null);
  const [reactionCooldownUntil, setReactionCooldownUntil] = useState(0);

  // --- SHARED UI STATE ---
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);
  const [wrongCodonId, setWrongCodonId] = useState<string | null>(null);
  const [activeMutationCard, setActiveMutationCard] = useState<MutationCard | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [printableKitOpen, setPrintableKitOpen] = useState(false);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [turnBannerText, setTurnBannerText] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundMuted, setSoundMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [feltFailed, setFeltFailed] = useState(false);

  const clientRef = useRef<OnlineRoomClient | null>(null);
  const prevForegroundActingRef = useRef(false);
  const reactionTimerRef = useRef<number | null>(null);
  const idCounterRef = useRef(1);
  const nextId = () => {
    idCounterRef.current += 1;
    return idCounterRef.current;
  };

  const isOnlineSession = onlineRoom !== null;

  const handleChangeTheme = useCallback((nextTheme: ThemeId) => {
    setTheme(nextTheme);
    try {
      window.localStorage.setItem('ribosome-race-theme', nextTheme);
    } catch {
      // Ignore storage restriction
    }
  }, []);

  const pushBanner = useCallback(
    (tone: FeedbackBanner['tone'], title: string, detail: string) => {
      setFeedback({ id: nextId(), tone, title, detail });
    },
    [],
  );

  const pushLog = useCallback((playerName: string, message: string, turn: number) => {
    setTurnLog((prev) =>
      [{ id: nextId(), turnNumber: turn, playerName, message }, ...prev].slice(0, 8),
    );
  }, []);

  const toggleSound = () => {
    const nextMuted = !soundMuted;
    soundFx.setSfxMuted(nextMuted);
    setSoundMuted(nextMuted);
  };

  const toggleMusic = () => {
    const nextMuted = !musicMuted;
    soundFx.setMusicMuted(nextMuted);
    setMusicMuted(nextMuted);
  };

  // Start the slow background game song on first user gesture & play tactile click on UI buttons
  useEffect(() => {
    const unlockAudio = () => {
      soundFx.unlockAndStartMusic();
    };

    const handleGlobalClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest('button');
      if (!button || button.disabled) return;
      if (button.getAttribute('data-sfx') === 'custom') return;
      soundFx.playClick();
    };

    window.addEventListener('pointerdown', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    document.addEventListener('click', handleGlobalClick, true);

    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      document.removeEventListener('click', handleGlobalClick, true);
      soundFx.stopMusic();
    };
  }, []);

  // --- WEBSOCKET ONLINE CLIENT LIFECYCLE ---
  const ensureOnlineClient = useCallback(() => {
    if (clientRef.current) return clientRef.current;

    const client = new OnlineRoomClient(
      (msg: ServerWsMessage) => {
        if (msg.type === 'ROOM_JOINED') {
          setOnlineBusy(false);
          setOnlineError(null);
          setOnlineRoom(msg.state);
          setOnlineDiscardPicking(false);
          setActiveMutationCard(null);
          if (msg.state.status === 'LOBBY') {
            setScreen('ONLINE_LOBBY');
          } else if (msg.state.status === 'VICTORY') {
            setScreen('VICTORY');
          } else {
            setScreen('PLAYING');
          }
          soundFx.playCardDraw();
          return;
        }

        if (msg.type === 'ROOM_STATE') {
          setOnlineRoom((prev) => {
            // Enable walkthrough when an online match freshly transitions from LOBBY/VICTORY to PLAYING
            if (prev && prev.status !== 'PLAYING' && msg.state.status === 'PLAYING') {
              setWalkthroughOpen(config.showWalkthrough);
            }
            return msg.state;
          });
          setOnlineError(null);
          setOnlineDiscardPicking(false);
          if (msg.state.feedback) {
            setFeedback(msg.state.feedback);
          }
          if (msg.state.status === 'LOBBY') {
            setScreen('ONLINE_LOBBY');
          } else if (msg.state.status === 'VICTORY') {
            setScreen('VICTORY');
          } else {
            setScreen('PLAYING');
          }
          playSoundHint(msg.soundHint);
          return;
        }

        if (msg.type === 'REACTION') {
          soundFx.playReactionPop();
          setActiveReactionToast(msg.reaction);
          if (reactionTimerRef.current !== null) {
            window.clearTimeout(reactionTimerRef.current);
          }
          reactionTimerRef.current = window.setTimeout(() => {
            setActiveReactionToast(null);
            reactionTimerRef.current = null;
          }, 2600);
          return;
        }

        if (msg.type === 'ACTION_REJECTED') {
          soundFx.playError();
          pushBanner('warning', msg.reason, msg.detail);
          if (msg.shakeCardId) {
            setShakingCardId(msg.shakeCardId);
            window.setTimeout(() => setShakingCardId(null), 360);
          }
          if (msg.wrongCodonId) {
            setWrongCodonId(msg.wrongCodonId);
            window.setTimeout(() => setWrongCodonId(null), 380);
          }
          return;
        }

        if (msg.type === 'ERROR') {
          setOnlineBusy(false);
          setOnlineError(msg.message);
          soundFx.playError();
        }
      },
      (status) => {
        setConnectionStatus(status);
      },
    );

    clientRef.current = client;
    return client;
  }, [pushBanner, config.showWalkthrough]);

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
      clientRef.current?.disconnect();
      clientRef.current = null;
    };
  }, []);

  const handleCreateOnlineRoom = useCallback(
    (playerName: string) => {
      setOnlineError(null);
      setOnlineBusy(true);
      const client = ensureOnlineClient();
      client.send({
        type: 'CREATE_ROOM',
        playerName,
        settings: {
          difficulty: config.difficulty,
          includeMutations: config.includeMutations,
          guidedHints: config.guidedHints,
          turnTimerSeconds: config.turnTimerSeconds,
        },
      });
    },
    [
      config.difficulty,
      config.guidedHints,
      config.includeMutations,
      config.turnTimerSeconds,
      ensureOnlineClient,
    ],
  );

  const handleJoinOnlineRoom = useCallback(
    (roomCode: string, playerName: string) => {
      setOnlineError(null);
      setOnlineBusy(true);
      const client = ensureOnlineClient();
      client.send({
        type: 'JOIN_ROOM',
        roomCode,
        playerName,
      });
    },
    [ensureOnlineClient],
  );

  const handleLeaveOnlineRoom = useCallback(() => {
    clientRef.current?.send({ type: 'LEAVE_ROOM' });
    clientRef.current?.disconnect();
    clientRef.current = null;
    setOnlineRoom(null);
    setOnlineError(null);
    setOnlineBusy(false);
    setOnlineDiscardPicking(false);
    setActiveMutationCard(null);
    setActiveReactionToast(null);
    setInviteCode('');
    setScreen('TITLE_MENU');

    if (typeof window !== 'undefined') {
      if (window.location.search.includes('room=')) {
        window.history.replaceState({}, '', window.location.pathname);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleExitToHome = useCallback(() => {
    if (onlineRoom) {
      handleLeaveOnlineRoom();
      return;
    }
    setActiveMutationCard(null);
    setLocalTurnDeadlineMs(null);
    setWinnerId(null);
    setWalkthroughOpen(false);
    setInviteCode('');
    setScreen('TITLE_MENU');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [onlineRoom, handleLeaveOnlineRoom]);

  const handleUpdateOnlineSettings = useCallback((settings: OnlineRoomSettings) => {
    clientRef.current?.send({ type: 'UPDATE_SETTINGS', settings });
  }, []);

  const handleAddOnlineBot = useCallback(() => {
    clientRef.current?.send({ type: 'ADD_BOT' });
  }, []);

  const handleRemoveOnlineBot = useCallback((botId: string) => {
    clientRef.current?.send({ type: 'REMOVE_BOT', botId });
  }, []);

  const handleStartOnlineMatch = useCallback(() => {
    clientRef.current?.send({ type: 'START_GAME' });
  }, []);

  const handleSendReaction = useCallback(
    (reactionId: ReactionId) => {
      if (!onlineRoom) return;
      const now = Date.now();
      if (now < reactionCooldownUntil) return;
      setReactionCooldownUntil(now + 2000);
      window.setTimeout(() => setReactionCooldownUntil(0), 2050);
      clientRef.current?.send({ type: 'SEND_REACTION', reactionId });
    },
    [onlineRoom, reactionCooldownUntil],
  );

  const handleCopyRoomCode = async () => {
    if (!onlineRoom) return;
    try {
      const url = `${window.location.origin}${window.location.pathname}?room=${onlineRoom.roomCode}`;
      await navigator.clipboard.writeText(url);
      setRoomCodeCopied(true);
      window.setTimeout(() => setRoomCodeCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  // --- START LOCAL GAME ---
  const startNewGame = useCallback(
    (cfg: GameConfig = config) => {
      if (onlineRoom) {
        clientRef.current?.send({ type: 'REMATCH' });
        return;
      }

      const stripPool = getStripsForDifficulty(cfg.difficulty);
      const shuffledStrips = shuffle(stripPool).slice(0, cfg.playerCount);
      const deck = buildDeck(cfg.includeMutations, cfg.difficulty);

      const createdPlayers: Player[] = shuffledStrips.map((strip, idx) => {
        const isBot = cfg.mode === 'VS_BOTS' && idx > 0;
        const rawName = cfg.playerNames[idx]?.trim();
        const name = isBot
          ? BOT_NAMES[idx - 1] ?? `Ribosome Bot ${idx}`
          : rawName || `Player ${idx + 1}`;
        const hand = deck.splice(-3, 3);
        return {
          id: `player-${idx + 1}`,
          name,
          isBot,
          strip,
          hand,
          placedMrna: [],
          beads: [],
        };
      });

      setPlayers(createdPlayers);
      setDrawPile(deck);
      setDiscardPile([]);
      setCurrentPlayerIndex(0);
      setTurnNumber(1);
      setTurnPhase('START_TURN');
      setBasePlayedThisTurn(0);
      setBotStepTick(0);
      setWinnerId(null);
      setActiveMutationCard(null);
      setShakingCardId(null);
      setWrongCodonId(null);
      setWalkthroughOpen(cfg.showWalkthrough);
      setLocalTurnDeadlineMs(
        cfg.turnTimerSeconds > 0 && !createdPlayers[0].isBot
          ? Date.now() + cfg.turnTimerSeconds * 1000
          : null,
      );
      const tierLabel = cfg.difficulty === 'CHALLENGE' ? 'Challenge (15-base)' : 'Standard (12-base)';
      setTurnLog([
        {
          id: nextId(),
          turnNumber: 1,
          playerName: 'Table',
          message: `${tierLabel} race started! Dealt 3 mRNA cards each (${deck.length} in Draw Deck).`,
        },
      ]);
      setFeedback({
        id: nextId(),
        tone: 'info',
        title: `${createdPlayers[0].name}'s Turn — Step 1: Draw 1 Card`,
        detail:
          'Click the face-down mRNA Draw Deck (or choose Mulligan if all 3 cards are unhelpful).',
      });
      setScreen('PLAYING');
      soundFx.playCardDraw();
    },
    [config, onlineRoom],
  );

  // --- UNIFIED VIEW PROJECTION (LOCAL OR ONLINE) ---
  const effectivePlayers: Player[] = useMemo(() => {
    if (!onlineRoom) return players;
    return onlineRoom.players.map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      isHost: p.isHost,
      connected: p.connected,
      strip: p.strip ?? DNA_STRIPS[0],
      hand: p.hand,
      handCount: p.handCount,
      placedMrna: p.placedMrna,
      beads: p.beads,
    }));
  }, [onlineRoom, players]);

  const effectiveCurrentPlayerIndex = onlineRoom
    ? onlineRoom.currentPlayerIndex
    : currentPlayerIndex;
  const effectiveTurnNumber = onlineRoom ? onlineRoom.turnNumber : turnNumber;
  const effectiveTurnPhase: TurnPhase = onlineRoom
    ? onlineDiscardPicking
      ? 'DISCARD_PHASE'
      : onlineRoom.turnPhase
    : turnPhase;
  const effectiveBasePlayedThisTurn = onlineRoom
    ? onlineRoom.basePlayedThisTurn
    : basePlayedThisTurn;
  const effectiveDrawCount = onlineRoom ? onlineRoom.drawPileCount : drawPile.length;
  const effectiveDiscardCount = onlineRoom ? onlineRoom.discardPileCount : discardPile.length;
  const effectiveTopDiscard = onlineRoom
    ? onlineRoom.topDiscard
    : discardPile[discardPile.length - 1] ?? null;
  const effectiveWinnerId = onlineRoom ? onlineRoom.winnerId : winnerId;
  const effectiveGuidedHints = onlineRoom
    ? onlineRoom.settings.guidedHints
    : config.guidedHints;
  const effectiveDifficulty: DifficultyMode = onlineRoom
    ? onlineRoom.settings.difficulty
    : config.difficulty;
  const effectiveTurnDeadlineMs = onlineRoom ? onlineRoom.turnDeadlineMs : localTurnDeadlineMs;
  const effectiveTurnLog = onlineRoom ? onlineRoom.turnLog : turnLog;
  const effectiveFeedback = feedback ?? (onlineRoom ? onlineRoom.feedback : null);

  const activePlayer = effectivePlayers[effectiveCurrentPlayerIndex] ?? null;

  const foregroundPlayerIndex = useMemo(() => {
    if (effectivePlayers.length === 0) return 0;
    if (onlineRoom) {
      const idx = effectivePlayers.findIndex((p) => p.id === onlineRoom.selfPlayerId);
      return idx >= 0 ? idx : 0;
    }
    if (config.mode === 'VS_BOTS') return 0;
    return currentPlayerIndex;
  }, [onlineRoom, effectivePlayers, config.mode, currentPlayerIndex]);

  const foregroundPlayer = effectivePlayers[foregroundPlayerIndex] ?? null;
  const opponents = useMemo(
    () => effectivePlayers.filter((_, idx) => idx !== foregroundPlayerIndex),
    [effectivePlayers, foregroundPlayerIndex],
  );

  const isHumanActing = useMemo(() => {
    if (screen !== 'PLAYING' || !activePlayer) return false;
    if (onlineRoom) {
      return activePlayer.id === onlineRoom.selfPlayerId;
    }
    return !activePlayer.isBot;
  }, [screen, activePlayer, onlineRoom]);

  const isForegroundActing = Boolean(
    isHumanActing && foregroundPlayer && activePlayer && foregroundPlayer.id === activePlayer.id,
  );

  const pendingCodonIndex = useMemo(() => {
    if (!activePlayer || effectiveTurnPhase !== 'DECODE_CODON') return null;
    return getUnclaimedCodonIndex(activePlayer);
  }, [activePlayer, effectiveTurnPhase]);

  const pendingCodonBases = useMemo(() => {
    if (!activePlayer || pendingCodonIndex === null) return null;
    return getCodonBasesAt(activePlayer, pendingCodonIndex);
  }, [activePlayer, pendingCodonIndex]);

  const matchingCardIds = useMemo(() => {
    if (
      !foregroundPlayer ||
      !isHumanActing ||
      foregroundPlayer.id !== activePlayer?.id ||
      effectiveTurnPhase !== 'PLAY_PHASE' ||
      effectiveBasePlayedThisTurn >= 3
    ) {
      return new Set<string>();
    }
    return getMatchingCardIds(foregroundPlayer);
  }, [
    foregroundPlayer,
    isHumanActing,
    activePlayer,
    effectiveTurnPhase,
    effectiveBasePlayedThisTurn,
  ]);

  // "Your Turn!" banner flash + chime when turn shifts to the player
  useEffect(() => {
    const wasActing = prevForegroundActingRef.current;
    prevForegroundActingRef.current = isForegroundActing;

    if (!wasActing && isForegroundActing && screen === 'PLAYING' && foregroundPlayer) {
      if (onlineRoom || config.mode === 'VS_BOTS') {
        soundFx.playYourTurnChime();
        setTurnBannerText(`Your Turn — Draw 1 Card!`);
        const timer = window.setTimeout(() => setTurnBannerText(null), 1850);
        return () => window.clearTimeout(timer);
      }
    }
  }, [isForegroundActing, screen, foregroundPlayer, onlineRoom, config.mode]);

  const prevTurnNumberRef = useRef(effectiveTurnNumber);
  // Auto-dismiss Turn-1 walkthrough when Turn 1 completes, while still allowing manual re-open later
  useEffect(() => {
    const prev = prevTurnNumberRef.current;
    prevTurnNumberRef.current = effectiveTurnNumber;
    if (prev === 1 && effectiveTurnNumber > 1) {
      setWalkthroughOpen(false);
    }
  }, [effectiveTurnNumber]);

  // Live countdown ticker for Turn Timer (both Online and Local)
  useEffect(() => {
    if (!effectiveTurnDeadlineMs || screen !== 'PLAYING') return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => window.clearInterval(interval);
  }, [effectiveTurnDeadlineMs, screen]);

  const remainingTimerSeconds = useMemo(() => {
    if (!effectiveTurnDeadlineMs || screen !== 'PLAYING') return null;
    return Math.max(0, Math.ceil((effectiveTurnDeadlineMs - nowMs) / 1000));
  }, [effectiveTurnDeadlineMs, nowMs, screen]);

  const advanceToNextTurn = useCallback(
    (nextPlayers: Player[]) => {
      const nextIndex = (currentPlayerIndex + 1) % nextPlayers.length;
      const nextTurn = nextIndex === 0 ? turnNumber + 1 : turnNumber;
      const nextPlayer = nextPlayers[nextIndex];

      setCurrentPlayerIndex(nextIndex);
      setTurnNumber(nextTurn);
      setTurnPhase('START_TURN');
      setBasePlayedThisTurn(0);
      setActiveMutationCard(null);
      setBotStepTick((t) => t + 1);

      if (config.mode === 'PASS_AND_PLAY' && !nextPlayer.isBot) {
        setLocalTurnDeadlineMs(null);
        setScreen('HANDOFF');
      } else if (!nextPlayer.isBot) {
        setLocalTurnDeadlineMs(
          config.turnTimerSeconds > 0 ? Date.now() + config.turnTimerSeconds * 1000 : null,
        );
        pushBanner(
          'info',
          `${nextPlayer.name}'s Turn — Step 1: Draw 1 Card`,
          'Draw 1 card from the center deck or spend your turn on a Mulligan.',
        );
      } else {
        setLocalTurnDeadlineMs(null);
        pushBanner(
          'info',
          `${nextPlayer.name} is synthesizing...`,
          'Watch the rival ribosome draw, transcribe, and decode codons.',
        );
      }
    },
    [config.mode, config.turnTimerSeconds, currentPlayerIndex, turnNumber, pushBanner],
  );

  // Local turn timer auto-resolution (matches server anti-stall behavior)
  useEffect(() => {
    if (onlineRoom || screen !== 'PLAYING' || !localTurnDeadlineMs || !activePlayer || activePlayer.isBot) {
      return;
    }
    const msLeft = localTurnDeadlineMs - Date.now();
    const timeout = window.setTimeout(() => {
      setLocalTurnDeadlineMs(null);

      if (turnPhase === 'READY_TO_SHOUT') {
        soundFx.playProteinVictory();
        setWinnerId(activePlayer.id);
        setScreen('VICTORY');
        return;
      }

      let nextPlayers = [...players];
      let nextDraw = [...drawPile];
      let nextDiscard = [...discardPile];
      let curr = { ...activePlayer, hand: [...activePlayer.hand], beads: [...activePlayer.beads] };

      if (turnPhase === 'DECODE_CODON') {
        const unclaimedIdx = getUnclaimedCodonIndex(curr);
        if (unclaimedIdx !== null) {
          const bases = getCodonBasesAt(curr, unclaimedIdx);
          const entry = bases ? decodeCodon(bases) : null;
          if (entry) {
            curr.beads.push(entry.id);
            if (curr.beads.length >= curr.strip.codons.length) {
              nextPlayers = nextPlayers.map((p, idx) => (idx === currentPlayerIndex ? curr : p));
              setPlayers(nextPlayers);
              soundFx.playProteinVictory();
              setWinnerId(curr.id);
              setScreen('VICTORY');
              return;
            }
          }
        }
      }

      if (turnPhase === 'START_TURN') {
        const res = drawCardsWithReshuffle(nextDraw, nextDiscard, 1);
        curr.hand.push(...res.drawn);
        nextDraw = res.nextDrawPile;
        nextDiscard = res.nextDiscardPile;
      }

      let didDiscard = false;
      if (curr.hand.length > 3) {
        const worst = chooseLeastUsefulCard(curr, curr.hand);
        if (worst) {
          curr.hand = curr.hand.filter((c) => c.id !== worst.id);
          nextDiscard.push(worst);
          didDiscard = true;
        }
      }

      nextPlayers = nextPlayers.map((p, idx) => (idx === currentPlayerIndex ? curr : p));
      setPlayers(nextPlayers);
      setDrawPile(nextDraw);
      setDiscardPile(nextDiscard);
      if (didDiscard) soundFx.playCardDiscard();
      pushLog(
        curr.name,
        `Turn timer expired — auto-completed turn${didDiscard ? ' and discarded 1 card' : ''}.`,
        turnNumber,
      );
      advanceToNextTurn(nextPlayers);
    }, Math.max(0, msLeft));

    return () => window.clearTimeout(timeout);
  }, [
    onlineRoom,
    screen,
    localTurnDeadlineMs,
    activePlayer,
    turnPhase,
    players,
    drawPile,
    discardPile,
    currentPlayerIndex,
    turnNumber,
    pushLog,
    advanceToNextTurn,
  ]);

  // --- STEP 1: DRAW 1 CARD ---
  const handleDrawCard = useCallback(() => {
    if (onlineRoom) {
      if (!isHumanActing || onlineRoom.turnPhase !== 'START_TURN') return;
      clientRef.current?.send({ type: 'DRAW_CARD' });
      return;
    }

    if (!activePlayer || turnPhase !== 'START_TURN') return;

    const { drawn, nextDrawPile, nextDiscardPile, didReshuffle } = drawCardsWithReshuffle(
      drawPile,
      discardPile,
      1,
    );

    const updatedPlayers = players.map((p, idx) =>
      idx === currentPlayerIndex ? { ...p, hand: [...p.hand, ...drawn] } : p,
    );

    setPlayers(updatedPlayers);
    setDrawPile(nextDrawPile);
    setDiscardPile(nextDiscardPile);
    setTurnPhase('PLAY_PHASE');
    setBasePlayedThisTurn(0);
    setBotStepTick((t) => t + 1);
    soundFx.playCardDraw();

    const drawnCard = drawn[0];
    const reshuffleNote = didReshuffle ? ' (Discard pile reshuffled into Draw Deck!)' : '';

    if (!activePlayer.isBot) {
      const drawnLabel = drawnCard
        ? drawnCard.kind === 'BASE'
          ? `mRNA ${drawnCard.base} (${MRNA_CARD_STYLE[drawnCard.base].name})`
          : drawnCard.mutation === 'POINT_MUTATION'
            ? 'Point Mutation action card'
            : drawnCard.mutation === 'FRAMESHIFT'
              ? 'Frameshift action card'
              : 'Proofread Enzyme shield card'
        : 'no card (deck empty)';
      pushBanner(
        'info',
        `Drew ${drawnLabel}${reshuffleNote}`,
        'Step 2: Play 1–3 matching mRNA cards in left-to-right order, play an Action card, or finish your turn.',
      );
      pushLog(activePlayer.name, `Drew 1 card.${reshuffleNote}`, turnNumber);
    } else {
      pushLog(activePlayer.name, `Drew 1 card.${reshuffleNote}`, turnNumber);
    }
  }, [
    onlineRoom,
    isHumanActing,
    activePlayer,
    turnPhase,
    drawPile,
    discardPile,
    players,
    currentPlayerIndex,
    pushBanner,
    pushLog,
    turnNumber,
  ]);

  // --- SPECIAL MULLIGAN RULE ---
  const handleMulligan = useCallback(() => {
    if (onlineRoom) {
      if (!isHumanActing || onlineRoom.turnPhase !== 'START_TURN') return;
      clientRef.current?.send({ type: 'MULLIGAN' });
      return;
    }

    if (!activePlayer || turnPhase !== 'START_TURN' || activePlayer.hand.length === 0) return;

    const returnedToDiscard = [...discardPile, ...activePlayer.hand];
    const { drawn, nextDrawPile, nextDiscardPile, didReshuffle } = drawCardsWithReshuffle(
      drawPile,
      returnedToDiscard,
      3,
    );

    const updatedPlayers = players.map((p, idx) =>
      idx === currentPlayerIndex ? { ...p, hand: drawn } : p,
    );

    setPlayers(updatedPlayers);
    setDrawPile(nextDrawPile);
    setDiscardPile(nextDiscardPile);
    soundFx.playMulligan();

    const reshuffleNote = didReshuffle ? ' Reshuffled Discard Pile.' : '';
    pushLog(
      activePlayer.name,
      `Used Mulligan: discarded ${activePlayer.hand.length} cards and drew 3 fresh cards.${reshuffleNote}`,
      turnNumber,
    );
    pushBanner(
      'info',
      `${activePlayer.name} took a Mulligan`,
      `Discarded stuck hand and drew 3 fresh mRNA cards.${reshuffleNote}`,
    );

    advanceToNextTurn(updatedPlayers);
  }, [
    onlineRoom,
    isHumanActing,
    activePlayer,
    turnPhase,
    discardPile,
    drawPile,
    players,
    currentPlayerIndex,
    pushLog,
    pushBanner,
    turnNumber,
    advanceToNextTurn,
  ]);

  // --- STEP 2A: PLAY BASE CARD ---
  const playBaseCard = useCallback(
    (card: GameCard) => {
      if (onlineRoom) {
        if (!isHumanActing || onlineRoom.turnPhase !== 'PLAY_PHASE' || card.kind !== 'BASE') return;
        clientRef.current?.send({ type: 'PLAY_BASE', cardId: card.id });
        return;
      }

      if (!activePlayer || card.kind !== 'BASE' || turnPhase !== 'PLAY_PHASE') return;

      if (basePlayedThisTurn >= 3) {
        soundFx.playError();
        setShakingCardId(card.id);
        setTimeout(() => setShakingCardId(null), 350);
        pushBanner(
          'warning',
          'Turn Play Limit Reached (Max 3 mRNA Cards)',
          'Rules allow playing 1, 2, or 3 matching mRNA cards per turn. Click End Turn to continue.',
        );
        return;
      }

      const expectedMrna = getExpectedMrnaBase(activePlayer);
      const expectedDna = getExpectedDnaBase(activePlayer);

      if (!expectedMrna || !expectedDna) return;

      if (card.base !== expectedMrna) {
        soundFx.playError();
        setShakingCardId(card.id);
        setTimeout(() => setShakingCardId(null), 350);
        const dnaInfo = DNA_BASE_INFO[expectedDna];
        pushBanner(
          'warning',
          `Base Mismatch — Check the Golden Base-Pairing Rule`,
          `Next DNA letter is ${expectedDna} (${dnaInfo.fullName}), which pairs with mRNA ${expectedMrna} (${dnaInfo.pairsName}), not ${card.base}.`,
        );
        return;
      }

      const updatedPlayer: Player = {
        ...activePlayer,
        hand: activePlayer.hand.filter((c) => c.id !== card.id),
        placedMrna: [...activePlayer.placedMrna, card],
      };

      const updatedPlayers = players.map((p, idx) =>
        idx === currentPlayerIndex ? updatedPlayer : p,
      );

      setPlayers(updatedPlayers);
      setBasePlayedThisTurn((count) => count + 1);
      setBotStepTick((t) => t + 1);
      soundFx.playCardPlace();

      const totalBases = updatedPlayer.strip.dnaBases.length;
      const completedCodonIdx = getUnclaimedCodonIndex(updatedPlayer);
      pushLog(
        activePlayer.name,
        `Transcribed DNA ${expectedDna} → mRNA ${card.base} (slot ${updatedPlayer.placedMrna.length}/${totalBases}).`,
        turnNumber,
      );

      if (completedCodonIdx !== null) {
        const codonBases = getCodonBasesAt(updatedPlayer, completedCodonIdx);
        setTurnPhase('DECODE_CODON');
        pushBanner(
          'success',
          `Codon ${completedCodonIdx + 1} Complete: ${codonBases?.join(' - ')}!`,
          activePlayer.isBot
            ? `${activePlayer.name} is translating codon ${codonBases?.join('-')} on the Mini Decoder Menu.`
            : `Click the matching Amino Acid for ${codonBases?.join(' - ')} in the Mini Decoder Menu to attach your bead.`,
        );
      } else if (!activePlayer.isBot) {
        const nextDna = getExpectedDnaBase(updatedPlayer);
        const nextMrna = nextDna ? DNA_TO_MRNA[nextDna] : null;
        pushBanner(
          'success',
          `Transcribed DNA ${expectedDna} → mRNA ${card.base}`,
          nextDna && nextMrna
            ? config.guidedHints
              ? `Next empty DNA base is ${nextDna} (needs mRNA ${nextMrna}). Play another matching card or End Turn.`
              : `Next empty DNA base is ${nextDna}. Play another matching card or End Turn.`
            : 'Click End Turn to finish.',
        );
      }
    },
    [
      onlineRoom,
      isHumanActing,
      activePlayer,
      turnPhase,
      basePlayedThisTurn,
      players,
      currentPlayerIndex,
      pushBanner,
      pushLog,
      turnNumber,
      config.guidedHints,
    ],
  );

  // --- STEP 2B: DECODE CODON & CLAIM AMINO ACID BEAD ---
  const handleSelectDecoderEntry = useCallback(
    (entry: CodonEntry) => {
      if (onlineRoom) {
        if (!isHumanActing || onlineRoom.turnPhase !== 'DECODE_CODON') return;
        clientRef.current?.send({ type: 'DECODE_CODON', aminoAcidId: entry.id });
        return;
      }

      if (!activePlayer || turnPhase !== 'DECODE_CODON' || !pendingCodonBases) return;

      const actualCodon = pendingCodonBases.join('');
      if (entry.codon !== actualCodon) {
        soundFx.playError();
        setWrongCodonId(entry.id);
        setTimeout(() => setWrongCodonId(null), 380);
        pushBanner(
          'warning',
          `Not quite — ${entry.bases.join('-')} codes for ${entry.name}`,
          `Your completed codon is ${pendingCodonBases.join(' - ')}. Find ${pendingCodonBases.join('-')} in the Mini Decoder Menu!`,
        );
        return;
      }

      const updatedPlayer: Player = {
        ...activePlayer,
        beads: [...activePlayer.beads, entry.id],
      };

      const updatedPlayers = players.map((p, idx) =>
        idx === currentPlayerIndex ? updatedPlayer : p,
      );

      setPlayers(updatedPlayers);
      setBotStepTick((t) => t + 1);
      soundFx.playBeadSnap();

      const totalCodons = updatedPlayer.strip.codons.length;
      pushLog(
        activePlayer.name,
        `Translated ${entry.bases.join('-')} → ${entry.name} (${entry.id}) bead attached (${updatedPlayer.beads.length}/${totalCodons}).`,
        turnNumber,
      );

      if (updatedPlayer.beads.length >= totalCodons) {
        setTurnPhase('READY_TO_SHOUT');
        pushBanner(
          'success',
          `All ${totalCodons} Amino Acid Beads Linked!`,
          activePlayer.isBot
            ? `${activePlayer.name} completed the polypeptide chain!`
            : `Your polypeptide chain is complete (MET → STOP). Click "SHOUT PROTEIN!" to claim victory!`,
        );
      } else {
        setTurnPhase('PLAY_PHASE');
        pushBanner(
          'success',
          `Bead Snapped: ${entry.name} (${entry.id})`,
          activePlayer.isBot
            ? `${activePlayer.name} linked ${entry.id} onto its polypeptide string.`
            : `Codon ${entry.bases.join('-')} translated to ${entry.name}. Continue playing matching cards or End Turn.`,
        );
      }
    },
    [
      onlineRoom,
      isHumanActing,
      activePlayer,
      turnPhase,
      pendingCodonBases,
      players,
      currentPlayerIndex,
      pushBanner,
      pushLog,
      turnNumber,
    ],
  );

  // --- STEP 2C: MUTATION & PROOFREAD REPAIR ACTION CARDS ---
  const applyRepairEnzyme = useCallback(
    (card: MutationCard) => {
      if (onlineRoom) {
        if (!isHumanActing || onlineRoom.turnPhase !== 'PLAY_PHASE') return;
        clientRef.current?.send({ type: 'PLAY_REPAIR_ENZYME', cardId: card.id });
        return;
      }

      if (!activePlayer || turnPhase !== 'PLAY_PHASE') return;

      const recovered = findLatestBaseInDiscard(discardPile);
      if (!recovered || recovered.kind !== 'BASE') {
        soundFx.playError();
        setShakingCardId(card.id);
        setTimeout(() => setShakingCardId(null), 350);
        pushBanner(
          'warning',
          'No mRNA Base in Discard Pile Yet',
          'Keep Proofread Enzyme in your hand — it will automatically shield you from the next incoming Mutation!',
        );
        return;
      }

      const updatedPlayers = players.map((p, idx) =>
        idx === currentPlayerIndex
          ? { ...p, hand: [...p.hand.filter((c) => c.id !== card.id), recovered] }
          : p,
      );

      setPlayers(updatedPlayers);
      setDiscardPile((prev) => [...prev.filter((c) => c.id !== recovered.id), card]);
      setBotStepTick((t) => t + 1);
      soundFx.playRepairShield();

      const baseName = MRNA_CARD_STYLE[recovered.base].name;
      pushLog(
        activePlayer.name,
        `Played Proofread Enzyme to recover mRNA ${recovered.base} (${baseName}) from Discard.`,
        turnNumber,
      );
      pushBanner(
        'success',
        `Proofread Enzyme Recovered mRNA ${recovered.base}!`,
        `Salvaged ${recovered.base} (${baseName}) from the Discard Pile back into ${activePlayer.isBot ? activePlayer.name + "'s" : 'your'} hand.`,
      );
    },
    [onlineRoom, isHumanActing, activePlayer, turnPhase, discardPile, players, currentPlayerIndex, pushBanner, pushLog, turnNumber],
  );

  const applyFrameshift = useCallback(
    (card: MutationCard, targetPlayerId: string) => {
      if (onlineRoom) {
        clientRef.current?.send({
          type: 'PLAY_FRAMESHIFT',
          cardId: card.id,
          targetPlayerId,
        });
        setActiveMutationCard(null);
        return;
      }

      if (!activePlayer) return;
      const target = players.find((p) => p.id === targetPlayerId);
      if (!target) return;

      const partialCount = getUncompletedCodonCount(target);
      if (partialCount <= 0) return;

      // Auto-block if target holds Proofread Enzyme
      const shieldCard = findRepairShieldCard(target.hand);
      if (shieldCard) {
        const updatedPlayers = players.map((p) => {
          if (p.id === activePlayer.id) {
            return { ...p, hand: p.hand.filter((c) => c.id !== card.id) };
          }
          if (p.id === targetPlayerId) {
            return { ...p, hand: p.hand.filter((c) => c.id !== shieldCard.id) };
          }
          return p;
        });

        setPlayers(updatedPlayers);
        setDiscardPile((prev) => [...prev, card, shieldCard]);
        setActiveMutationCard(null);
        setBotStepTick((t) => t + 1);
        soundFx.playRepairShield();

        pushLog(
          target.name,
          `Proofread Enzyme automatically blocked ${activePlayer.name}'s Frameshift Mutation!`,
          turnNumber,
        );
        pushBanner(
          'success',
          `Proofread Enzyme Blocked Frameshift!`,
          `${target.name}'s Proofread Enzyme neutralized ${activePlayer.name}'s Frameshift before the reading frame shifted.`,
        );
        return;
      }

      const removedCards = target.placedMrna.slice(-partialCount);
      const updatedPlayers = players.map((p) => {
        if (p.id === activePlayer.id) {
          return { ...p, hand: p.hand.filter((c) => c.id !== card.id) };
        }
        if (p.id === targetPlayerId) {
          return { ...p, placedMrna: p.placedMrna.slice(0, -partialCount) };
        }
        return p;
      });

      setPlayers(updatedPlayers);
      setDiscardPile((prev) => [...prev, card, ...removedCards]);
      setActiveMutationCard(null);
      setBotStepTick((t) => t + 1);
      soundFx.playMutation();

      pushLog(
        activePlayer.name,
        `Played Frameshift on ${target.name}, knocking ${partialCount} uncompleted mRNA card${partialCount === 1 ? '' : 's'} into the Discard Pile!`,
        turnNumber,
      );
      pushBanner(
        'mutation',
        `Frameshift Mutation on ${target.name}!`,
        `Removed ${partialCount} uncompleted mRNA base${partialCount === 1 ? '' : 's'} (${removedCards
          .map((c) => c.base)
          .join(', ')}) back to the Discard Pile.`,
      );
    },
    [onlineRoom, activePlayer, players, pushBanner, pushLog, turnNumber],
  );

  const applyPointMutation = useCallback(
    (card: MutationCard, targetPlayerId: string, giveCardId: string | null) => {
      if (onlineRoom) {
        clientRef.current?.send({
          type: 'PLAY_POINT_MUTATION',
          cardId: card.id,
          targetPlayerId,
          giveCardId,
        });
        setActiveMutationCard(null);
        return;
      }

      if (!activePlayer) return;
      const target = players.find((p) => p.id === targetPlayerId);
      if (!target || target.hand.length === 0) return;

      // Auto-block if target holds Proofread Enzyme
      const shieldCard = findRepairShieldCard(target.hand);
      if (shieldCard) {
        const updatedPlayers = players.map((p) => {
          if (p.id === activePlayer.id) {
            return { ...p, hand: p.hand.filter((c) => c.id !== card.id) };
          }
          if (p.id === targetPlayerId) {
            return { ...p, hand: p.hand.filter((c) => c.id !== shieldCard.id) };
          }
          return p;
        });

        setPlayers(updatedPlayers);
        setDiscardPile((prev) => [...prev, card, shieldCard]);
        setActiveMutationCard(null);
        setBotStepTick((t) => t + 1);
        soundFx.playRepairShield();

        pushLog(
          target.name,
          `Proofread Enzyme automatically blocked ${activePlayer.name}'s Point Mutation swap!`,
          turnNumber,
        );
        pushBanner(
          'success',
          `Proofread Enzyme Blocked Point Mutation!`,
          `${target.name}'s Proofread Enzyme caught and canceled ${activePlayer.name}'s nucleotide swap.`,
        );
        return;
      }

      const randomIdx = Math.floor(Math.random() * target.hand.length);
      const takenCard = target.hand[randomIdx];
      const remainingActiveHand = activePlayer.hand.filter((c) => c.id !== card.id);
      const givenCard = giveCardId
        ? remainingActiveHand.find((c) => c.id === giveCardId) ?? null
        : null;

      const updatedPlayers = players.map((p) => {
        if (p.id === activePlayer.id) {
          const nextHand = remainingActiveHand.filter((c) => c.id !== givenCard?.id);
          return { ...p, hand: [...nextHand, takenCard] };
        }
        if (p.id === targetPlayerId) {
          const nextTargetHand = target.hand.filter((c) => c.id !== takenCard.id);
          if (givenCard) {
            nextTargetHand.push(givenCard);
          }
          return { ...p, hand: nextTargetHand };
        }
        return p;
      });

      setPlayers(updatedPlayers);
      setDiscardPile((prev) => [...prev, card]);
      setActiveMutationCard(null);
      setBotStepTick((t) => t + 1);
      soundFx.playMutation();

      const receivedLabel =
        takenCard.kind === 'BASE' ? `mRNA ${takenCard.base}` : 'an Action card';

      pushLog(
        activePlayer.name,
        `Played Point Mutation on ${target.name} and swapped 1 card.`,
        turnNumber,
      );
      pushBanner(
        'mutation',
        `Point Mutation Swap with ${target.name}!`,
        activePlayer.isBot
          ? `${activePlayer.name} swapped 1 card with ${target.name}.`
          : `You received ${receivedLabel} from ${target.name}'s hand.`,
      );
    },
    [onlineRoom, activePlayer, players, pushBanner, pushLog, turnNumber],
  );

  // --- STEP 3: DISCARD OR END TURN ---
  const handleDiscardCard = useCallback(
    (card: GameCard) => {
      if (onlineRoom) {
        if (!isHumanActing) return;
        clientRef.current?.send({ type: 'DISCARD_CARD', cardId: card.id });
        setOnlineDiscardPicking(false);
        return;
      }

      if (!activePlayer || turnPhase !== 'DISCARD_PHASE') return;

      const updatedPlayers = players.map((p, idx) =>
        idx === currentPlayerIndex
          ? { ...p, hand: p.hand.filter((c) => c.id !== card.id) }
          : p,
      );

      setPlayers(updatedPlayers);
      setDiscardPile((prev) => [...prev, card]);
      soundFx.playCardDiscard();

      const label =
        card.kind === 'BASE'
          ? `mRNA ${card.base}`
          : card.mutation === 'POINT_MUTATION'
            ? 'Point Mutation'
            : card.mutation === 'FRAMESHIFT'
              ? 'Frameshift'
              : 'Proofread Enzyme';
      pushLog(activePlayer.name, `Discarded ${label} (hand limit 3).`, turnNumber);
      advanceToNextTurn(updatedPlayers);
    },
    [
      onlineRoom,
      isHumanActing,
      activePlayer,
      turnPhase,
      players,
      currentPlayerIndex,
      pushLog,
      turnNumber,
      advanceToNextTurn,
    ],
  );

  const handleEndTurnClick = () => {
    if (!activePlayer || effectiveTurnPhase !== 'PLAY_PHASE') return;

    if (onlineRoom) {
      if (activePlayer.hand.length > 3) {
        setOnlineDiscardPicking(true);
        pushBanner(
          'warning',
          'Step 3: Check Hand Limit (Max 3 Cards)',
          'You hold 4 cards. Click 1 unwanted card in your hand to place it face-up on the Discard Pile.',
        );
        return;
      }
      clientRef.current?.send({ type: 'END_TURN' });
      return;
    }

    if (activePlayer.hand.length > 3) {
      setTurnPhase('DISCARD_PHASE');
      pushBanner(
        'warning',
        'Step 3: Check Hand Limit (Max 3 Cards)',
        'You hold 4 cards. Click 1 unwanted card in your hand to place it face-up on the Discard Pile.',
      );
      return;
    }
    pushLog(activePlayer.name, `Ended turn with ${activePlayer.hand.length} cards.`, turnNumber);
    advanceToNextTurn(players);
  };

  const handleShoutProtein = useCallback(() => {
    if (onlineRoom) {
      if (!isHumanActing || onlineRoom.turnPhase !== 'READY_TO_SHOUT') return;
      clientRef.current?.send({ type: 'SHOUT_PROTEIN' });
      return;
    }

    if (!activePlayer || turnPhase !== 'READY_TO_SHOUT') return;
    setLocalTurnDeadlineMs(null);
    soundFx.playProteinVictory();
    setWinnerId(activePlayer.id);
    setScreen('VICTORY');
    pushLog(activePlayer.name, 'Shouted "PROTEIN!" and won the race!', turnNumber);
  }, [onlineRoom, isHumanActing, activePlayer, turnPhase, pushLog, turnNumber]);

  const handleCardClick = (card: GameCard) => {
    if (!isHumanActing || !activePlayer) return;

    if (effectiveTurnPhase === 'START_TURN') {
      soundFx.playError();
      setShakingCardId(card.id);
      setTimeout(() => setShakingCardId(null), 350);
      pushBanner(
        'warning',
        'Step 1 First: Draw 1 Card',
        'Click the face-down mRNA Draw Deck (or Draw 1 Card) before playing from your hand.',
      );
      return;
    }

    if (effectiveTurnPhase === 'DECODE_CODON') {
      soundFx.playError();
      pushBanner(
        'warning',
        'Translate Your Completed Codon First',
        'Select the matching Amino Acid row on the Mini Decoder Menu to attach your bead.',
      );
      return;
    }

    if (effectiveTurnPhase === 'DISCARD_PHASE') {
      handleDiscardCard(card);
      return;
    }

    if (effectiveTurnPhase === 'PLAY_PHASE') {
      if (card.kind === 'BASE') {
        playBaseCard(card);
      } else if (card.mutation === 'REPAIR_ENZYME') {
        applyRepairEnzyme(card);
      } else {
        setActiveMutationCard(card);
      }
    }
  };

  // --- AUTOMATED BOT TURN ENGINE (LOCAL MODE ONLY; ONLINE BOTS RUN ON SERVER) ---
  useEffect(() => {
    if (onlineRoom || screen !== 'PLAYING' || !activePlayer || !activePlayer.isBot) return;

    const timer = window.setTimeout(() => {
      if (turnPhase === 'START_TURN') {
        if (shouldBotMulligan(activePlayer)) {
          handleMulligan();
        } else {
          handleDrawCard();
        }
        return;
      }

      if (turnPhase === 'DECODE_CODON') {
        const unclaimedIdx = getUnclaimedCodonIndex(activePlayer);
        if (unclaimedIdx !== null) {
          const bases = getCodonBasesAt(activePlayer, unclaimedIdx);
          const entry = bases ? decodeCodon(bases) : null;
          if (entry) {
            handleSelectDecoderEntry(entry);
            return;
          }
        }
        setTurnPhase('PLAY_PHASE');
        return;
      }

      if (turnPhase === 'READY_TO_SHOUT') {
        handleShoutProtein();
        return;
      }

      if (turnPhase === 'PLAY_PHASE') {
        const decision = chooseBotPlayCard(activePlayer, players, basePlayedThisTurn, discardPile);
        if (decision) {
          if (decision.type === 'BASE') {
            playBaseCard(decision.card);
            return;
          }
          if (decision.type === 'REPAIR_ENZYME' && decision.card.kind === 'MUTATION') {
            applyRepairEnzyme(decision.card);
            return;
          }
          if (decision.type === 'FRAMESHIFT' && decision.card.kind === 'MUTATION') {
            applyFrameshift(decision.card, decision.targetPlayerId);
            return;
          }
          if (decision.type === 'POINT_MUTATION' && decision.card.kind === 'MUTATION') {
            applyPointMutation(decision.card, decision.targetPlayerId, decision.giveCardId);
            return;
          }
        }

        if (activePlayer.hand.length > 3) {
          setTurnPhase('DISCARD_PHASE');
          setBotStepTick((t) => t + 1);
        } else {
          advanceToNextTurn(players);
        }
        return;
      }

      if (turnPhase === 'DISCARD_PHASE') {
        const toDiscard = chooseLeastUsefulCard(activePlayer, activePlayer.hand);
        if (toDiscard) {
          handleDiscardCard(toDiscard);
        } else {
          advanceToNextTurn(players);
        }
      }
    }, 760);

    return () => window.clearTimeout(timer);
  }, [
    onlineRoom,
    screen,
    activePlayer,
    turnPhase,
    botStepTick,
    players,
    basePlayedThisTurn,
    discardPile,
    handleMulligan,
    handleDrawCard,
    handleSelectDecoderEntry,
    handleShoutProtein,
    playBaseCard,
    applyRepairEnzyme,
    applyFrameshift,
    applyPointMutation,
    advanceToNextTurn,
    handleDiscardCard,
  ]);

  const winner = effectiveWinnerId
    ? effectivePlayers.find((p) => p.id === effectiveWinnerId) ?? null
    : null;

  const isOnlineHost = Boolean(
    onlineRoom && onlineRoom.selfPlayerId === onlineRoom.hostPlayerId,
  );

  const stepLabel = !activePlayer
    ? ''
    : !isForegroundActing
      ? `${activePlayer.name}'s Turn`
      : effectiveTurnPhase === 'START_TURN'
        ? 'Step 1 of 3 · Draw 1 Card'
        : effectiveTurnPhase === 'DECODE_CODON'
          ? 'Translation · Decode Codon'
          : effectiveTurnPhase === 'READY_TO_SHOUT'
            ? 'Polypeptide Ready!'
            : effectiveTurnPhase === 'DISCARD_PHASE'
              ? 'Step 3 of 3 · Discard 1 Card'
              : 'Step 2 of 3 · Play Matching mRNA Cards';

  const expectedDnaForGuide = foregroundPlayer ? getExpectedDnaBase(foregroundPlayer) : null;

  return (
    <div
      data-theme={theme}
      className="relative min-h-screen bg-[var(--rr-bg)] text-[var(--rr-text)] transition-colors duration-200"
    >
      <ThemeBackdrop
        theme={theme}
        feltFailed={feltFailed}
        onFeltError={() => setFeltFailed(true)}
      />

      <div className="relative z-10 min-h-screen flex flex-col">
        {/* --- TITLE MENU --- */}
        {screen === 'TITLE_MENU' && (
          <TitleScreen
            config={config}
            onChangeConfig={setConfig}
            onStartGame={() => startNewGame(config)}
            onCreateOnlineRoom={handleCreateOnlineRoom}
            onJoinOnlineRoom={handleJoinOnlineRoom}
            initialJoinCode={inviteCode}
            onlineError={onlineError}
            onlineBusy={onlineBusy}
            theme={theme}
            onChangeTheme={handleChangeTheme}
            musicMuted={musicMuted}
            onToggleMusic={toggleMusic}
            onOpenRules={() => setRulesOpen(true)}
            onOpenPrintableKit={() => setPrintableKitOpen(true)}
            onOpenDownloadPackage={() => setDownloadModalOpen(true)}
          />
        )}

        {/* --- ONLINE WAITING ROOM LOBBY --- */}
        {screen === 'ONLINE_LOBBY' && onlineRoom && (
          <OnlineLobby
            room={onlineRoom}
            connectionStatus={connectionStatus}
            errorMessage={onlineError}
            theme={theme}
            onChangeTheme={handleChangeTheme}
            musicMuted={musicMuted}
            onToggleMusic={toggleMusic}
            onUpdateSettings={handleUpdateOnlineSettings}
            onAddBot={handleAddOnlineBot}
            onRemoveBot={handleRemoveOnlineBot}
            onStartMatch={handleStartOnlineMatch}
            onLeaveRoom={handleLeaveOnlineRoom}
          />
        )}

        {/* --- PASS & PLAY PRIVACY HANDOFF --- */}
        {screen === 'HANDOFF' && activePlayer && (
          <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
            <div className="w-full max-w-md rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-8 shadow-2xl">
              <p className="font-mono text-xs font-semibold text-[var(--rr-accent)]">
                Turn {effectiveTurnNumber} · Pass &amp; Play Privacy Curtain
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[var(--rr-text)]">
                Pass to {activePlayer.name}
              </h1>
              <p className="mt-2 text-sm text-[var(--rr-text-muted)] tabular-nums">
                {activePlayer.strip.label} · {activePlayer.beads.length}/
                {activePlayer.strip.codons.length} Amino Acid Beads ·{' '}
                {activePlayer.placedMrna.length}/{activePlayer.strip.dnaBases.length} DNA bases
                transcribed
              </p>
              <button
                type="button"
                onClick={() => {
                  setScreen('PLAYING');
                  if (config.turnTimerSeconds > 0) {
                    setLocalTurnDeadlineMs(Date.now() + config.turnTimerSeconds * 1000);
                  }
                  pushBanner(
                    'info',
                    `${activePlayer.name}'s Turn — Step 1: Draw 1 Card`,
                    'Draw 1 card from the center deck or choose Mulligan to swap your stuck hand.',
                  );
                }}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--rr-accent)] px-5 py-3 text-sm font-bold text-[var(--rr-accent-text)] hover:bg-[var(--rr-accent-hover)] transition-colors cursor-pointer"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Reveal {activePlayer.name}&apos;s Hand
              </button>
              <button
                type="button"
                onClick={handleExitToHome}
                className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-5 py-2.5 text-xs font-semibold text-[var(--rr-text-muted)] hover:text-[var(--rr-text)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to Home
              </button>
            </div>
          </div>
        )}

        {/* --- PLAYING / VICTORY TABLETOP ARENA --- */}
        {(screen === 'PLAYING' || screen === 'VICTORY') && (
          <>
            {/* Clean 3-Zone Top Bar */}
            <header className="no-print border-b border-[var(--rr-border)] bg-[var(--rr-header-bg)] backdrop-blur-xs">
              <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleExitToHome}
                    aria-label="Back to Home"
                    title="Exit game and return to Home"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--rr-text)] hover:border-[var(--rr-accent)] hover:text-[var(--rr-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Back</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExitToHome}
                    className="hidden sm:inline font-display text-lg font-extrabold tracking-tight text-[var(--rr-text)] hover:text-[var(--rr-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Ribosome Race
                  </button>
                </div>

                <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium text-[var(--rr-text-muted)]">
                  <span className="hidden xl:inline font-mono text-xs text-[var(--rr-text)] whitespace-nowrap tabular-nums">
                    Turn {effectiveTurnNumber} · {stepLabel}
                  </span>

                  {onlineRoom ? (
                    <button
                      type="button"
                      onClick={() => void handleCopyRoomCode()}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--rr-accent)] hover:brightness-110 transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {roomCodeCopied ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {roomCodeCopied ? 'Link Copied' : `Room ${onlineRoom.roomCode}`}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfig((c) => ({ ...c, guidedHints: !c.guidedHints }))}
                      className="inline-flex items-center gap-1 hover:text-[var(--rr-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden md:inline">
                        Hints: {config.guidedHints ? 'On' : 'Off'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setWalkthroughOpen((v) => !v)}
                    title="Toggle Turn Quick Guide"
                    className="inline-flex items-center gap-1 hover:text-[var(--rr-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">Guide</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleMusic}
                    aria-pressed={!musicMuted}
                    aria-label={musicMuted ? 'Turn on background music' : 'Turn off background music'}
                    title={musicMuted ? 'Turn on background music' : 'Turn off background music'}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                      musicMuted
                        ? 'border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
                        : 'border-[var(--rr-accent)]/60 bg-[var(--rr-surface)] text-[var(--rr-text)] hover:brightness-110'
                    }`}
                  >
                    <Music
                      className={`h-3.5 w-3.5 ${musicMuted ? 'opacity-50' : 'text-[var(--rr-accent)]'}`}
                      aria-hidden="true"
                    />
                    <span>Music: {musicMuted ? 'Off' : 'On'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={toggleSound}
                    aria-pressed={!soundMuted}
                    aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                    title={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                      soundMuted
                        ? 'border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] text-[var(--rr-text-muted)] hover:text-[var(--rr-text)]'
                        : 'border-[var(--rr-border)] bg-[var(--rr-surface)] text-[var(--rr-text)] hover:brightness-110'
                    }`}
                  >
                    {soundMuted ? (
                      <VolumeX className="h-3.5 w-3.5 opacity-60" aria-hidden="true" />
                    ) : (
                      <Volume2 className="h-3.5 w-3.5 text-[var(--rr-accent)]" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{soundMuted ? 'SFX: Off' : 'SFX: On'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRulesOpen(true)}
                    className="inline-flex items-center gap-1 hover:text-[var(--rr-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Rules</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPrintableKitOpen(true)}
                    title="Printable Classroom Kit & Q&A"
                    className="hidden sm:inline-flex items-center gap-1 hover:text-[var(--rr-text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline">Kit</span>
                  </button>
                </nav>

                <div className="flex items-center gap-2 shrink-0">
                  <ThemeSwitcher theme={theme} onChange={handleChangeTheme} compact />
                  {isOnlineSession ? (
                    <button
                      type="button"
                      onClick={handleLeaveOnlineRoom}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--rr-text)] hover:brightness-110 transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Leave</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startNewGame(config)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--rr-text)] hover:brightness-110 transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">New Game</span>
                    </button>
                  )}
                </div>
              </div>
            </header>

            {/* Floating Non-Blocking "Your Turn!" Flash Banner & Online Reaction Toast */}
            <div className="pointer-events-none fixed top-20 inset-x-0 z-40 flex flex-col items-center gap-2 px-4 no-print">
              <AnimatePresence>
                {turnBannerText && (
                  <motion.div
                    key="your-turn-banner"
                    initial={{ opacity: 0, y: -14, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.96 }}
                    transition={{ duration: 0.22 }}
                    className="rounded-xl bg-[var(--rr-accent)] text-[var(--rr-accent-text)] px-5 py-2 shadow-2xl font-display text-sm font-extrabold tracking-tight"
                  >
                    {turnBannerText}
                  </motion.div>
                )}

                {activeReactionToast && (
                  <motion.div
                    key={`reaction-${activeReactionToast.id}`}
                    initial={{ opacity: 0, y: -10, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-xl border border-[var(--rr-board-border)] bg-[var(--rr-board-bg)] text-[var(--rr-board-text)] px-4 py-2 shadow-xl text-xs font-semibold flex items-center gap-2"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                    <span className="font-bold">{activeReactionToast.playerName}:</span>
                    <span>&ldquo;{activeReactionToast.text}&rdquo;</span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Tabletop Arena Grid */}
            <main className="no-print mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-1 gap-5 px-4 py-4 sm:px-6 lg:grid-cols-12">
              {/* LEFT / MAIN PLAY COLUMN (8 cols on desktop) */}
              <div className="flex flex-col gap-4 lg:col-span-8">
                {/* 1-Minute Interactive First-Turn Walkthrough */}
                <AnimatePresence>
                  {walkthroughOpen && isForegroundActing && foregroundPlayer && screen === 'PLAYING' && (
                    <GuidedWalkthrough
                      turnPhase={effectiveTurnPhase}
                      expectedDna={expectedDnaForGuide}
                      pendingCodonBases={pendingCodonBases}
                      handCount={foregroundPlayer.hand.length}
                      basePlayedThisTurn={effectiveBasePlayedThisTurn}
                      onDismiss={() => setWalkthroughOpen(false)}
                    />
                  )}
                </AnimatePresence>

                {/* Opponents seated across top of table */}
                <OpponentTray
                  opponents={opponents}
                  activePlayerId={activePlayer?.id ?? ''}
                />

                {/* Center Table Zone: Draw Deck + Discard Pile + Live Tabletop Feedback */}
                <section
                  aria-label="Center Deck and Turn Status"
                  className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 sm:grid-cols-12"
                >
                  {/* Draw Pile + Discard Pile */}
                  <div className="flex items-center justify-center gap-5 sm:col-span-5 sm:justify-start">
                    {/* Draw Pile Button */}
                    <div className="flex flex-col items-center">
                      <button
                        type="button"
                        data-sfx="custom"
                        disabled={!isForegroundActing || effectiveTurnPhase !== 'START_TURN'}
                        onClick={handleDrawCard}
                        aria-label={`Draw 1 mRNA card (${effectiveDrawCount} cards remaining)`}
                        className={`group relative rounded-xl transition-transform duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[var(--rr-accent)] ${
                          isForegroundActing && effectiveTurnPhase === 'START_TURN'
                            ? 'cursor-pointer hover:-translate-y-1.5 ring-3 ring-[var(--rr-accent)] shadow-[0_10px_24px_rgba(0,0,0,0.28)]'
                            : 'cursor-default opacity-90'
                        }`}
                      >
                        {effectiveDrawCount > 2 && (
                          <div
                            aria-hidden="true"
                            className="absolute -right-1 -bottom-1 h-full w-full rounded-xl border border-[#C8A962]/30 bg-[#082425]"
                          />
                        )}
                        <div className="relative">
                          <MrnaCardBack size="md" />
                          {isForegroundActing && effectiveTurnPhase === 'START_TURN' && (
                            <div className="absolute inset-x-1.5 bottom-2 rounded-md bg-[var(--rr-accent)] px-1.5 py-1 text-center font-sans text-[11px] font-extrabold text-[var(--rr-accent-text)] shadow">
                              Draw 1
                            </div>
                          )}
                        </div>
                      </button>
                      <span className="mt-1.5 font-mono text-[11px] font-semibold text-[var(--rr-text-muted)] tabular-nums">
                        Draw Deck · {effectiveDrawCount}
                      </span>
                    </div>

                    {/* Face-up Discard Pile with smooth transition */}
                    <div className="flex flex-col items-center">
                      <AnimatePresence mode="wait">
                        {effectiveTopDiscard ? (
                          <motion.div
                            key={effectiveTopDiscard.id}
                            initial={{ opacity: 0, scale: 0.88, y: -8 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            transition={{ duration: 0.18 }}
                          >
                            <MrnaCard card={effectiveTopDiscard} size="md" disabled />
                          </motion.div>
                        ) : (
                          <div
                            key="empty-discard"
                            className="flex h-36 w-24 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] text-center px-2"
                          >
                            <span className="font-mono text-[11px] font-semibold text-[var(--rr-text-muted)]">
                              Discard
                            </span>
                            <span className="mt-1 text-[10px] text-[var(--rr-text-muted)] opacity-75">
                              Empty
                            </span>
                          </div>
                        )}
                      </AnimatePresence>
                      <span className="mt-1.5 font-mono text-[11px] font-semibold text-[var(--rr-text-muted)] tabular-nums">
                        Discard · {effectiveDiscardCount}
                      </span>
                    </div>
                  </div>

                  {/* Dynamic Turn Guidance & Feedback Banner */}
                  <div className="flex flex-col justify-between gap-3 sm:col-span-7">
                    {effectiveFeedback && (
                      <div
                        role="status"
                        aria-live="polite"
                        className={`rounded-xl border px-4 py-3 ${
                          effectiveFeedback.tone === 'success'
                            ? 'border-[#16A34A]/45 bg-[#123A2F] text-[#ECFDF5]'
                            : effectiveFeedback.tone === 'warning'
                              ? 'border-[#F59E0B]/55 bg-[#3A2711] text-[#FEF3C7]'
                              : effectiveFeedback.tone === 'mutation'
                                ? 'border-[#C084FC]/50 bg-[#2B173D] text-[#FAF5FF]'
                                : 'border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] text-[var(--rr-text)]'
                        }`}
                      >
                        <div className="font-display text-sm font-bold leading-snug">
                          {effectiveFeedback.title}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed opacity-90">
                          {effectiveFeedback.detail}
                        </p>
                      </div>
                    )}

                    {/* Contextual Turn Action Controls + Countdown Timer */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {remainingTimerSeconds !== null && (
                        <span
                          className={`inline-flex items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                            remainingTimerSeconds <= 10
                              ? 'text-rose-500'
                              : 'text-[var(--rr-accent)]'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          00:{String(remainingTimerSeconds).padStart(2, '0')}
                        </span>
                      )}

                      {isForegroundActing && effectiveTurnPhase === 'START_TURN' && (
                        <>
                          <button
                            type="button"
                            data-sfx="custom"
                            onClick={handleDrawCard}
                            className="inline-flex items-center gap-2 rounded-xl bg-[var(--rr-accent)] px-4 py-2.5 text-xs sm:text-sm font-bold text-[var(--rr-accent-text)] hover:bg-[var(--rr-accent-hover)] transition-colors whitespace-nowrap cursor-pointer"
                          >
                            Draw 1 Card
                          </button>
                          <button
                            type="button"
                            data-sfx="custom"
                            disabled={!foregroundPlayer || foregroundPlayer.hand.length === 0}
                            onClick={handleMulligan}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--rr-text)] hover:brightness-110 disabled:opacity-40 transition whitespace-nowrap cursor-pointer"
                          >
                            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                            Mulligan (Swap Hand)
                          </button>
                        </>
                      )}

                      {isForegroundActing &&
                        effectiveTurnPhase === 'PLAY_PHASE' &&
                        foregroundPlayer && (
                          <>
                            <button
                              type="button"
                              onClick={handleEndTurnClick}
                              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                foregroundPlayer.hand.length > 3
                                  ? 'bg-[#D97706] text-white hover:bg-[#B45309]'
                                  : 'bg-[#16A34A] text-white hover:bg-[#15803D]'
                              }`}
                            >
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                              {foregroundPlayer.hand.length > 3
                                ? 'Discard 1 Card to End Turn'
                                : 'End Turn'}
                            </button>
                            <span className="font-mono text-xs text-[var(--rr-text-muted)] tabular-nums">
                              Played {effectiveBasePlayedThisTurn}/3 bases · Hand{' '}
                              {foregroundPlayer.hand.length}/3 max
                            </span>
                          </>
                        )}

                      {isForegroundActing && effectiveTurnPhase === 'DISCARD_PHASE' && (
                        <>
                          <span className="text-xs font-semibold text-[var(--rr-accent)]">
                            Click any card in your hand below to discard it.
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              if (onlineRoom) {
                                setOnlineDiscardPicking(false);
                              } else {
                                setTurnPhase('PLAY_PHASE');
                              }
                              pushBanner(
                                'info',
                                'Returned to Play Step',
                                'Play a matching mRNA card, use an Action card, or discard 1 card to finish your turn.',
                              );
                            }}
                            className="rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--rr-text)] hover:brightness-110 whitespace-nowrap cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      )}

                      {isForegroundActing && effectiveTurnPhase === 'READY_TO_SHOUT' && (
                        <button
                          type="button"
                          data-sfx="custom"
                          onClick={handleShoutProtein}
                          className="inline-flex items-center gap-2 rounded-xl bg-[var(--rr-accent)] px-6 py-3 text-base font-extrabold text-[var(--rr-accent-text)] shadow-lg hover:bg-[var(--rr-accent-hover)] transition-transform hover:scale-[1.02] whitespace-nowrap cursor-pointer"
                        >
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                          SHOUT &ldquo;PROTEIN!&rdquo;
                        </button>
                      )}

                      {!isForegroundActing && activePlayer && (
                        <span className="font-mono text-xs text-[var(--rr-text-muted)]">
                          Waiting for {activePlayer.name}…
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                {/* Foreground Player's DNA Template Strip */}
                {foregroundPlayer && (
                  <DnaStripBoard
                    player={foregroundPlayer}
                    isActiveTurn={isForegroundActing}
                    guidedHints={effectiveGuidedHints}
                    canPlaceCardNow={effectiveTurnPhase === 'PLAY_PHASE'}
                    onPromptDecode={() => {
                      pushBanner(
                        'info',
                        'Translate on the Mini Decoder Menu',
                        'Click the Amino Acid row on the right that matches your completed 3-letter mRNA codon.',
                      );
                    }}
                  />
                )}

                {/* Foreground Player's Polypeptide Bead String + Animated Hand */}
                {foregroundPlayer && (
                  <section
                    aria-label={`${foregroundPlayer.name} Polypeptide String and Hand`}
                    className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4 sm:p-5 shadow-[0_14px_30px_rgba(0,0,0,0.22)]"
                  >
                    {/* Header: Player Name + Polypeptide String */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--rr-border)] pb-4">
                      <div>
                        <div className="flex items-baseline gap-2.5">
                          <h2 className="font-display text-lg font-bold text-[var(--rr-text)]">
                            {foregroundPlayer.name}
                          </h2>
                          <span className="font-mono text-xs font-semibold text-[var(--rr-accent)]">
                            {isForegroundActing ? 'Your Turn' : 'Waiting'}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--rr-text-muted)] tabular-nums">
                          Polypeptide Chain · {foregroundPlayer.beads.length}/
                          {foregroundPlayer.strip.codons.length} Amino Acid Beads ·{' '}
                          {foregroundPlayer.hand.length} card
                          {foregroundPlayer.hand.length === 1 ? '' : 's'} in hand
                        </p>
                      </div>

                      <PolypeptideString
                        beads={foregroundPlayer.beads}
                        totalSlots={foregroundPlayer.strip.codons.length}
                        highlightNextSlot={
                          isForegroundActing && effectiveTurnPhase === 'DECODE_CODON'
                        }
                      />
                    </div>

                    {/* Player Hand with Motion enter/exit */}
                    <div className="mt-4">
                      <div className="mb-2.5 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--rr-text)]">
                          Your mRNA Hand
                          {isForegroundActing &&
                            effectiveTurnPhase === 'PLAY_PHASE' &&
                            ' — Click a matching card to transcribe'}
                          {isForegroundActing &&
                            effectiveTurnPhase === 'DISCARD_PHASE' &&
                            ' — Click 1 card to discard'}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--rr-text-muted)] tabular-nums">
                          Max 3 cards at end of turn
                        </span>
                      </div>

                      {foregroundPlayer.hand.length === 0 ? (
                        <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] text-xs text-[var(--rr-text-muted)]">
                          Hand empty — click End Turn to continue; draw a card on your next turn.
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-end justify-center gap-3 sm:gap-4 pt-2 pb-1">
                          <AnimatePresence mode="popLayout">
                            {foregroundPlayer.hand.map((card) => {
                              const isHighlighted =
                                effectiveGuidedHints && matchingCardIds.has(card.id);
                              const isDiscard =
                                isForegroundActing && effectiveTurnPhase === 'DISCARD_PHASE';
                              const isClickable =
                                isForegroundActing &&
                                (effectiveTurnPhase === 'PLAY_PHASE' ||
                                  effectiveTurnPhase === 'DISCARD_PHASE' ||
                                  effectiveTurnPhase === 'START_TURN' ||
                                  effectiveTurnPhase === 'DECODE_CODON');

                              return (
                                <motion.div
                                  key={card.id}
                                  layout
                                  initial={{ opacity: 0, y: 24, scale: 0.88 }}
                                  animate={{ opacity: 1, y: 0, scale: 1 }}
                                  exit={{ opacity: 0, y: -22, scale: 0.84 }}
                                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                                >
                                  <MrnaCard
                                    card={card}
                                    onClick={isClickable ? () => handleCardClick(card) : undefined}
                                    disabled={!isForegroundActing}
                                    highlightMatch={isHighlighted}
                                    isDiscardMode={isDiscard}
                                    isShaking={shakingCardId === card.id}
                                    showPairHint={effectiveGuidedHints}
                                  />
                                </motion.div>
                              );
                            })}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>
                  </section>
                )}
              </div>

              {/* RIGHT SIDEBAR: MINI DECODER MENU + ONLINE REACTIONS + TABLE ACTIVITY */}
              <div className="flex flex-col gap-4 lg:col-span-4">
                <DecoderMenu
                  pendingCodonBases={isForegroundActing ? pendingCodonBases : null}
                  onSelectAminoAcid={handleSelectDecoderEntry}
                  wrongCodonId={wrongCodonId}
                  difficulty={effectiveDifficulty}
                />

                {/* Online Quick Table Reactions */}
                {isOnlineSession && (
                  <section
                    aria-label="Quick Table Reactions"
                    className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4"
                  >
                    <div className="flex items-baseline justify-between border-b border-[var(--rr-border)] pb-2 mb-2.5">
                      <h2 className="font-display text-sm font-bold text-[var(--rr-text)]">
                        Table Reactions
                      </h2>
                      <span className="font-mono text-[11px] text-[var(--rr-text-muted)]">
                        Online Room
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {TABLE_REACTIONS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSendReaction(item.id)}
                          disabled={Date.now() < reactionCooldownUntil}
                          className="rounded-lg border border-[var(--rr-border)] bg-[var(--rr-surface-subtle)] px-2.5 py-2 text-xs font-semibold text-[var(--rr-text)] hover:brightness-110 disabled:opacity-50 transition whitespace-nowrap cursor-pointer"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </section>
                )}

                {/* Recent Table Moves */}
                <section
                  aria-label="Recent Table Moves"
                  className="rounded-2xl border border-[var(--rr-border)] bg-[var(--rr-surface)] p-4"
                >
                  <div className="flex items-baseline justify-between border-b border-[var(--rr-border)] pb-2">
                    <h2 className="font-display text-sm font-bold text-[var(--rr-text)]">
                      Table Activity
                    </h2>
                    <span className="font-mono text-[11px] text-[var(--rr-text-muted)] tabular-nums">
                      {onlineRoom ? `Room ${onlineRoom.roomCode} · ` : ''}Turn {effectiveTurnNumber}
                    </span>
                  </div>
                  <ul className="mt-2.5 space-y-2 text-xs">
                    {effectiveTurnLog.map((entry) => (
                      <li
                        key={entry.id}
                        className="flex items-baseline justify-between gap-2 text-[var(--rr-text-muted)]"
                      >
                        <span className="leading-snug">
                          <strong className="font-semibold text-[var(--rr-text)]">
                            {entry.playerName}:
                          </strong>{' '}
                          {entry.message}
                        </span>
                        <span className="font-mono text-[10px] opacity-75 shrink-0 tabular-nums">
                          T{entry.turnNumber}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </main>
          </>
        )}
      </div>

      {/* Shared Modals */}
      <RulesModal
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        onOpenPrintableKit={() => setPrintableKitOpen(true)}
      />

      <PrintableKitModal
        isOpen={printableKitOpen}
        onClose={() => setPrintableKitOpen(false)}
      />

      <DownloadPackageModal
        isOpen={downloadModalOpen}
        onClose={() => setDownloadModalOpen(false)}
      />

      {foregroundPlayer && (
        <MutationModal
          mutationCard={activeMutationCard}
          activePlayer={foregroundPlayer}
          opponents={opponents}
          onCancel={() => setActiveMutationCard(null)}
          onConfirmFrameshift={(targetId) => {
            if (activeMutationCard) {
              applyFrameshift(activeMutationCard, targetId);
            }
          }}
          onConfirmPointMutation={(targetId, giveCardId) => {
            if (activeMutationCard) {
              applyPointMutation(activeMutationCard, targetId, giveCardId);
            }
          }}
        />
      )}

      {screen === 'VICTORY' && winner && (
        <VictoryModal
          winner={winner}
          players={effectivePlayers}
          turnNumber={effectiveTurnNumber}
          onPlayAgain={() => startNewGame(config)}
          onBackToHome={handleExitToHome}
          canPlayAgain={!isOnlineSession || isOnlineHost}
          backLabel="Back to Home"
        />
      )}
    </div>
  );
}
