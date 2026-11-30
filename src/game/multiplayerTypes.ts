import type {
  AminoAcidId,
  DnaStripDefinition,
  FeedbackBanner,
  GameCard,
  Player,
  TurnLogEntry,
  TurnPhase,
} from './types.ts';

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
}

export interface OnlineRoomSettings {
  includeMutations: boolean;
  guidedHints: boolean;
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
      soundHint?:
        | 'draw'
        | 'discard'
        | 'place'
        | 'bead'
        | 'mutation'
        | 'mulligan'
        | 'error'
        | 'victory';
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
