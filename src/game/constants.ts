import type {
  AminoAcidId,
  CodonEntry,
  DifficultyMode,
  DnaBase,
  DnaStripDefinition,
  GameCard,
  MrnaBase,
  MutationType,
  Player,
  PlayerStats,
  ReactionId,
  ThemeId,
} from './types.ts';

export const ASSETS = {
  heroTabletop: '/src/assets/images/hero_ribosome_tabletop_1796070916938.jpg',
  cardBack: '/src/assets/images/card_back_mrna_1796070915917.jpg',
  feltTexture: '/src/assets/images/tabletop_lab_felt_1796070919936.jpg',
} as const;

export interface ThemeOption {
  id: ThemeId;
  name: string;
  subtitle: string;
  swatches: [string, string, string];
  isLight: boolean;
}

export const THEMES: ThemeOption[] = [
  {
    id: 'felt',
    name: 'Classic Lab Felt',
    subtitle: 'Deep emerald tabletop & warm cardstock',
    swatches: ['#0D2622', '#EAB308', '#FAF8F2'],
    isLight: false,
  },
  {
    id: 'molecular',
    name: 'Molecular Cell',
    subtitle: 'Cytoplasmic blue, organelles & bioluminescent teal',
    swatches: ['#091529', '#22D3EE', '#E0F2FE'],
    isLight: false,
  },
  {
    id: 'lab',
    name: 'Biochem Bench',
    subtitle: 'Daylight laboratory notebook & cobalt ink',
    swatches: ['#F3F1EB', '#15803D', '#1D4ED8'],
    isLight: true,
  },
  {
    id: 'helix',
    name: 'Midnight Helix',
    subtitle: 'Obsidian slate & antique scientific brass',
    swatches: ['#14161D', '#D4A853', '#F5EFE2'],
    isLight: false,
  },
];

export const TABLE_REACTIONS: { id: ReactionId; label: string }[] = [
  { id: 'nice_decode', label: 'Nice decode!' },
  { id: 'almost_done', label: 'Almost done!' },
  { id: 'watch_out', label: 'Watch out!' },
  { id: 'mutation_alert', label: 'Mutation!' },
];

export const DNA_TO_MRNA: Record<DnaBase, MrnaBase> = {
  T: 'A',
  A: 'U',
  G: 'C',
  C: 'G',
};

export const DNA_BASE_INFO: Record<
  DnaBase,
  { fullName: string; pairsWith: MrnaBase; pairsName: string; badgeBg: string; badgeText: string }
> = {
  T: {
    fullName: 'Thymine',
    pairsWith: 'A',
    pairsName: 'Adenine',
    badgeBg: 'bg-emerald-900/10 border-emerald-800/25',
    badgeText: 'text-emerald-950',
  },
  A: {
    fullName: 'Adenine',
    pairsWith: 'U',
    pairsName: 'Uracil',
    badgeBg: 'bg-amber-900/10 border-amber-800/25',
    badgeText: 'text-amber-950',
  },
  G: {
    fullName: 'Guanine',
    pairsWith: 'C',
    pairsName: 'Cytosine',
    badgeBg: 'bg-blue-900/10 border-blue-800/25',
    badgeText: 'text-blue-950',
  },
  C: {
    fullName: 'Cytosine',
    pairsWith: 'G',
    pairsName: 'Guanine',
    badgeBg: 'bg-rose-900/10 border-rose-800/25',
    badgeText: 'text-rose-950',
  },
};

export const MRNA_CARD_STYLE: Record<
  MrnaBase,
  {
    name: string;
    dnaMatch: DnaBase;
    bonds: string;
    cardBg: string;
    cardBorder: string;
    accentBg: string;
    accentText: string;
    pillText: string;
  }
> = {
  A: {
    name: 'Adenine',
    dnaMatch: 'T',
    bonds: '2 H-bonds · Purine',
    cardBg: 'bg-[#166534]',
    cardBorder: 'border-[#14532D]',
    accentBg: 'bg-[#ECFDF5]',
    accentText: 'text-[#14532D]',
    pillText: 'Pairs with DNA T',
  },
  U: {
    name: 'Uracil',
    dnaMatch: 'A',
    bonds: '2 H-bonds · RNA only',
    cardBg: 'bg-[#C2410C]',
    cardBorder: 'border-[#9A3412]',
    accentBg: 'bg-[#FFF7ED]',
    accentText: 'text-[#9A3412]',
    pillText: 'Pairs with DNA A',
  },
  C: {
    name: 'Cytosine',
    dnaMatch: 'G',
    bonds: '3 H-bonds · Pyrimidine',
    cardBg: 'bg-[#1D4ED8]',
    cardBorder: 'border-[#1E3A8A]',
    accentBg: 'bg-[#EFF6FF]',
    accentText: 'text-[#1E3A8A]',
    pillText: 'Pairs with DNA G',
  },
  G: {
    name: 'Guanine',
    dnaMatch: 'C',
    bonds: '3 H-bonds · Purine',
    cardBg: 'bg-[#BE123C]',
    cardBorder: 'border-[#881337]',
    accentBg: 'bg-[#FFF1F2]',
    accentText: 'text-[#881337]',
    pillText: 'Pairs with DNA C',
  },
};

export const MUTATION_INFO: Record<
  MutationType,
  {
    title: string;
    shortTitle: string;
    description: string;
    biologyNote: string;
    cardBg: string;
    cardBorder: string;
    accentBg: string;
    accentText: string;
  }
> = {
  POINT_MUTATION: {
    title: 'Point Mutation',
    shortTitle: 'Point Swap',
    description: 'Swap 1 card from your hand with 1 hidden card from an opponent.',
    biologyNote:
      'A single-base substitution changes one letter—just like the beta-globin point mutation behind Sickle Cell in Ghana.',
    cardBg: 'bg-[#6B21A8]',
    cardBorder: 'border-[#581C87]',
    accentBg: 'bg-[#FAF5FF]',
    accentText: 'text-[#581C87]',
  },
  FRAMESHIFT: {
    title: 'Frameshift',
    shortTitle: 'Frameshift',
    description: 'Force an opponent to discard all mRNA cards on an uncompleted codon.',
    biologyNote: 'An insertion or deletion shifts the 3-base reading frame downstream.',
    cardBg: 'bg-[#334155]',
    cardBorder: 'border-[#1E293B]',
    accentBg: 'bg-[#F8FAFC]',
    accentText: 'text-[#1E293B]',
  },
  REPAIR_ENZYME: {
    title: 'Proofread Enzyme',
    shortTitle: 'Proofread',
    description:
      'Auto-blocks an incoming Mutation while held, or play on your turn to recover the latest mRNA base from Discard.',
    biologyNote:
      'Cellular proofreading and repair enzymes detect and correct copying errors before mutations become permanent.',
    cardBg: 'bg-[#0F766E]',
    cardBorder: 'border-[#115E59]',
    accentBg: 'bg-[#F0FDFA]',
    accentText: 'text-[#115E59]',
  },
};

export const ALL_CODONS: CodonEntry[] = [
  {
    codon: 'AUG',
    bases: ['A', 'U', 'G'],
    id: 'MET',
    name: 'Methionine',
    roleNote: 'Start Codon',
    beadBg: '#16A34A',
    beadHighlight: '#4ADE80',
    beadBorder: '#14532D',
    beadText: '#FFFFFF',
    colorName: 'Green',
  },
  {
    codon: 'CCU',
    bases: ['C', 'C', 'U'],
    id: 'PRO',
    name: 'Proline',
    roleNote: 'Ring-Structure AA',
    beadBg: '#2563EB',
    beadHighlight: '#60A5FA',
    beadBorder: '#1E3A8A',
    beadText: '#FFFFFF',
    colorName: 'Blue',
  },
  {
    codon: 'GUA',
    bases: ['G', 'U', 'A'],
    id: 'VAL',
    name: 'Valine',
    roleNote: 'Hydrophobic AA',
    beadBg: '#EAB308',
    beadHighlight: '#FEF08A',
    beadBorder: '#854D0E',
    beadText: '#422006',
    colorName: 'Yellow',
  },
  {
    codon: 'AAA',
    bases: ['A', 'A', 'A'],
    id: 'LYS',
    name: 'Lysine',
    roleNote: 'Positively Charged AA',
    beadBg: '#9333EA',
    beadHighlight: '#C084FC',
    beadBorder: '#581C87',
    beadText: '#FFFFFF',
    colorName: 'Purple',
  },
  {
    codon: 'GGC',
    bases: ['G', 'G', 'C'],
    id: 'GLY',
    name: 'Glycine',
    roleNote: 'Flexible Small AA',
    beadBg: '#0D9488',
    beadHighlight: '#5EEAD4',
    beadBorder: '#115E59',
    beadText: '#FFFFFF',
    colorName: 'Teal',
    challengeOnly: true,
  },
  {
    codon: 'GCA',
    bases: ['G', 'C', 'A'],
    id: 'ALA',
    name: 'Alanine',
    roleNote: 'Nonpolar Core AA',
    beadBg: '#EA580C',
    beadHighlight: '#FDBA74',
    beadBorder: '#7C2D12',
    beadText: '#FFFFFF',
    colorName: 'Orange',
    challengeOnly: true,
  },
  {
    codon: 'UCA',
    bases: ['U', 'C', 'A'],
    id: 'SER',
    name: 'Serine',
    roleNote: 'Polar Hydroxyl AA',
    beadBg: '#DB2777',
    beadHighlight: '#F9A8D4',
    beadBorder: '#831843',
    beadText: '#FFFFFF',
    colorName: 'Rose',
    challengeOnly: true,
  },
  {
    codon: 'UAA',
    bases: ['U', 'A', 'A'],
    id: 'STOP',
    name: 'Stop Codon',
    roleNote: 'Releases Protein',
    beadBg: '#DC2626',
    beadHighlight: '#F87171',
    beadBorder: '#7F1D1D',
    beadText: '#FFFFFF',
    colorName: 'Red',
  },
];

export const CODON_MENU: CodonEntry[] = ALL_CODONS.filter((c) => !c.challengeOnly);

export function getCodonMenuForDifficulty(difficulty: DifficultyMode): CodonEntry[] {
  return difficulty === 'CHALLENGE' ? ALL_CODONS : CODON_MENU;
}

export const CODON_BY_ID: Record<AminoAcidId, CodonEntry> = ALL_CODONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AminoAcidId, CodonEntry>,
);

export const CODON_BY_SEQUENCE: Record<string, CodonEntry> = ALL_CODONS.reduce(
  (acc, item) => {
    acc[item.codon] = item;
    return acc;
  },
  {} as Record<string, CodonEntry>,
);

export const DNA_STRIPS: DnaStripDefinition[] = [
  {
    id: 1,
    label: 'Strip 1 · Healthy Hemoglobin',
    proteinTitle: 'Healthy Hemoglobin (HbA)',
    ghanaContext:
      'Carries oxygen in red blood cells. In Ghana, Sickle Cell happens from a single Point Mutation in this gene!',
    codons: [
      ['T', 'A', 'C'],
      ['G', 'G', 'A'],
      ['C', 'A', 'T'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'G', 'G', 'A', 'C', 'A', 'T', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'PRO', 'VAL', 'STOP'],
  },
  {
    id: 2,
    label: 'Strip 2 · Pawpaw Papain',
    proteinTitle: 'Pawpaw Papain Enzyme',
    ghanaContext:
      'Natural enzyme found in Ghanaian pawpaw fruit that tenderizes meat and helps digest proteins.',
    codons: [
      ['T', 'A', 'C'],
      ['C', 'A', 'T'],
      ['T', 'T', 'T'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'C', 'A', 'T', 'T', 'T', 'T', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'VAL', 'LYS', 'STOP'],
  },
  {
    id: 3,
    label: 'Strip 3 · Growth & Muscle',
    proteinTitle: 'Muscle Growth Protein',
    ghanaContext:
      'Built from amino acids like Lysine found in everyday Ghanaian meals such as waakye, beans, and fish.',
    codons: [
      ['T', 'A', 'C'],
      ['T', 'T', 'T'],
      ['G', 'G', 'A'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'T', 'T', 'T', 'G', 'G', 'A', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'LYS', 'PRO', 'STOP'],
  },
  {
    id: 4,
    label: 'Strip 4 · Collagen Repair',
    proteinTitle: 'Collagen Skin & Joint Fiber',
    ghanaContext:
      'Proline-rich structural protein that heals cuts and keeps skin, bones, and joints strong.',
    codons: [
      ['T', 'A', 'C'],
      ['G', 'G', 'A'],
      ['G', 'G', 'A'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'G', 'G', 'A', 'G', 'G', 'A', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'PRO', 'PRO', 'STOP'],
  },
];

export const CHALLENGE_DNA_STRIPS: DnaStripDefinition[] = [
  {
    id: 101,
    label: 'SHS Strip A · Hemoglobin Beta',
    proteinTitle: 'Hemoglobin Beta-Chain (SHS)',
    ghanaContext:
      'Models the oxygen-carrying beta-globin protein studied in Ghanaian Sickle Cell screening clinics.',
    codons: [
      ['T', 'A', 'C'],
      ['G', 'G', 'A'],
      ['C', 'C', 'G'],
      ['C', 'G', 'T'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'G', 'G', 'A', 'C', 'C', 'G', 'C', 'G', 'T', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'PRO', 'GLY', 'ALA', 'STOP'],
  },
  {
    id: 102,
    label: 'SHS Strip B · Papain Active Site',
    proteinTitle: 'Pawpaw Papain Active Site (SHS)',
    ghanaContext:
      'Protease enzyme from Ghanaian pawpaw latex used in food biochemistry and wound-care research.',
    codons: [
      ['T', 'A', 'C'],
      ['C', 'A', 'T'],
      ['A', 'G', 'T'],
      ['C', 'C', 'G'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'C', 'A', 'T', 'A', 'G', 'T', 'C', 'C', 'G', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'VAL', 'SER', 'GLY', 'STOP'],
  },
  {
    id: 103,
    label: 'SHS Strip C · Immune Antibody',
    proteinTitle: 'Antimalarial Antibody (SHS)',
    ghanaContext:
      'Protective immune protein researched in Ghana to defend red blood cells against malaria parasites.',
    codons: [
      ['T', 'A', 'C'],
      ['T', 'T', 'T'],
      ['C', 'G', 'T'],
      ['A', 'G', 'T'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'T', 'T', 'T', 'C', 'G', 'T', 'A', 'G', 'T', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'LYS', 'ALA', 'SER', 'STOP'],
  },
  {
    id: 104,
    label: 'SHS Strip D · Insulin Chain',
    proteinTitle: 'Insulin Hormone Chain (SHS)',
    ghanaContext:
      'Key blood-sugar hormone produced via recombinant DNA technology for diabetes clinics across Ghana.',
    codons: [
      ['T', 'A', 'C'],
      ['C', 'C', 'G'],
      ['G', 'G', 'A'],
      ['T', 'T', 'T'],
      ['A', 'T', 'T'],
    ],
    dnaBases: ['T', 'A', 'C', 'C', 'C', 'G', 'G', 'G', 'A', 'T', 'T', 'T', 'A', 'T', 'T'],
    expectedProtein: ['MET', 'GLY', 'PRO', 'LYS', 'STOP'],
  },
];

export function getStripsForDifficulty(difficulty: DifficultyMode): DnaStripDefinition[] {
  return difficulty === 'CHALLENGE' ? CHALLENGE_DNA_STRIPS : DNA_STRIPS;
}

export const BOT_NAMES = ['Ribosome Beta', 'Ribosome Gamma', 'Ribosome Delta'];

export function createEmptyStats(): PlayerStats {
  return {
    baseCorrect: 0,
    baseMistakes: 0,
    decodeCorrect: 0,
    decodeMistakes: 0,
  };
}

export function getPlayerAccuracyPercent(stats?: PlayerStats): number {
  if (!stats) return 100;
  const total =
    stats.baseCorrect + stats.baseMistakes + stats.decodeCorrect + stats.decodeMistakes;
  if (total === 0) return 100;
  return Math.round(((stats.baseCorrect + stats.decodeCorrect) / total) * 100);
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a balanced mRNA card deck tailored to the difficulty tier.
 * Standard: 60 cards (19 A, 15 U, 9 C, 8 G + 3 Point Mutation + 3 Frameshift + 3 Proofread Enzyme).
 * Challenge: 76 cards proportional to the 15-base strips (more G and C for GLY/ALA/SER).
 */
export function buildDeck(
  includeMutations: boolean,
  difficulty: DifficultyMode = 'STANDARD',
): GameCard[] {
  const cards: GameCard[] = [];
  let counter = 1;

  const addBases = (base: MrnaBase, count: number) => {
    for (let i = 0; i < count; i++) {
      cards.push({ id: `card-${base}-${counter++}`, kind: 'BASE', base });
    }
  };

  if (difficulty === 'CHALLENGE') {
    if (includeMutations) {
      addBases('A', 22);
      addBases('U', 15);
      addBases('C', 15);
      addBases('G', 15);
      for (let i = 0; i < 3; i++) {
        cards.push({ id: `card-pm-${counter++}`, kind: 'MUTATION', mutation: 'POINT_MUTATION' });
        cards.push({ id: `card-fs-${counter++}`, kind: 'MUTATION', mutation: 'FRAMESHIFT' });
        cards.push({ id: `card-re-${counter++}`, kind: 'MUTATION', mutation: 'REPAIR_ENZYME' });
      }
    } else {
      addBases('A', 24);
      addBases('U', 17);
      addBases('C', 17);
      addBases('G', 18);
    }
  } else if (includeMutations) {
    addBases('A', 19);
    addBases('U', 15);
    addBases('C', 9);
    addBases('G', 8);
    for (let i = 0; i < 3; i++) {
      cards.push({ id: `card-pm-${counter++}`, kind: 'MUTATION', mutation: 'POINT_MUTATION' });
      cards.push({ id: `card-fs-${counter++}`, kind: 'MUTATION', mutation: 'FRAMESHIFT' });
      cards.push({ id: `card-re-${counter++}`, kind: 'MUTATION', mutation: 'REPAIR_ENZYME' });
    }
  } else {
    addBases('A', 22);
    addBases('U', 18);
    addBases('C', 11);
    addBases('G', 9);
  }

  return shuffle(cards);
}

export function getNextEmptySlotIndex(player: Player): number | null {
  return player.placedMrna.length < player.strip.dnaBases.length
    ? player.placedMrna.length
    : null;
}

export function getExpectedMrnaBase(player: Player): MrnaBase | null {
  const idx = getNextEmptySlotIndex(player);
  if (idx === null) return null;
  const dnaBase = player.strip.dnaBases[idx];
  return DNA_TO_MRNA[dnaBase];
}

export function getExpectedDnaBase(player: Player): DnaBase | null {
  const idx = getNextEmptySlotIndex(player);
  if (idx === null) return null;
  return player.strip.dnaBases[idx];
}

export function getUnclaimedCodonIndex(player: Player): number | null {
  const completedCodons = Math.floor(player.placedMrna.length / 3);
  if (completedCodons > player.beads.length) {
    return player.beads.length;
  }
  return null;
}

export function getCodonBasesAt(
  player: Player,
  codonIndex: number,
): [MrnaBase, MrnaBase, MrnaBase] | null {
  const start = codonIndex * 3;
  if (player.placedMrna.length < start + 3) return null;
  return [
    player.placedMrna[start].base,
    player.placedMrna[start + 1].base,
    player.placedMrna[start + 2].base,
  ];
}

export function decodeCodon(bases: [MrnaBase, MrnaBase, MrnaBase]): CodonEntry | null {
  const seq = bases.join('');
  return CODON_BY_SEQUENCE[seq] ?? null;
}

export function getUncompletedCodonCount(player: Player): number {
  return player.placedMrna.length % 3;
}

export function getValidFrameshiftTargets(players: Player[], activePlayerId: string): Player[] {
  return players.filter(
    (p) => p.id !== activePlayerId && getUncompletedCodonCount(p) > 0,
  );
}

export function getValidPointMutationTargets(players: Player[], activePlayerId: string): Player[] {
  return players.filter(
    (p) => p.id !== activePlayerId && (p.handCount ?? p.hand.length) > 0,
  );
}

export function findRepairShieldCard(hand: GameCard[]): GameCard | undefined {
  return hand.find((c) => c.kind === 'MUTATION' && c.mutation === 'REPAIR_ENZYME');
}

export function findLatestBaseInDiscard(discardPile: GameCard[]): GameCard | undefined {
  for (let i = discardPile.length - 1; i >= 0; i--) {
    if (discardPile[i].kind === 'BASE') {
      return discardPile[i];
    }
  }
  return undefined;
}

export function drawCardsWithReshuffle(
  drawPile: GameCard[],
  discardPile: GameCard[],
  count: number,
): {
  drawn: GameCard[];
  nextDrawPile: GameCard[];
  nextDiscardPile: GameCard[];
  didReshuffle: boolean;
} {
  let dPile = [...drawPile];
  let discPile = [...discardPile];
  const drawn: GameCard[] = [];
  let didReshuffle = false;

  for (let i = 0; i < count; i++) {
    if (dPile.length === 0 && discPile.length > 0) {
      dPile = shuffle(discPile);
      discPile = [];
      didReshuffle = true;
    }
    const card = dPile.pop();
    if (card) {
      drawn.push(card);
    }
  }

  return {
    drawn,
    nextDrawPile: dPile,
    nextDiscardPile: discPile,
    didReshuffle,
  };
}

export function getMatchingCardIds(player: Player): Set<string> {
  const expected = getExpectedMrnaBase(player);
  const matching = new Set<string>();
  if (!expected) return matching;
  for (const card of player.hand) {
    if (card.kind === 'BASE' && card.base === expected) {
      matching.add(card.id);
    }
  }
  return matching;
}
