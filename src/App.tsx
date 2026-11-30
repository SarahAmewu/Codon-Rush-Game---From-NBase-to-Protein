import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Lightbulb,
  LogOut,
  Music,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DecoderMenu } from './components/DecoderMenu';
import { DnaStripBoard } from './components/DnaStripBoard';
import { MrnaCard, MrnaCardBack } from './components/MrnaCard';
import { MutationModal } from './components/MutationModal';
import { OnlineLobby } from './components/OnlineLobby';
import { OpponentTray } from './components/OpponentTray';
import { PolypeptideString } from './components/PolypeptideString';
import { RulesModal } from './components/RulesModal';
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
  buildDeck,
  decodeCodon,
  drawCardsWithReshuffle,
  getCodonBasesAt,
  getExpectedDnaBase,
  getExpectedMrnaBase,
  getMatchingCardIds,
  getUnclaimedCodonIndex,
  getUncompletedCodonCount,
  shuffle,
} from './game/constants';
import type {
  OnlineRoomSettings,
  OnlineRoomSnapshot,
  ServerWsMessage,
} from './game/multiplayerTypes';
import { OnlineRoomClient, type ConnectionStatus } from './game/onlineClient';
import { soundFx } from './game/sound';
import type {
  AppScreen,
  CodonEntry,
  FeedbackBanner,
  GameCard,
  GameConfig,
  MutationCard,
  Player,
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

const INITIAL_INVITE_CODE = readInitialInviteCode();

const DEFAULT_CONFIG: GameConfig = {
  mode: INITIAL_INVITE_CODE ? 'ONLINE' : 'VS_BOTS',
  playerCount: 3,
  includeMutations: true,
  guidedHints: true,
  playerNames: ['You (Ribosome 1)', 'Player 2', 'Player 3', 'Player 4'],
};

function playSoundHint(
  hint?:
    | 'draw'
    | 'discard'
    | 'place'
    | 'bead'
    | 'mutation'
    | 'mulligan'
    | 'error'
    | 'victory',
) {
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

export default function App() {
  const [config, setConfig] = useState<GameConfig>(DEFAULT_CONFIG);
  const [screen, setScreen] = useState<AppScreen>('TITLE_MENU');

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

  // --- ONLINE MULTIPLAYER STATE ---
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomSnapshot | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineBusy, setOnlineBusy] = useState(false);
  const [onlineDiscardPicking, setOnlineDiscardPicking] = useState(false);
  const [roomCodeCopied, setRoomCodeCopied] = useState(false);

  // --- SHARED UI STATE ---
  const [shakingCardId, setShakingCardId] = useState<string | null>(null);
  const [wrongCodonId, setWrongCodonId] = useState<string | null>(null);
  const [activeMutationCard, setActiveMutationCard] = useState<MutationCard | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [feltFailed, setFeltFailed] = useState(false);

  const clientRef = useRef<OnlineRoomClient | null>(null);
  const idCounterRef = useRef(1);
  const nextId = () => {
    idCounterRef.current += 1;
    return idCounterRef.current;
  };

  const isOnlineSession = onlineRoom !== null;

  const pushBanner = useCallback(
    (tone: FeedbackBanner['tone'], title: string, detail: string) => {
      setFeedback({ id: nextId(), tone, title, detail });
    },
    [],
  );

  const pushLog = useCallback((playerName: string, message: string, turn: number) => {
    setTurnLog((prev) => [{ id: nextId(), turnNumber: turn, playerName, message }, ...prev].slice(0, 8));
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

  // Start the slow background game song on the first user gesture & play tactile click on UI buttons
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
          setOnlineRoom(msg.state);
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
  }, [pushBanner]);

  useEffect(() => {
    return () => {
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
          includeMutations: config.includeMutations,
          guidedHints: config.guidedHints,
        },
      });
    },
    [config.guidedHints, config.includeMutations, ensureOnlineClient],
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
    setScreen('TITLE_MENU');

    // Clean ?room= param from URL without reloading
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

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

      const shuffledStrips = shuffle(DNA_STRIPS).slice(0, cfg.playerCount);
      const deck = buildDeck(cfg.includeMutations);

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
      setTurnLog([
        {
          id: nextId(),
          turnNumber: 1,
          playerName: 'Table',
          message: `Dealt 3 mRNA cards each (${deck.length} left in Draw Deck).`,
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
        setScreen('HANDOFF');
      } else if (!nextPlayer.isBot) {
        pushBanner(
          'info',
          `${nextPlayer.name}'s Turn — Step 1: Draw 1 Card`,
          'Draw 1 card from the center deck or spend your turn on a Mulligan.',
        );
      } else {
        pushBanner(
          'info',
          `${nextPlayer.name} is synthesizing...`,
          'Watch the rival ribosome draw, transcribe, and decode codons.',
        );
      }
    },
    [config.mode, currentPlayerIndex, turnNumber, pushBanner],
  );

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
            : 'Frameshift action card'
        : 'no card (deck empty)';
      pushBanner(
        'info',
        `Drew ${drawnLabel}${reshuffleNote}`,
        'Step 2: Play 1–3 matching mRNA cards in left-to-right order, play a Mutation, or finish your turn.',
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

      const completedCodonIdx = getUnclaimedCodonIndex(updatedPlayer);
      pushLog(
        activePlayer.name,
        `Transcribed DNA ${expectedDna} → mRNA ${card.base} (slot ${updatedPlayer.placedMrna.length}/12).`,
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

      pushLog(
        activePlayer.name,
        `Translated ${entry.bases.join('-')} → ${entry.name} (${entry.id}) bead attached (${updatedPlayer.beads.length}/4).`,
        turnNumber,
      );

      if (updatedPlayer.beads.length >= 4) {
        setTurnPhase('READY_TO_SHOUT');
        pushBanner(
          'success',
          `All 4 Amino Acid Beads Linked!`,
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

  // --- STEP 2C: MUTATION ACTION CARDS ---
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
        takenCard.kind === 'BASE' ? `mRNA ${takenCard.base}` : 'a Mutation card';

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
            : 'Frameshift';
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
        const decision = chooseBotPlayCard(activePlayer, players, basePlayedThisTurn);
        if (decision) {
          if (decision.type === 'BASE') {
            playBaseCard(decision.card);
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
    handleMulligan,
    handleDrawCard,
    handleSelectDecoderEntry,
    handleShoutProtein,
    playBaseCard,
    applyFrameshift,
    applyPointMutation,
    advanceToNextTurn,
    handleDiscardCard,
  ]);

  // --- TITLE MENU ---
  if (screen === 'TITLE_MENU') {
    return (
      <>
        <TitleScreen
          config={config}
          onChangeConfig={setConfig}
          onStartGame={() => startNewGame(config)}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          initialJoinCode={INITIAL_INVITE_CODE}
          onlineError={onlineError}
          onlineBusy={onlineBusy}
          musicMuted={musicMuted}
          onToggleMusic={toggleMusic}
          onOpenRules={() => setRulesOpen(true)}
        />
        <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      </>
    );
  }

  // --- ONLINE WAITING ROOM LOBBY ---
  if (screen === 'ONLINE_LOBBY' && onlineRoom) {
    return (
      <OnlineLobby
        room={onlineRoom}
        connectionStatus={connectionStatus}
        errorMessage={onlineError}
        musicMuted={musicMuted}
        onToggleMusic={toggleMusic}
        onUpdateSettings={handleUpdateOnlineSettings}
        onAddBot={handleAddOnlineBot}
        onRemoveBot={handleRemoveOnlineBot}
        onStartMatch={handleStartOnlineMatch}
        onLeaveRoom={handleLeaveOnlineRoom}
      />
    );
  }

  // --- PASS & PLAY PRIVACY HANDOFF ---
  if (screen === 'HANDOFF' && activePlayer) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D2622] px-6 text-center text-[#FAF7F0]">
        <div className="w-full max-w-md rounded-2xl border border-[#D8CBB0]/30 bg-[#12342E] p-8 shadow-2xl">
          <p className="font-mono text-xs font-semibold text-[#F5D27A]">
            Turn {effectiveTurnNumber} · Pass &amp; Play Privacy Curtain
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white">
            Pass to {activePlayer.name}
          </h1>
          <p className="mt-2 text-sm text-[#CBE0D9]">
            {activePlayer.strip.label} · {activePlayer.beads.length}/4 Amino Acid Beads ·{' '}
            {activePlayer.placedMrna.length}/12 DNA bases transcribed
          </p>
          <button
            type="button"
            onClick={() => {
              setScreen('PLAYING');
              pushBanner(
                'info',
                `${activePlayer.name}'s Turn — Step 1: Draw 1 Card`,
                'Draw 1 card from the center deck or choose Mulligan to swap your stuck hand.',
              );
            }}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] px-5 py-3 text-sm font-bold text-[#1E1A08] hover:bg-[#FACC15] transition-colors cursor-pointer"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Reveal {activePlayer.name}&apos;s Hand
          </button>
        </div>
      </div>
    );
  }

  const winner = effectiveWinnerId
    ? effectivePlayers.find((p) => p.id === effectiveWinnerId) ?? null
    : null;

  const isForegroundActing = Boolean(
    isHumanActing && foregroundPlayer && activePlayer && foregroundPlayer.id === activePlayer.id,
  );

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

  return (
    <div className="relative min-h-screen bg-[#0D2622] text-[#F7F4EC]">
      {/* Subtle woven tabletop felt texture layer */}
      {!feltFailed && (
        <div className="pointer-events-none fixed inset-0 z-0 opacity-40" aria-hidden="true">
          <img
            src={ASSETS.feltTexture}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFeltFailed(true)}
            className="h-full w-full object-cover"
          />
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className="border-b border-white/12 bg-[#0A1F1C]/85 backdrop-blur-xs">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-4 py-3 sm:px-6">
            <button
              type="button"
              onClick={() => {
                if (isOnlineSession) {
                  handleLeaveOnlineRoom();
                } else {
                  setScreen('TITLE_MENU');
                }
              }}
              className="font-display text-lg font-extrabold tracking-tight text-[#FAF6EC] hover:text-[#F5D27A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ribosome Race
            </button>

            <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-[#CBE0D9]">
              <span className="hidden md:inline font-mono text-xs text-[#E5E0D4] whitespace-nowrap tabular-nums">
                Turn {effectiveTurnNumber} · {stepLabel}
              </span>

              {onlineRoom ? (
                <button
                  type="button"
                  onClick={() => void handleCopyRoomCode()}
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[#F5D27A] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                  Hints: {config.guidedHints ? 'On' : 'Off'}
                </button>
              )}

              <button
                type="button"
                onClick={toggleMusic}
                aria-label={musicMuted ? 'Turn on background music' : 'Turn off background music'}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Music className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Music: {musicMuted ? 'Off' : 'On'}</span>
              </button>

              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundMuted ? 'Unmute sound effects' : 'Mute sound effects'}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {soundMuted ? (
                  <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{soundMuted ? 'SFX: Off' : 'SFX: On'}</span>
              </button>

              <button
                type="button"
                onClick={() => setRulesOpen(true)}
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                Rules
              </button>
            </nav>

            <div className="shrink-0">
              {isOnlineSession ? (
                <button
                  type="button"
                  onClick={handleLeaveOnlineRoom}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Leave Room
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => startNewGame(config)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F0] hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  New Game
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Tabletop Arena Grid */}
        <main className="mx-auto grid w-full max-w-[1400px] flex-1 grid-cols-1 gap-5 px-4 py-4 sm:px-6 lg:grid-cols-12">
          {/* LEFT / MAIN PLAY COLUMN (8 cols on desktop) */}
          <div className="flex flex-col gap-4 lg:col-span-8">
            {/* Opponents seated across top of table */}
            <OpponentTray
              opponents={opponents}
              activePlayerId={activePlayer?.id ?? ''}
            />

            {/* Center Table Zone: Draw Deck + Discard Pile + Live Tabletop Feedback */}
            <section
              aria-label="Center Deck and Turn Status"
              className="grid grid-cols-1 items-center gap-4 rounded-2xl border border-white/12 bg-[#0D2824]/85 p-4 sm:grid-cols-12"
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
                    className={`group relative rounded-xl transition-transform duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#F5D27A] ${
                      isForegroundActing && effectiveTurnPhase === 'START_TURN'
                        ? 'cursor-pointer hover:-translate-y-1.5 ring-3 ring-[#EAB308] shadow-[0_10px_24px_rgba(234,179,8,0.28)]'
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
                        <div className="absolute inset-x-1.5 bottom-2 rounded-md bg-[#EAB308] px-1.5 py-1 text-center font-sans text-[11px] font-extrabold text-[#1E1A08] shadow">
                          Draw 1
                        </div>
                      )}
                    </div>
                  </button>
                  <span className="mt-1.5 font-mono text-[11px] font-semibold text-[#C9DDD7] tabular-nums">
                    Draw Deck · {effectiveDrawCount}
                  </span>
                </div>

                {/* Face-up Discard Pile */}
                <div className="flex flex-col items-center">
                  {effectiveTopDiscard ? (
                    <MrnaCard card={effectiveTopDiscard} size="md" disabled />
                  ) : (
                    <div className="flex h-36 w-24 flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/20 bg-white/5 text-center px-2">
                      <span className="font-mono text-[11px] font-semibold text-[#9CB5AE]">
                        Discard
                      </span>
                      <span className="mt-1 text-[10px] text-[#7E9891]">Empty</span>
                    </div>
                  )}
                  <span className="mt-1.5 font-mono text-[11px] font-semibold text-[#C9DDD7] tabular-nums">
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
                        ? 'border-[#4ADE80]/35 bg-[#123A2F] text-[#ECFDF5]'
                        : effectiveFeedback.tone === 'warning'
                          ? 'border-[#F59E0B]/45 bg-[#3A2711] text-[#FEF3C7]'
                          : effectiveFeedback.tone === 'mutation'
                            ? 'border-[#C084FC]/45 bg-[#2B173D] text-[#FAF5FF]'
                            : 'border-white/15 bg-[#13362F] text-[#F5F2EA]'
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

                {/* Contextual Turn Action Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {isForegroundActing && effectiveTurnPhase === 'START_TURN' && (
                    <>
                      <button
                        type="button"
                        data-sfx="custom"
                        onClick={handleDrawCard}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#EAB308] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#1E1A08] hover:bg-[#FACC15] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Draw 1 Card
                      </button>
                      <button
                        type="button"
                        data-sfx="custom"
                        disabled={!foregroundPlayer || foregroundPlayer.hand.length === 0}
                        onClick={handleMulligan}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/8 px-3.5 py-2.5 text-xs font-semibold text-[#F5F2EA] hover:bg-white/15 disabled:opacity-40 transition-colors whitespace-nowrap cursor-pointer"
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
                        <span className="font-mono text-xs text-[#B6CCC5] tabular-nums">
                          Played {effectiveBasePlayedThisTurn}/3 bases · Hand{' '}
                          {foregroundPlayer.hand.length}/3 max
                        </span>
                      </>
                    )}

                  {isForegroundActing && effectiveTurnPhase === 'DISCARD_PHASE' && (
                    <>
                      <span className="text-xs font-semibold text-[#FDE68A]">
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
                            'Play a matching mRNA card, use a Mutation, or discard 1 card to finish your turn.',
                          );
                        }}
                        className="rounded-lg border border-white/20 bg-white/8 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15 whitespace-nowrap cursor-pointer"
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
                      className="inline-flex items-center gap-2 rounded-xl bg-[#EAB308] px-6 py-3 text-base font-extrabold text-[#1E1A08] shadow-lg hover:bg-[#FACC15] transition-transform hover:scale-[1.02] whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      SHOUT &ldquo;PROTEIN!&rdquo;
                    </button>
                  )}

                  {!isForegroundActing && activePlayer && (
                    <span className="font-mono text-xs text-[#D7E6E0]">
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

            {/* Foreground Player's Polypeptide Bead String + Hand */}
            {foregroundPlayer && (
              <section
                aria-label={`${foregroundPlayer.name} Polypeptide String and Hand`}
                className="rounded-2xl border border-white/14 bg-[#0B221E]/95 p-4 sm:p-5 shadow-[0_14px_30px_rgba(0,0,0,0.35)]"
              >
                {/* Header: Player Name + Polypeptide String */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <div className="flex items-baseline gap-2.5">
                      <h2 className="font-display text-lg font-bold text-[#FAF7F0]">
                        {foregroundPlayer.name}
                      </h2>
                      <span className="font-mono text-xs font-semibold text-[#F5D27A]">
                        {isForegroundActing ? 'Your Turn' : 'Waiting'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#B7CEC7]">
                      Polypeptide Chain · {foregroundPlayer.beads.length}/4 Amino Acid Beads ·{' '}
                      {foregroundPlayer.hand.length} card
                      {foregroundPlayer.hand.length === 1 ? '' : 's'} in hand
                    </p>
                  </div>

                  <PolypeptideString
                    beads={foregroundPlayer.beads}
                    highlightNextSlot={isForegroundActing && effectiveTurnPhase === 'DECODE_CODON'}
                  />
                </div>

                {/* Player Hand */}
                <div className="mt-4">
                  <div className="mb-2.5 flex items-baseline justify-between gap-2">
                    <span className="text-xs font-semibold text-[#D2E2DC]">
                      Your mRNA Hand
                      {isForegroundActing &&
                        effectiveTurnPhase === 'PLAY_PHASE' &&
                        ' — Click a matching card to transcribe'}
                      {isForegroundActing &&
                        effectiveTurnPhase === 'DISCARD_PHASE' &&
                        ' — Click 1 card to discard'}
                    </span>
                    <span className="font-mono text-[11px] text-[#9EB6AF] tabular-nums">
                      Max 3 cards at end of turn
                    </span>
                  </div>

                  {foregroundPlayer.hand.length === 0 ? (
                    <div className="flex h-36 items-center justify-center rounded-xl border border-dashed border-white/15 bg-white/5 text-xs text-[#A9C0B9]">
                      Hand empty — click End Turn to continue; draw a card on your next turn.
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-end justify-center gap-3 sm:gap-4 pt-2 pb-1">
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
                          <MrnaCard
                            key={card.id}
                            card={card}
                            onClick={isClickable ? () => handleCardClick(card) : undefined}
                            disabled={!isForegroundActing}
                            highlightMatch={isHighlighted}
                            isDiscardMode={isDiscard}
                            isShaking={shakingCardId === card.id}
                            showPairHint={effectiveGuidedHints}
                          />
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* RIGHT SIDEBAR: SHARED MINI DECODER MENU + RECENT TABLE MOVES (4 cols on desktop) */}
          <div className="flex flex-col gap-4 lg:col-span-4">
            <DecoderMenu
              pendingCodonBases={isForegroundActing ? pendingCodonBases : null}
              onSelectAminoAcid={handleSelectDecoderEntry}
              wrongCodonId={wrongCodonId}
            />

            {/* Recent Table Moves (clean compact list) */}
            <section
              aria-label="Recent Table Moves"
              className="rounded-2xl border border-white/12 bg-[#0D2824]/90 p-4"
            >
              <div className="flex items-baseline justify-between border-b border-white/10 pb-2">
                <h2 className="font-display text-sm font-bold text-[#FAF7F0]">Table Activity</h2>
                <span className="font-mono text-[11px] text-[#9BB4AD] tabular-nums">
                  {onlineRoom ? `Room ${onlineRoom.roomCode} · ` : ''}Turn {effectiveTurnNumber}
                </span>
              </div>
              <ul className="mt-2.5 space-y-2 text-xs">
                {effectiveTurnLog.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-baseline justify-between gap-2 text-[#CBE0D9]"
                  >
                    <span className="leading-snug">
                      <strong className="font-semibold text-[#FAF7F0]">{entry.playerName}:</strong>{' '}
                      {entry.message}
                    </span>
                    <span className="font-mono text-[10px] text-[#8DA79F] shrink-0 tabular-nums">
                      T{entry.turnNumber}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </main>
      </div>

      {/* Modals */}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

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
          onBackToSetup={() => {
            if (isOnlineSession) {
              handleLeaveOnlineRoom();
            } else {
              setScreen('TITLE_MENU');
            }
          }}
          canPlayAgain={!isOnlineSession || isOnlineHost}
          backLabel={isOnlineSession ? 'Leave Room' : 'Change Setup'}
        />
      )}
    </div>
  );
}
