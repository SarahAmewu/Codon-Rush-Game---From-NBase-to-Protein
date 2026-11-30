import type {
  AminoAcidId,
  CodonEntry,
  DnaBase,
  DnaStripDefinition,
  GameCard,
  MrnaBase,
  MutationType,
  Player,
} from './types.ts';

export const ASSETS = {
  heroTabletop: '/src/assets/images/hero_ribosome_tabletop_1796070916938.jpg',
  cardBack: '/src/assets/images/card_back_mrna_1796070915917.jpg',
  feltTexture: '/src/assets/images/tabletop_lab_felt_1796070919936.jpg',
} as const;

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
    biologyNote: 'A single-nucleotide substitution changes one base in a sequence.',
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
};

export const CODON_MENU: CodonEntry[] = [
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

export const CODON_BY_ID: Record<AminoAcidId, CodonEntry> = CODON_MENU.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AminoAcidId, CodonEntry>,
);

export const CODON_BY_SEQUENCE: Record<string, CodonEntry> = CODON_MENU.reduce(
  (acc, item) => {
    acc[item.codon] = item;
    return acc;
  },
  {} as Record<string, CodonEntry>,
);

export const DNA_STRIPS: DnaStripDefinition[] = [
  {
    id: 1,
    label: 'Template Strip 1',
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
    label: 'Template Strip 2',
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
    label: 'Template Strip 3',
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
    label: 'Template Strip 4',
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

export const BOT_NAMES = ['Ribosome Beta', 'Ribosome Gamma', 'Ribosome Delta'];

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a balanced 60-card mRNA deck proportional to base demand across the 4 strips
 * (20 A, 16 U, 10 C, 8 G + 3 Point Mutation + 3 Frameshift = 60 cards; or 60 pure base cards if mutations off).
 */
export function buildDeck(includeMutations: boolean): GameCard[] {
  const cards: GameCard[] = [];
  let counter = 1;

  const addBases = (base: MrnaBase, count: number) => {
    for (let i = 0; i < count; i++) {
      cards.push({ id: `card-${base}-${counter++}`, kind: 'BASE', base });
    }
  };

  if (includeMutations) {
    addBases('A', 20);
    addBases('U', 16);
    addBases('C', 10);
    addBases('G', 8);
    for (let i = 0; i < 3; i++) {
      cards.push({ id: `card-pm-${counter++}`, kind: 'MUTATION', mutation: 'POINT_MUTATION' });
    }
    for (let i = 0; i < 3; i++) {
      cards.push({ id: `card-fs-${counter++}`, kind: 'MUTATION', mutation: 'FRAMESHIFT' });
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
  return player.placedMrna.length < 12 ? player.placedMrna.length : null;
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

export function getCodonBasesAt(player: Player, codonIndex: number): [MrnaBase, MrnaBase, MrnaBase] | null {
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
  return players.filter((p) => p.id !== activePlayerId && p.hand.length > 0);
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
