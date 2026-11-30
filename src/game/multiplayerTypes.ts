import type {
  AminoAcidId,
  DifficultyMode,
  DnaStripDefinition,
  FeedbackBanner,
  GameCard,
  Player,
  PlayerStats,
  ReactionId,
  TableReactionEvent,
  TurnLogEntry,
  TurnPhase,
  TurnTimerOption,
} from './types.ts';

export type SoundHint =
  | 'draw'
  | 'discard'
  | 'place'
  | 'bead'
  | 'mutation'
  | 'repair'
  | 'mulligan'
  | 'error'
  | 'victory';

export interface OnlinePlayerSummary {
  id: string;
  name: string;
  isBot: boolean;
  isHost: boolean;
  connected: boolean;
  strip: DnaStripDefinition | null;
  handCount: number;
  /** Only populated for the viewing player; opponents receive an empty array. */
  hand: GameCard[];
  placedMrna: Player['placedMrna'];
  beads: AminoAcidId[];
  stats: PlayerStats;
}

export interface OnlineRoomSettings {
  difficulty: DifficultyMode;
  includeMutations: boolean;
  guidedHints: boolean;
  turnTimerSeconds: TurnTimerOption;
}

export interface OnlineRoomSnapshot {
  roomCode: string;
  status: 'LOBBY' | 'PLAYING' | 'VICTORY';
  hostPlayerId: string;
  selfPlayerId: string;
  settings: OnlineRoomSettings;
  players: OnlinePlayerSummary[];
  currentPlayerIndex: number;
  turnNumber: number;
  turnPhase: TurnPhase;
  basePlayedThisTurn: number;
  turnDeadlineMs: number | null;
  drawPileCount: number;
  discardPileCount: number;
  topDiscard: GameCard | null;
  winnerId: string | null;
  feedback: FeedbackBanner | null;
  turnLog: TurnLogEntry[];
}

export type ClientWsMessage =
  | {
      type: 'CREATE_ROOM';
      playerName: string;
      settings: OnlineRoomSettings;
    }
  | {
      type: 'JOIN_ROOM';
      roomCode: string;
      playerName: string;
    }
  | {
      type: 'RECONNECT_ROOM';
      roomCode: string;
      playerId: string;
      reconnectToken: string;
    }
  | {
      type: 'UPDATE_SETTINGS';
      settings: OnlineRoomSettings;
    }
  | {
      type: 'ADD_BOT';
    }
  | {
      type: 'REMOVE_BOT';
      botId: string;
    }
  | {
      type: 'START_GAME';
    }
  | {
      type: 'DRAW_CARD';
    }
  | {
      type: 'MULLIGAN';
    }
  | {
      type: 'PLAY_BASE';
      cardId: string;
    }
  | {
      type: 'DECODE_CODON';
      aminoAcidId: AminoAcidId;
    }
  | {
      type: 'PLAY_FRAMESHIFT';
      cardId: string;
      targetPlayerId: string;
    }
  | {
      type: 'PLAY_POINT_MUTATION';
      cardId: string;
      targetPlayerId: string;
      giveCardId: string | null;
    }
  | {
      type: 'PLAY_REPAIR_ENZYME';
      cardId: string;
    }
  | {
      type: 'SEND_REACTION';
      reactionId: ReactionId;
    }
  | {
      type: 'END_TURN';
    }
  | {
      type: 'DISCARD_CARD';
      cardId: string;
    }
  | {
      type: 'SHOUT_PROTEIN';
    }
  | {
      type: 'REMATCH';
    }
  | {
      type: 'LEAVE_ROOM';
    }
  | {
      type: 'PING';
    };

export type ServerWsMessage =
  | {
      type: 'ROOM_JOINED';
      roomCode: string;
      playerId: string;
      reconnectToken: string;
      state: OnlineRoomSnapshot;
    }
  | {
      type: 'ROOM_STATE';
      state: OnlineRoomSnapshot;
      soundHint?: SoundHint;
    }
  | {
      type: 'REACTION';
      reaction: TableReactionEvent;
    }
  | {
      type: 'ACTION_REJECTED';
      reason: string;
      detail: string;
      shakeCardId?: string;
      wrongCodonId?: string;
    }
  | {
      type: 'ERROR';
      message: string;
    }
  | {
      type: 'PONG';
    };
