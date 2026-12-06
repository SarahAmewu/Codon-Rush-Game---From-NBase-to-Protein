export type DnaBase = 'T' | 'A' | 'G' | 'C';
export type MrnaBase = 'A' | 'U' | 'C' | 'G';
export type MutationType = 'POINT_MUTATION' | 'FRAMESHIFT' | 'REPAIR_ENZYME';

export type DifficultyMode = 'STANDARD' | 'CHALLENGE';
export type ThemeId = 'felt' | 'molecular' | 'lab' | 'helix';
export type TurnTimerOption = 0 | 30 | 60;

export type ReactionId = 'nice_decode' | 'almost_done' | 'watch_out' | 'mutation_alert';

export interface TableReactionEvent {
  id: number;
  playerId: string;
  playerName: string;
  reactionId: ReactionId;
  text: string;
}

export interface BaseCard {
  id: string;
  kind: 'BASE';
  base: MrnaBase;
}

export interface MutationCard {
  id: string;
  kind: 'MUTATION';
  mutation: MutationType;
}

export type GameCard = BaseCard | MutationCard;

export type AminoAcidId = 'MET' | 'PRO' | 'VAL' | 'LYS' | 'GLY' | 'ALA' | 'SER' | 'STOP';

export interface CodonEntry {
  codon: string; // e.g. 'AUG'
  bases: [MrnaBase, MrnaBase, MrnaBase];
  id: AminoAcidId;
  name: string;
  roleNote: string;
  beadBg: string;
  beadHighlight: string;
  beadBorder: string;
  beadText: string;
  colorName: string;
  challengeOnly?: boolean;
}

export interface DnaStripDefinition {
  id: number;
  label: string;
  proteinTitle?: string;
  ghanaContext?: string;
  codons: [DnaBase, DnaBase, DnaBase][];
  dnaBases: DnaBase[];
  expectedProtein: AminoAcidId[];
}

export interface PlayerStats {
  baseCorrect: number;
  baseMistakes: number;
  decodeCorrect: number;
  decodeMistakes: number;
}

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  isHost?: boolean;
  connected?: boolean;
  strip: DnaStripDefinition;
  hand: GameCard[];
  handCount?: number;
  placedMrna: BaseCard[]; // length 0..strip.dnaBases.length in left-to-right transcription order
  beads: AminoAcidId[]; // length 0..strip.codons.length, claimed via Mini Decoder Menu
  stats?: PlayerStats;
}

export type AppScreen = 'TITLE_MENU' | 'ONLINE_LOBBY' | 'PLAYING' | 'HANDOFF' | 'VICTORY';

export type TurnPhase =
  | 'START_TURN' // Draw 1 card or take Mulligan
  | 'PLAY_PHASE' // Play 1-3 matching mRNA cards in order, play Mutations/Repair, or proceed to End/Discard
  | 'DECODE_CODON' // Completed a 3-card codon; must decode it on the Mini Decoder Menu to attach bead
  | 'READY_TO_SHOUT' // All beads attached; click "SHOUT PROTEIN!" to win
  | 'DISCARD_PHASE'; // Hand has 4 cards (played nothing); must discard 1 card to end at max 3

export type GameMode = 'VS_BOTS' | 'PASS_AND_PLAY' | 'ONLINE';

export interface GameConfig {
  mode: GameMode;
  playerCount: 2 | 3 | 4;
  difficulty: DifficultyMode;
  includeMutations: boolean;
  guidedHints: boolean;
  turnTimerSeconds: TurnTimerOption;
  showWalkthrough: boolean;
  playerNames: string[];
}

export interface FeedbackBanner {
  id: number;
  tone: 'info' | 'success' | 'warning' | 'mutation';
  title: string;
  detail: string;
}

export interface TurnLogEntry {
  id: number;
  turnNumber: number;
  playerName: string;
  message: string;
}
