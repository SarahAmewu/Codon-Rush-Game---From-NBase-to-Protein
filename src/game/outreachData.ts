export interface LearningCheckQuestion {
  id: string;
  level: 'JHS' | 'SHS';
  question: string;
  options: string[];
  correctIndex: number;
  expectedAnswer: string;
  explanation: string;
}

export const MEASURABLE_LEARNING_OUTCOMES: { level: string; text: string }[] = [
  {
    level: 'JHS & SHS',
    text: 'Transcribe a 12-to-15 base DNA template strand into complementary mRNA using the base-pairing rule (T->A, A->U, G->C, C->G).',
  },
  {
    level: 'JHS & SHS',
    text: 'Translate 3-letter mRNA codons (including Start AUG and Stop UAA) into an ordered amino acid chain using a codon chart.',
  },
  {
    level: 'SHS Extension',
    text: 'Predict how a single Point Mutation (like Sickle Cell in Ghana) or a Frameshift alters protein synthesis, and explain how proofreading enzymes protect DNA.',
  },
];

export const LEARNING_CHECK_QUESTIONS: LearningCheckQuestion[] = [
  {
    id: 'q-pair',
    level: 'JHS',
    question: 'Your DNA strip shows the Start code T - A - C. Which 3 mRNA cards must you play underneath it?',
    options: ['A - T - G', 'A - U - G', 'U - A - C', 'G - U - A'],
    correctIndex: 1,
    expectedAnswer: 'A - U - G (Methionine / Start)',
    explanation:
      'In mRNA, Uracil (U) replaces Thymine (T). So DNA T pairs with A, DNA A pairs with U, and DNA C pairs with G to make A-U-G.',
  },
  {
    id: 'q-stop',
    level: 'JHS',
    question: 'Why does every player strip end with DNA A - T - T (mRNA U - A - A)?',
    options: [
      'It tells the ribosome to Stop and release the finished protein.',
      'It makes the protein twice as long.',
      'It swaps cards with another player.',
      'It turns mRNA back into DNA.',
    ],
    correctIndex: 0,
    expectedAnswer: 'U-A-A is a Stop Codon that signals the ribosome to finish and release the protein.',
    explanation:
      'Just like a full stop at the end of a sentence, the Stop Codon (U-A-A) ends translation so the finished polypeptide chain can fold and work.',
  },
  {
    id: 'q-sickle',
    level: 'SHS',
    question:
      'In Ghana, Sickle Cell disease happens when just ONE base changes in the hemoglobin gene (changing one amino acid to Valine). Which card models this?',
    options: [
      'Proofread Enzyme',
      'Point Mutation',
      'Stop Codon (U-A-A)',
      'Mulligan',
    ],
    correctIndex: 1,
    expectedAnswer: 'Point Mutation — a single-nucleotide substitution that alters one base in the genetic code.',
    explanation:
      'A Point Mutation changes a single letter in DNA. In beta-globin hemoglobin, one base swap replaces glutamic acid with Valine (VAL), causing red blood cells to sickle.',
  },
  {
    id: 'q-frameshift',
    level: 'SHS',
    question:
      'Why is a Frameshift mutation often more disruptive than a single Point Mutation?',
    options: [
      'It only affects the Red STOP bead.',
      'It shifts the 3-letter codon reading frame, changing every codon downstream.',
      'It removes Uracil from the cell.',
      'It speeds up ribosome translation.',
    ],
    correctIndex: 1,
    expectedAnswer:
      'Inserting or deleting bases shifts how triplets are grouped, garbling every amino acid after the shift.',
    explanation:
      'Because ribosomes read mRNA strictly in groups of 3, shifting the frame changes the meaning of all following codons—modeled by wiping an unfinished codon on a rival strip.',
  },
];

export const SAMPLE_TURN_STEPS = [
  {
    step: '1. Draw',
    actor: 'Ama (Player 1)',
    detail:
      'Ama looks at her Healthy Hemoglobin strip. The first box says T - A - C. She taps the Draw Deck and picks up an A card (now holding 4 cards: A, U, G, C).',
  },
  {
    step: '2. Pair & Decode',
    actor: 'Ama plays in order',
    detail:
      'Using T->A, A->U, C->G, Ama plays A, then U, then G under T-A-C! She checks the Decoder Menu, sees A-U-G = Methionine, and snaps the Green MET bead onto her string.',
  },
  {
    step: '3. End Turn',
    actor: 'Hand check (max 3)',
    detail:
      'Ama played 3 cards and only has 1 card left (3 or fewer), so her turn ends cleanly and Kwame goes next! If she had played nothing and still held 4 cards, she would discard 1.',
  },
];

export const FACILITATOR_GUIDE_DATA = {
  targetAudience: 'JHS (Ages 12–15) & SHS (Ages 15–18) · Academic City Open Days & School Visits',
  players: '2–4 players per table (or Solo vs Bots on a tablet/laptop)',
  roundTime: '5–8 minutes (JHS Standard) · 8–10 minutes (SHS Challenge)',
  resetTime: 'Under 30 seconds (1-click Reset in app, or collect beads & reshuffle deck for physical kit)',
  equipmentNeeds:
    'Digital mode: Any laptop, phone, or projector (runs 100% offline locally; optional Wi-Fi for Online Rooms). Physical mode: Printed cardstock kit + colored beads & yarn.',
  estimatedCostGhs: [
    { item: 'Heavy A4 cardstock printing (6–8 colour sheets for deck, 4 strips & decoder)', cost: 'GHS 35 – 50' },
    { item: 'Clear lamination (4 double-sided DNA strips + 1 shared Decoder Menu)', cost: 'GHS 20 – 30' },
    { item: '32 assorted craft beads / pop-beads (8 colours) + 4 braided cords', cost: 'GHS 25 – 40' },
    { item: 'Labelled storage zip pouch or small plastic box (Makola / local stationery shop)', cost: 'GHS 15 – 25' },
    { item: 'Total Estimated Physical Kit Cost (reusable for 50+ outreach rounds)', cost: 'GHS 95 – 145' },
  ],
  ageAdaptations: [
    {
      tier: 'JHS Version (Standard Mode)',
      summary:
        '12-base DNA strips (4 codons), 5 classic amino acids (MET, PRO, VAL, LYS, STOP), Base-Pair Hints ON, Mutations optional, Turn-1 Live Guide ON. Focuses on mastering T->A / A->U / G->C / C->G pairing and reading a codon chart in 5–8 minutes.',
    },
    {
      tier: 'SHS Version (Challenge Extension)',
      summary:
        '15-base DNA strips (5 codons), 8 codons adding Glycine (GLY), Alanine (ALA), and Serine (SER), Base-Pair Hints OFF for independent recall, Mutations (Point Mutation linked to Sickle Cell, Frameshift) and Proofread Enzyme ON, plus optional 30s/60s turn timer.',
    },
  ],
  scientificSources: [
    'Alberts, B. et al. Molecular Biology of the Cell (6th ed.) — Chapter 6: How Cells Read the Genome (Transcription & Translation).',
    'Nelson, D. L. & Cox, M. M. Lehninger Principles of Biochemistry (8th ed.) — Genetic Code & Protein Synthesis.',
    'Ghana Health Service / Sickle Cell Foundation of Ghana — Public education brief on HbA/HbS beta-globin point mutation.',
  ],
};
