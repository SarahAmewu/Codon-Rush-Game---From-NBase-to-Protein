import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib';
import {
  ALL_CODONS,
  CHALLENGE_DNA_STRIPS,
  DNA_STRIPS,
  MRNA_CARD_STYLE,
  MUTATION_INFO,
} from '../src/game/constants.ts';
import {
  FACILITATOR_GUIDE_DATA,
  LEARNING_CHECK_QUESTIONS,
  MEASURABLE_LEARNING_OUTCOMES,
  SAMPLE_TURN_STEPS,
} from '../src/game/outreachData.ts';
import type { MrnaBase } from '../src/game/types.ts';

const BRAND_DARK = rgb(19 / 255, 56 / 255, 48 / 255);
const BRAND_GOLD = rgb(250 / 255, 204 / 255, 21 / 255);
const BRAND_AMBER = rgb(180 / 255, 83 / 255, 9 / 255);
const TEXT_DARK = rgb(26 / 255, 36 / 255, 33 / 255);
const TEXT_MUTED = rgb(75 / 255, 89 / 255, 84 / 255);
const BORDER_COLOR = rgb(203 / 255, 213 / 255, 206 / 255);
const ROW_ALT = rgb(245 / 255, 241 / 255, 230 / 255);
const CALLOUT_BG = rgb(238 / 255, 246 / 255, 243 / 255);
const PAPER_BG = rgb(250 / 255, 248 / 255, 242 / 255);
const WHITE = rgb(1, 1, 1);

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

/** Sanitize strings to WinAnsi-safe characters for StandardFonts Helvetica. */
function toWinAnsi(text: string): string {
  return text
    .replace(/→/g, '->')
    .replace(/–|—/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/·/g, '|')
    .replace(/³|3/g, (m) => (m === '³' ? '^3' : m))
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '');
}

function wrapTextExact(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const safe = toWinAnsi(text);
  const words = safe.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];

  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else if (!current) {
      lines.push(word);
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

class FlowingPdfDoc {
  public readonly doc: PDFDocument;
  public readonly regular: PDFFont;
  public readonly bold: PDFFont;
  public readonly mono: PDFFont;
  public readonly monoBold: PDFFont;
  public readonly pageW = 612;
  public readonly pageH = 792;
  public readonly marginL = 46;
  public readonly marginR = 46;
  public readonly marginT = 48;
  public readonly marginB = 50;
  public readonly contentW: number;
  public page: PDFPage;
  public y: number;

  private constructor(
    doc: PDFDocument,
    regular: PDFFont,
    bold: PDFFont,
    mono: PDFFont,
    monoBold: PDFFont,
  ) {
    this.doc = doc;
    this.regular = regular;
    this.bold = bold;
    this.mono = mono;
    this.monoBold = monoBold;
    this.contentW = this.pageW - this.marginL - this.marginR;
    this.page = this.doc.addPage([this.pageW, this.pageH]);
    this.y = this.pageH - this.marginT;
  }

  public static async create(title: string): Promise<FlowingPdfDoc> {
    const doc = await PDFDocument.create();
    doc.setTitle(title);
    doc.setAuthor('Ribosome Race');
    doc.setCreator('Ribosome Race Tabletop Edition');
    const regular = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const mono = await doc.embedFont(StandardFonts.Courier);
    const monoBold = await doc.embedFont(StandardFonts.CourierBold);
    return new FlowingPdfDoc(doc, regular, bold, mono, monoBold);
  }

  public newPage(): void {
    this.page = this.doc.addPage([this.pageW, this.pageH]);
    this.y = this.pageH - this.marginT;
  }

  public ensureSpace(neededHeight: number): void {
    if (this.y - neededHeight < this.marginB) {
      this.newPage();
    }
  }

  public drawBanner(title: string, subtitle: string, meta: string): void {
    const h = 82;
    const bottom = this.y - h;
    this.page.drawRectangle({
      x: this.marginL,
      y: bottom,
      width: this.contentW,
      height: h,
      color: BRAND_DARK,
    });
    this.page.drawText(toWinAnsi(title), {
      x: this.marginL + 16,
      y: this.y - 28,
      size: 21,
      font: this.bold,
      color: BRAND_GOLD,
    });
    this.page.drawText(toWinAnsi(subtitle), {
      x: this.marginL + 16,
      y: this.y - 47,
      size: 11,
      font: this.bold,
      color: WHITE,
    });
    this.page.drawText(toWinAnsi(meta), {
      x: this.marginL + 16,
      y: this.y - 65,
      size: 8.5,
      font: this.regular,
      color: rgb(203 / 255, 224 / 255, 217 / 255),
    });
    this.y = bottom - 16;
  }

  public drawH1(text: string): void {
    this.ensureSpace(38);
    this.y -= 6;
    this.page.drawText(toWinAnsi(text), {
      x: this.marginL,
      y: this.y - 13,
      size: 13.5,
      font: this.bold,
      color: BRAND_DARK,
    });
    this.page.drawLine({
      start: { x: this.marginL, y: this.y - 18 },
      end: { x: this.marginL + this.contentW, y: this.y - 18 },
      thickness: 1.2,
      color: BRAND_DARK,
    });
    this.y -= 28;
  }

  public drawH2(text: string): void {
    this.ensureSpace(26);
    this.y -= 3;
    this.page.drawText(toWinAnsi(text), {
      x: this.marginL,
      y: this.y - 11,
      size: 10.5,
      font: this.bold,
      color: BRAND_AMBER,
    });
    this.y -= 18;
  }

  public drawParagraph(text: string, size = 9.5): void {
    const lines = wrapTextExact(text, this.regular, size, this.contentW);
    const lineH = size + 4;
    this.ensureSpace(lines.length * lineH + 6);
    for (const line of lines) {
      this.page.drawText(line, {
        x: this.marginL,
        y: this.y - size,
        size,
        font: this.regular,
        color: TEXT_DARK,
      });
      this.y -= lineH;
    }
    this.y -= 5;
  }

  public drawBullets(items: string[], size = 9.3): void {
    const lineH = size + 3.8;
    for (const item of items) {
      const lines = wrapTextExact(item, this.regular, size, this.contentW - 16);
      this.ensureSpace(lines.length * lineH + 4);
      for (let i = 0; i < lines.length; i++) {
        if (i === 0) {
          this.page.drawText('-', {
            x: this.marginL + 4,
            y: this.y - size,
            size: size + 0.5,
            font: this.bold,
            color: BRAND_DARK,
          });
        }
        this.page.drawText(lines[i], {
          x: this.marginL + 15,
          y: this.y - size,
          size,
          font: this.regular,
          color: TEXT_DARK,
        });
        this.y -= lineH;
      }
      this.y -= 3;
    }
  }

  public drawCallout(text: string): void {
    const size = 9;
    const lineH = 12.6;
    const lines = wrapTextExact(text, this.bold, size, this.contentW - 24);
    const boxH = lines.length * lineH + 14;
    this.ensureSpace(boxH + 10);
    const bottom = this.y - boxH;
    this.page.drawRectangle({
      x: this.marginL,
      y: bottom,
      width: this.contentW,
      height: boxH,
      color: CALLOUT_BG,
      borderColor: BORDER_COLOR,
      borderWidth: 0.6,
    });
    this.page.drawRectangle({
      x: this.marginL,
      y: bottom,
      width: 4,
      height: boxH,
      color: BRAND_DARK,
    });
    let ty = this.y - 15;
    for (const line of lines) {
      this.page.drawText(line, {
        x: this.marginL + 12,
        y: ty,
        size,
        font: this.bold,
        color: BRAND_DARK,
      });
      ty -= lineH;
    }
    this.y = bottom - 10;
  }

  public drawTable(headers: string[], rows: string[][], weightRatios: number[]): void {
    const totalRatio = weightRatios.reduce((a, b) => a + b, 0);
    const colW = weightRatios.map((r) => (r / totalRatio) * this.contentW);
    const padX = 5.5;
    const padY = 5;
    const fontSize = 8.4;
    const lineH = 11.2;

    const measureRow = (cells: string[], isHeader: boolean) => {
      const wrapped = cells.map((cell, idx) => {
        const font = isHeader || idx === 0 ? this.bold : this.regular;
        return wrapTextExact(cell, font, fontSize, Math.max(20, colW[idx] - padX * 2));
      });
      const maxLines = Math.max(...wrapped.map((w) => w.length));
      return { wrapped, height: maxLines * lineH + padY * 2 };
    };

    const hdr = measureRow(headers, true);

    const renderHeader = () => {
      const bottom = this.y - hdr.height;
      let x = this.marginL;
      this.page.drawRectangle({
        x,
        y: bottom,
        width: this.contentW,
        height: hdr.height,
        color: BRAND_DARK,
      });
      for (let i = 0; i < headers.length; i++) {
        let ty = this.y - padY - fontSize;
        for (const line of hdr.wrapped[i]) {
          this.page.drawText(line, {
            x: x + padX,
            y: ty,
            size: fontSize,
            font: this.bold,
            color: WHITE,
          });
          ty -= lineH;
        }
        this.page.drawRectangle({
          x,
          y: bottom,
          width: colW[i],
          height: hdr.height,
          borderColor: BRAND_DARK,
          borderWidth: 0.5,
        });
        x += colW[i];
      }
      this.y = bottom;
    };

    const firstRowH = rows.length > 0 ? measureRow(rows[0], false).height : 0;
    this.ensureSpace(hdr.height + firstRowH + 8);
    renderHeader();

    for (let r = 0; r < rows.length; r++) {
      const measured = measureRow(rows[r], false);
      if (this.y - measured.height < this.marginB) {
        this.newPage();
        renderHeader();
      }
      const bottom = this.y - measured.height;
      let x = this.marginL;
      if (r % 2 === 1) {
        this.page.drawRectangle({
          x,
          y: bottom,
          width: this.contentW,
          height: measured.height,
          color: ROW_ALT,
        });
      }
      for (let c = 0; c < rows[r].length; c++) {
        const font = c === 0 ? this.bold : this.regular;
        let ty = this.y - padY - fontSize;
        for (const line of measured.wrapped[c]) {
          this.page.drawText(line, {
            x: x + padX,
            y: ty,
            size: fontSize,
            font,
            color: TEXT_DARK,
          });
          ty -= lineH;
        }
        this.page.drawRectangle({
          x,
          y: bottom,
          width: colW[c],
          height: measured.height,
          borderColor: BORDER_COLOR,
          borderWidth: 0.45,
        });
        x += colW[c];
      }
      this.y = bottom;
    }
    this.y -= 10;
  }

  public addFooters(label: string): void {
    const pages = this.doc.getPages();
    const total = pages.length;
    pages.forEach((p, idx) => {
      p.drawLine({
        start: { x: this.marginL, y: 36 },
        end: { x: this.pageW - this.marginR, y: 36 },
        thickness: 0.5,
        color: BORDER_COLOR,
      });
      p.drawText(toWinAnsi(`${label}   |   Page ${idx + 1} of ${total}`), {
        x: this.marginL,
        y: 24,
        size: 8,
        font: this.regular,
        color: TEXT_MUTED,
      });
    });
  }
}

/**
 * Generates the complete non-technical Physical Edition Game Guide PDF using pdf-lib.
 */
export async function buildPhysicalGuidePdfBytes(): Promise<Uint8Array> {
  const pdf = await FlowingPdfDoc.create('Ribosome Race — Physical Edition Game Guide');

  pdf.drawBanner(
    'RIBOSOME RACE',
    'Complete Game Guide, Card Encyclopedia & Ghana Outreach Blueprint',
    '2-4 Players  |  5-10 Minutes  |  JHS & SHS Outreach  |  The Central Dogma (DNA -> mRNA -> Protein)',
  );

  // Section 1
  pdf.drawH1('1. What We Have Built (Complete Game Overview)');
  pdf.drawParagraph(
    'Ribosome Race is a fast-paced tabletop card-and-bead racing game inspired by UNO, built to teach protein synthesis through play. Each player acts as a cellular ribosome racing to transcribe a DNA template strip using mRNA nucleotide cards, translate every completed 3-letter codon on a shared Decoder Menu, and string matching Amino Acid beads onto a polypeptide cord. The first player to lock in their Red STOP bead and shout "PROTEIN!" wins.',
  );
  pdf.drawH2('Everything Included in the Game Today');
  pdf.drawBullets([
    'Core DNA-to-Protein Race: Match complementary mRNA cards (A, U, C, G) left-to-right under your DNA template strip, decode each 3-card codon, and collect matching colored Amino Acid beads.',
    'UNO-Style Action & Defense Cards: Alongside the four mRNA base cards, the deck includes Point Mutation (card swap), Frameshift (knock off an opponent\'s unfinished codon), and Proofread Enzyme (blocks an incoming Mutation OR rescues the latest base card from Discard).',
    'Two Difficulty Tiers: Standard Edition (12 bases, 4 codons, 5 amino acids) for quick 10-minute games, and Challenge Edition (15 bases, 5 codons, 8 amino acids adding Glycine, Alanine, and Serine).',
    'Flexible Rules & Onboarding: Optional per-turn timer (Off, 30s, or 60s), toggleable Base-Pair Hints for learners vs. quiz play, and a 1-minute first-turn walkthrough.',
    'Four Visual Art Themes: Classic Lab Felt (deep emerald & gold), Molecular Cell (cytoplasmic blue & glowing cyan), Biochem Bench (daylight lab notebook), and Midnight Helix (obsidian slate & antique brass).',
    'Printable Tabletop Kit: Ready-to-print DNA strips, cut-out cards, shared decoder menu, and presentation Q&A sheet.',
  ]);

  // Section 2
  pdf.drawH1('2. What the Game Looks Like on the Table');
  pdf.drawParagraph('Picture opening a physical boxed set of Ribosome Race on a kitchen table or classroom desk:');
  pdf.drawBullets([
    'Center of the Table: The face-down mRNA Draw Pile, the face-up Discard Pile right beside it, the laminated Shared Mini Decoder Menu readable by everyone, and the Amino Acid Bead Tray sorted by color and 3-letter label.',
    'In Front of Each Player: One long horizontal DNA Template Strip divided into 4 (Standard) or 5 (Challenge) codon boxes, with space directly underneath each DNA letter to lay matching mRNA cards left to right.',
    'Polypeptide String: Each player keeps a braided cord or snap-bead track beside their strip to display every Amino Acid bead they have earned so far.',
    'Secret Hand of 3 Cards: Players hold their 3 cards fanned in hand like UNO so opponents cannot see which letters they need - or whether they are secretly holding a Proofread Enzyme shield!',
  ]);

  // Section 3
  pdf.drawH1('3. What Everything Means (The Science in Plain English)');
  pdf.drawParagraph(
    'Every physical card, strip, and bead in the box mirrors a real step of how living cells manufacture proteins:',
  );
  pdf.drawTable(
    ['Game Piece', 'Real Biology Concept', 'What It Means in Plain English'],
    [
      ['You (the Player)', 'Ribosome', 'The cellular machine that reads genetic code and links amino acids into a protein.'],
      ['DNA Template Strip', 'Gene / DNA Strand', 'The master genetic recipe split into 3-letter triplets.'],
      ['mRNA Base Cards (A,U,C,G)', 'mRNA Nucleotides', 'Mobile RNA copies of DNA. RNA uses Uracil (U) instead of DNA\'s Thymine (T).'],
      ['Placing Cards Below DNA', 'Transcription', 'Pairing each DNA base with its complementary mRNA base strictly left to right.'],
      ['3-Card Group', 'Codon', 'Cells read mRNA three letters at a time; each triplet codes for one amino acid or Stop.'],
      ['Mini Decoder Menu', 'Genetic Code Chart', 'The shared dictionary translating every 3-letter mRNA codon into an amino acid.'],
      ['Colored Beads on String', 'Amino Acids & Polypeptide', 'Each bead is one amino acid; stringing them in order forms a growing protein.'],
      ['Green MET Bead (First)', 'Start Codon (A-U-G)', 'Every strip starts with DNA T-A-C -> mRNA A-U-G (Methionine) for a fair start.'],
      ['Red STOP Bead (Last)', 'Stop Codon (U-A-A)', 'Every strip ends with DNA A-T-T -> mRNA U-A-A, releasing the finished protein.'],
      ['Point Mutation Card', 'Base Substitution', 'Swapping one nucleotide - modeled by swapping 1 card with an opponent\'s hand.'],
      ['Frameshift Card', 'Reading Frame Shift', 'Insertion/deletion shifts the 3-base frame - wipes a rival\'s unfinished codon.'],
      ['Proofread Enzyme Card', 'DNA Proofreading & Repair', 'Repair enzymes catch mistakes - blocks a Mutation or recovers a discarded base.'],
    ],
    [1.6, 1.8, 3.1],
  );
  pdf.drawCallout(
    'THE GOLDEN BASE-PAIRING RULE (DNA -> mRNA):   DNA T pairs with mRNA A (Adenine)  |  DNA A pairs with mRNA U (Uracil)  |  DNA G pairs with mRNA C (Cytosine)  |  DNA C pairs with mRNA G (Guanine).  Example: DNA T-A-C always requires mRNA A-U-G (Green MET Start bead).',
  );

  // Section 4
  pdf.drawH1('4. Complete Card Encyclopedia & Exact Deck Counts');
  pdf.drawParagraph(
    'To produce a physical card deck just like UNO, print standard 63 x 88 mm (2.5 x 3.5 in) rounded-corner cards with bold corner letters so players can fan their hand easily.',
  );
  pdf.drawH2('A. The 4 mRNA Nucleotide Base Cards');
  pdf.drawTable(
    ['Card', 'Color', 'Printed Chemistry Cue', 'How It Plays', 'Std / Chall Qty'],
    [
      ['A - Adenine', 'Forest Green', 'Pairs with DNA T | 2 H-bonds | Purine', 'Play under the next empty DNA T slot on your strip.', '19 / 22 cards'],
      ['U - Uracil', 'Burnt Orange', 'Pairs with DNA A | 2 H-bonds | RNA only', 'Play under the next empty DNA A slot (replaces T in RNA).', '15 / 15 cards'],
      ['C - Cytosine', 'Royal Blue', 'Pairs with DNA G | 3 H-bonds | Pyrimidine', 'Play under the next empty DNA G slot on your strip.', '9 / 15 cards'],
      ['G - Guanine', 'Crimson Red', 'Pairs with DNA C | 3 H-bonds | Purine', 'Play under the next empty DNA C slot on your strip.', '8 / 15 cards'],
    ],
    [0.95, 0.9, 1.6, 2.0, 1.05],
  );
  pdf.drawH2('B. The 3 Action & Defense Cards (UNO-Style Interaction)');
  pdf.drawTable(
    ['Action Card', 'Color & Qty', 'Printed Card Rule', 'How It Works & Counterplay'],
    [
      [
        'Point Mutation (Point Swap)',
        'Deep Purple (3 cards)',
        'Swap 1 card from your hand with 1 hidden card from an opponent.',
        'Discard on your turn, give 1 unwanted card to an opponent, and pull 1 random card from their hand. Blocked if they hold Proofread Enzyme.',
      ],
      [
        'Frameshift',
        'Slate Charcoal (3 cards)',
        'Force an opponent to discard all mRNA cards on an uncompleted codon.',
        'Choose a rival with 1 or 2 cards inside an unfinished codon; those cards go to Discard. Completed 3-card codons are locked and safe! Blocked by Proofread Enzyme.',
      ],
      [
        'Proofread Enzyme (Shield)',
        'Emerald Teal (3 cards)',
        'Auto-blocks an incoming Mutation while held, OR play to recover the latest mRNA base from Discard.',
        'Dual-use! Keep in hand to cancel any Point Mutation or Frameshift aimed at you, OR play on your turn to pull the most recent mRNA base card from Discard into your hand.',
      ],
    ],
    [1.3, 1.05, 1.9, 2.25],
  );
  pdf.drawCallout(
    'EXACT DECK TOTALS:  Standard Deck (with Actions) = 60 cards (19 A, 15 U, 9 C, 8 G + 3 Point Mutation + 3 Frameshift + 3 Proofread).  Challenge Deck (with Actions) = 76 cards (22 A, 15 U, 15 C, 15 G + 3 Point Mutation + 3 Frameshift + 3 Proofread).  Base-Only Beginner Variant: Standard = 60 (22 A, 18 U, 11 C, 9 G); Challenge = 76 (24 A, 17 U, 17 C, 18 G).',
  );

  // Section 5
  pdf.drawH1('5. All DNA Template Strips & Amino Acid Beads');
  pdf.drawParagraph(
    'Every DNA strip starts with T-A-C (Start) and ends with A-T-T (Stop) so all 2 to 4 players have an equal, solvable race. For physical manufacturing, print Standard Strips 1-4 on the front of 4 boards and Challenge Strips A-D on the back.',
  );
  pdf.drawH2('JHS Standard Mode DNA Strips (12 Bases | 4 Codons | 4 Beads to Win)');
  pdf.drawTable(
    ['Strip & Ghana Mission', 'DNA Sequence (Printed on Strip)', 'Required mRNA Cards', 'Finished Protein'],
    DNA_STRIPS.map((s) => [
      `${s.label.replace('Template ', '')}${s.proteinTitle ? ` - ${s.proteinTitle}` : ''}`,
      s.codons.map((c) => c.join('-')).join(' | '),
      s.codons
        .map((c) => c.map((b) => ({ T: 'A', A: 'U', G: 'C', C: 'G' })[b]).join('-'))
        .join(' | '),
      s.expectedProtein.join(' - '),
    ]),
    [1.35, 1.85, 1.85, 1.45],
  );
  pdf.drawH2('SHS Challenge Mode DNA Strips (15 Bases | 5 Codons | 5 Beads to Win)');
  pdf.drawTable(
    ['Strip & Ghana Mission', 'DNA Sequence (Printed on Strip)', 'Required mRNA Cards', 'Finished Protein'],
    CHALLENGE_DNA_STRIPS.map((s) => [
      `${s.label.replace('Challenge ', '').replace(' (15-Base)', '')}${s.proteinTitle ? ` - ${s.proteinTitle}` : ''}`,
      s.codons.map((c) => c.join('-')).join(' | '),
      s.codons
        .map((c) => c.map((b) => ({ T: 'A', A: 'U', G: 'C', C: 'G' })[b]).join('-'))
        .join(' | '),
      s.expectedProtein.join('-'),
    ]),
    [1.35, 1.9, 1.9, 1.35],
  );
  pdf.drawH2('Shared Mini Decoder Menu & Bead Inventory (32 Beads Total)');
  pdf.drawTable(
    ['mRNA Codon', 'Amino Acid', 'Biology Role', 'Bead Color & Label', 'Mode', 'Qty'],
    ALL_CODONS.map((c) => [
      c.bases.join(' - '),
      c.name,
      c.roleNote,
      `${c.colorName} (${c.id})`,
      c.challengeOnly ? 'Challenge' : 'Std & Chall',
      '4',
    ]),
    [0.95, 1.15, 1.45, 1.35, 1.0, 0.6],
  );

  // Section 6
  pdf.drawH1('6. How to Play (Step-by-Step Tabletop Rules)');
  pdf.drawH2('Table Setup (2 Minutes)');
  pdf.drawBullets([
    'Choose Standard Mode (4 codons, 60-card deck) or Challenge Mode (5 codons, 76-card deck).',
    'Shuffle the mRNA Card Deck and place it face-down in the center alongside the Shared Mini Decoder Menu and Amino Acid Beads.',
    'Give each player 1 DNA Template Strip (face-up in front of them) and 1 polypeptide string/cord.',
    'Deal 3 cards face-down to each player. Keep your hand hidden from rivals. Play goes clockwise.',
  ]);
  pdf.drawH2('How a Turn Works (3 Easy Steps)');
  pdf.drawBullets([
    'Step 1 - Draw 1 Card (or Mulligan): Draw 1 card from the Draw Pile (you now hold 4 cards). MULLIGAN OPTION: Before drawing, if all 3 cards in your hand are unhelpful, you may spend your entire turn discarding all 3 cards and drawing 3 fresh cards.',
    'Step 2 - Play Matching Cards, Claim Beads & Use Actions: Look at the next empty base(s) on your DNA strip from left to right. Lay down 1, 2, or 3+ matching mRNA cards in exact order (T->A, A->U, G->C, C->G). Every time you finish a 3-card codon, read it on the Mini Decoder Menu and snap the matching Amino Acid Bead onto your string (locking that codon safely!). You may also play Point Mutation, Frameshift, or Proofread Enzyme during this step.',
    'Step 3 - Check Hand Limit (Max 3 Cards): If you played at least 1 card and hold 3 or fewer cards, your turn simply ends. If you still hold 4 cards, place 1 unwanted card face-up onto the Discard Pile so you end with 3 cards. If the Draw Pile ever runs out, keep the top discard and shuffle the rest face-down as the new Draw Pile.',
  ]);
  pdf.drawH2('Winning the Game');
  pdf.drawParagraph(
    'The first player to transcribe their final A-T-T triplet with U-A-A, decode it on the Mini Decoder Menu, snap the Red STOP Bead onto their string, and shout "PROTEIN!" wins immediately!',
  );

  // Section 7
  pdf.drawH1('7. Physical Boxed Game Production Blueprint (UNO-Style)');
  pdf.drawParagraph(
    'Use these exact print and component specifications if you want to create a professional boxed tabletop version or a DIY prototype:',
  );
  pdf.drawTable(
    ['Component', 'Recommended Physical Spec', 'Practical Manufacturing Tip'],
    [
      [
        'mRNA & Action Cards (76 total)',
        '63 x 88 mm (standard Poker/UNO size), 300-310 gsm black-core card stock, rounded corners, linen finish.',
        'Print a small star icon on the 16 Challenge-only base cards so players can quickly remove them for the 60-card Standard deck.',
      ],
      [
        'DNA Template Strips (4 boards)',
        'Double-sided folding cardstock strips: 360 x 90 mm (tri-folds to 120 x 90 mm to fit a compact box).',
        'Print Standard Strips 1-4 on the front and Challenge Strips A-D on the back. Overlap played cards slightly or stack completed codons in a 3-card fan once beaded.',
      ],
      [
        'Shared Mini Decoder Menu (1 board)',
        'A5 double-sided laminated reference card (148 x 210 mm), thick 400 gsm board.',
        'Front shows the 5 Standard codons; back shows all 8 Challenge codons. Print the 4-line Golden Base-Pairing Rule across the top.',
      ],
      [
        'Amino Acid Beads & Cords',
        '32 pop-beads or wooden beads (16-20 mm, 4 each of 8 colors) stamped with 3-letter codes + 4 braided cords.',
        'Pop-beads snap together cleanly without needing string; wooden beads with knotted satin cords feel great for classroom tactile play.',
      ],
      [
        'Box & Quick-Start Sheet',
        'Compact tuck box or 2-piece rigid box + 1 folded rules booklet + optional 60-second sand timer.',
        'Include a 1-card First-Turn Cheat Sheet so new groups can deal and start playing in under 60 seconds.',
      ],
    ],
    [1.45, 2.4, 2.65],
  );
  pdf.drawCallout(
    'DIY PROTOTYPE TONIGHT: Download the Printable Kit PDF inside Ribosome Race, print it on heavy cardstock, cut along the dashed lines for the DNA Strips, Decoder Menu, and Cards, and pair with colored craft beads or labeled paperclips on yarn!',
  );

  // Section 8: Outreach Facilitator Guide, GHS Budget & Learning Check
  pdf.drawH1('8. Ghana Outreach Facilitator Guide, GHS Budget & Learning Check');
  pdf.drawBullets([
    `Target Audience: ${FACILITATOR_GUIDE_DATA.targetAudience}`,
    `Players & Duration: ${FACILITATOR_GUIDE_DATA.players} | ${FACILITATOR_GUIDE_DATA.roundTime}`,
    `Fast Reset: ${FACILITATOR_GUIDE_DATA.resetTime}`,
    `Equipment & Internet: ${FACILITATOR_GUIDE_DATA.equipmentNeeds}`,
  ]);
  pdf.drawH2('Measurable Learning Outcomes & Age Adaptations');
  pdf.drawBullets([
    ...MEASURABLE_LEARNING_OUTCOMES.map((o) => `[${o.level}] ${o.text}`),
    ...FACILITATOR_GUIDE_DATA.ageAdaptations.map((a) => `${a.tier}: ${a.summary}`),
  ]);
  pdf.drawH2('Sample Turn (Ama\'s First Turn)');
  pdf.drawBullets(SAMPLE_TURN_STEPS.map((s) => `${s.step} (${s.actor}): ${s.detail}`));
  pdf.drawH2('Estimated Physical Kit Cost in Ghana Cedis (GHS)');
  pdf.drawTable(
    ['Outreach Kit Component', 'Approx. Cost (GHS)'],
    FACILITATOR_GUIDE_DATA.estimatedCostGhs.map((row) => [row.item, row.cost]),
    [4.6, 1.9],
  );
  pdf.drawH2('Quick Learning Check & Expected Answers');
  pdf.drawTable(
    ['Level', 'Learning Check Question', 'Expected Answer'],
    LEARNING_CHECK_QUESTIONS.map((q) => [q.level, q.question, q.expectedAnswer]),
    [0.65, 3.0, 2.85],
  );
  pdf.drawH2('Scientific Sources');
  pdf.drawBullets(FACILITATOR_GUIDE_DATA.scientificSources);

  pdf.addFooters('Ribosome Race - Physical Edition & Ghana Outreach Guide');
  return pdf.doc.save();
}

const PRINTABLE_QA = [
  {
    q: '1. How does Ribosome Race model the Central Dogma of Molecular Biology?',
    a: 'Information flows from DNA -> mRNA -> Protein. Matching mRNA cards to your DNA template strip models Transcription (performed by RNA Polymerase), and using the 3-letter Mini Decoder Menu to link Amino Acid beads models Translation at the Ribosome.',
  },
  {
    q: '2. Why does the mRNA card deck contain Uracil (U) instead of Thymine (T)?',
    a: 'RNA uses Uracil (U) in place of Thymine (T). Whenever the DNA template reads Adenine (A), the complementary mRNA card is Uracil (U). DNA Thymine (T) still pairs with mRNA Adenine (A), and G pairs with C.',
  },
  {
    q: '3. Why does every DNA strip start with T-A-C and end with A-T-T?',
    a: 'DNA T-A-C transcribes to mRNA A-U-G (Methionine), the universal Start Codon that tells the ribosome where to begin translation. DNA A-T-T transcribes to mRNA U-A-A, a Stop Codon that signals release of the finished polypeptide.',
  },
  {
    q: '4. What is the biological difference between a Point Mutation and a Frameshift?',
    a: 'A Point Mutation alters a single nucleotide (modeled by swapping 1 card). A Frameshift inserts or deletes bases so the 3-base reading frame shifts downstream - disrupting an unfinished codon in progress.',
  },
  {
    q: '5. What role does the Proofread / Repair Enzyme card play in real cells?',
    a: 'DNA Polymerase proofreading and cellular DNA repair pathways detect mismatched bases and correct damage before mutations become permanent. In the game, holding Proofread Enzyme automatically blocks an incoming Mutation.',
  },
  {
    q: '6. Why are codons read in groups of 3 nucleotides?',
    a: 'With 4 RNA bases (A, U, C, G), single bases (4) or pairs (16) cannot encode all 20 standard amino acids. Triplets yield 4^3 = 64 codons - enough for all 20 amino acids plus Start and Stop signals.',
  },
];

const CARD_COLOR_HEX: Record<MrnaBase, string> = {
  A: '#166534',
  U: '#C2410C',
  C: '#1D4ED8',
  G: '#BE123C',
};

/**
 * Generates a print-ready 4-page Classroom Tabletop Kit PDF (DNA Strips, Decoder Menu,
 * Cut-Out Card Sheet, and Presentation Q&A Sheet) using pdf-lib.
 */
export async function buildPrintableKitPdfBytes(): Promise<Uint8Array> {
  const pdf = await FlowingPdfDoc.create('Ribosome Race — Printable Classroom Tabletop Kit');

  // --- PAGE 1: CUT-OUT DNA TEMPLATE STRIPS (STANDARD + CHALLENGE) ---
  pdf.drawBanner(
    'RIBOSOME RACE - PRINTABLE KIT',
    'Page 1: Cut-Out DNA Template Strips (Standard 12-Base & Challenge 15-Base)',
    'Print on heavy cardstock and cut along the dashed borders. Print Standard on front, Challenge on back if desired.',
  );

  const drawStripSection = (
    title: string,
    strips: typeof DNA_STRIPS,
    codonCount: number,
  ) => {
    pdf.drawH2(title);
    const gap = 10;
    const cardW = (pdf.contentW - gap) / 2;
    const cardH = 74;

    for (let i = 0; i < strips.length; i += 2) {
      pdf.ensureSpace(cardH + 10);
      const rowBottom = pdf.y - cardH;
      for (let col = 0; col < 2 && i + col < strips.length; col++) {
        const strip = strips[i + col];
        const x = pdf.marginL + col * (cardW + gap);
        pdf.page.drawRectangle({
          x,
          y: rowBottom,
          width: cardW,
          height: cardH,
          color: PAPER_BG,
          borderColor: TEXT_MUTED,
          borderWidth: 1,
          borderDashArray: [4, 3],
        });
        const stripHeading = strip.proteinTitle
          ? `${strip.label.replace('Template ', '').replace('Challenge ', '').replace(' (15-Base)', '')} - ${strip.proteinTitle}`
          : strip.label;
        pdf.page.drawText(toWinAnsi(stripHeading), {
          x: x + 8,
          y: pdf.y - 15,
          size: 7.6,
          font: pdf.bold,
          color: BRAND_DARK,
        });
        const proteinLabel = toWinAnsi(strip.expectedProtein.join('-'));
        const pw = pdf.monoBold.widthOfTextAtSize(proteinLabel, 6.8);
        pdf.page.drawText(proteinLabel, {
          x: x + cardW - pw - 8,
          y: pdf.y - 15,
          size: 6.8,
          font: pdf.monoBold,
          color: TEXT_MUTED,
        });

        const boxGap = 4;
        const innerW = cardW - 16;
        const boxW = (innerW - boxGap * (codonCount - 1)) / codonCount;
        const boxH = 42;
        const boxY = rowBottom + 10;

        strip.codons.forEach((codon, cIdx) => {
          const bx = x + 8 + cIdx * (boxW + boxGap);
          pdf.page.drawRectangle({
            x: bx,
            y: boxY,
            width: boxW,
            height: boxH,
            color: WHITE,
            borderColor: BORDER_COLOR,
            borderWidth: 0.7,
          });
          const tag = cIdx === 0 ? 'START' : cIdx === codonCount - 1 ? 'STOP' : `C${cIdx + 1}`;
          const tw = pdf.mono.widthOfTextAtSize(tag, 6.5);
          pdf.page.drawText(tag, {
            x: bx + (boxW - tw) / 2,
            y: boxY + boxH - 11,
            size: 6.5,
            font: pdf.mono,
            color: TEXT_MUTED,
          });
          const seq = codon.join('-');
          const sw = pdf.monoBold.widthOfTextAtSize(seq, codonCount === 5 ? 8.5 : 10);
          pdf.page.drawText(seq, {
            x: bx + (boxW - sw) / 2,
            y: boxY + 12,
            size: codonCount === 5 ? 8.5 : 10,
            font: pdf.monoBold,
            color: TEXT_DARK,
          });
        });
      }
      pdf.y = rowBottom - 10;
    }
  };

  drawStripSection('Standard Mode DNA Template Strips (12 Bases | 4 Codons)', DNA_STRIPS, 4);
  drawStripSection('Challenge Mode DNA Template Strips (15 Bases | 5 Codons)', CHALLENGE_DNA_STRIPS, 5);

  // --- PAGE 2: SHARED MINI DECODER MENU & PAIRING CHART ---
  pdf.newPage();
  pdf.drawBanner(
    'SHARED MINI DECODER MENU',
    'Page 2: Center-Table Reference Card (Laminate & Place in the Center)',
    'Players read every completed 3-letter mRNA codon here to claim the matching Amino Acid bead.',
  );

  pdf.drawCallout(
    'GOLDEN BASE-PAIRING RULE (DNA -> mRNA):   DNA T -> mRNA A (Adenine)   |   DNA A -> mRNA U (Uracil)   |   DNA G -> mRNA C (Cytosine)   |   DNA C -> mRNA G (Guanine)',
  );

  pdf.drawH2('Codon-to-Amino-Acid Translation Menu');
  const rowH = 38;
  for (let i = 0; i < ALL_CODONS.length; i++) {
    const entry = ALL_CODONS[i];
    const bottom = pdf.y - rowH;
    pdf.page.drawRectangle({
      x: pdf.marginL,
      y: bottom,
      width: pdf.contentW,
      height: rowH,
      color: i % 2 === 1 ? ROW_ALT : WHITE,
      borderColor: BORDER_COLOR,
      borderWidth: 0.6,
    });
    // Codon
    pdf.page.drawText(entry.bases.join(' - '), {
      x: pdf.marginL + 14,
      y: bottom + 14,
      size: 13,
      font: pdf.monoBold,
      color: BRAND_DARK,
    });
    // Amino acid name & role
    pdf.page.drawText(toWinAnsi(entry.name), {
      x: pdf.marginL + 115,
      y: bottom + 19,
      size: 11,
      font: pdf.bold,
      color: TEXT_DARK,
    });
    pdf.page.drawText(toWinAnsi(entry.roleNote), {
      x: pdf.marginL + 115,
      y: bottom + 7,
      size: 8.2,
      font: pdf.regular,
      color: TEXT_MUTED,
    });
    // Mode badge
    const tierTxt = entry.challengeOnly ? 'Challenge Mode' : 'Standard & Challenge';
    pdf.page.drawText(tierTxt, {
      x: pdf.marginL + 295,
      y: bottom + 15,
      size: 8.5,
      font: pdf.regular,
      color: TEXT_MUTED,
    });
    // Colored bead badge
    const beadColor = hexToRgb(entry.beadBg);
    const beadText = hexToRgb(entry.beadText);
    const badgeX = pdf.marginL + pdf.contentW - 96;
    pdf.page.drawRectangle({
      x: badgeX,
      y: bottom + 7,
      width: 84,
      height: 24,
      color: beadColor,
    });
    const label = `${entry.colorName} (${entry.id})`;
    const lw = pdf.bold.widthOfTextAtSize(label, 8.2);
    pdf.page.drawText(label, {
      x: badgeX + (84 - lw) / 2,
      y: bottom + 16,
      size: 8.2,
      font: pdf.bold,
      color: beadText,
    });
    pdf.y = bottom;
  }
  pdf.y -= 14;
  pdf.drawParagraph(
    'Quick Turn Reminder:  1) Draw 1 card (or Mulligan all 3).  2) Lay matching mRNA cards left-to-right & claim beads on every completed 3-card codon.  3) End with max 3 cards (discard 1 if holding 4).  First to add the Red STOP bead shouts "PROTEIN!" to win.',
    9,
  );

  // --- PAGE 3: CUT-OUT CARD SHEET ---
  pdf.newPage();
  pdf.drawBanner(
    'CUT-OUT mRNA & ACTION CARDS',
    'Page 3: Print Multiple Copies Using the Exact Deck Quantities Below',
    'Standard Deck = 60 cards total  |  Challenge Deck = 76 cards total  |  Cut along dashed lines.',
  );

  const cardSpecs: Array<{
    badge: string;
    title: string;
    subtitle: string;
    qty: string;
    bgHex: string;
    note: string;
  }> = [
    ...(
      [
        { base: 'A' as MrnaBase, std: 19, chal: 22 },
        { base: 'U' as MrnaBase, std: 15, chal: 15 },
        { base: 'C' as MrnaBase, std: 9, chal: 15 },
        { base: 'G' as MrnaBase, std: 8, chal: 15 },
      ] as const
    ).map((item) => {
      const style = MRNA_CARD_STYLE[item.base];
      return {
        badge: item.base,
        title: style.name,
        subtitle: style.pillText,
        qty: `Print ${item.std} (Std) / ${item.chal} (Chall)`,
        bgHex: CARD_COLOR_HEX[item.base],
        note: style.bonds,
      };
    }),
    {
      badge: 'SWAP',
      title: MUTATION_INFO.POINT_MUTATION.title,
      subtitle: 'Action Card',
      qty: 'Print 3 cards',
      bgHex: '#6B21A8',
      note: 'Swap 1 card from your hand with 1 hidden card from an opponent.',
    },
    {
      badge: 'SHIFT',
      title: MUTATION_INFO.FRAMESHIFT.title,
      subtitle: 'Action Card',
      qty: 'Print 3 cards',
      bgHex: '#334155',
      note: 'Force an opponent to discard all cards on an unfinished codon.',
    },
    {
      badge: 'SHIELD',
      title: MUTATION_INFO.REPAIR_ENZYME.title,
      subtitle: 'Defense & Recovery',
      qty: 'Print 3 cards',
      bgHex: '#0F766E',
      note: 'Auto-blocks a Mutation while held, or recover the latest base from Discard.',
    },
  ];

  const cols = 3;
  const cGap = 12;
  const cw = (pdf.contentW - cGap * (cols - 1)) / cols;
  const ch = 158;

  for (let i = 0; i < cardSpecs.length; i += cols) {
    pdf.ensureSpace(ch + 14);
    const bottom = pdf.y - ch;
    for (let c = 0; c < cols && i + c < cardSpecs.length; c++) {
      const spec = cardSpecs[i + c];
      const x = pdf.marginL + c * (cw + cGap);
      const color = hexToRgb(spec.bgHex);

      // Dashed cut outline
      pdf.page.drawRectangle({
        x,
        y: bottom,
        width: cw,
        height: ch,
        color: WHITE,
        borderColor: TEXT_MUTED,
        borderWidth: 1,
        borderDashArray: [4, 3],
      });
      // Colored top band
      pdf.page.drawRectangle({
        x: x + 6,
        y: bottom + ch - 76,
        width: cw - 12,
        height: 70,
        color,
      });
      // Top-left corner badge
      pdf.page.drawText(spec.badge, {
        x: x + 12,
        y: bottom + ch - 21,
        size: 10,
        font: pdf.bold,
        color: WHITE,
      });
      // Center big badge
      const bigSize = spec.badge.length === 1 ? 34 : 18;
      const bw = pdf.bold.widthOfTextAtSize(spec.badge, bigSize);
      pdf.page.drawText(spec.badge, {
        x: x + (cw - bw) / 2,
        y: bottom + ch - 56,
        size: bigSize,
        font: pdf.bold,
        color: WHITE,
      });
      // Title
      pdf.page.drawText(toWinAnsi(spec.title), {
        x: x + 10,
        y: bottom + 64,
        size: 10.5,
        font: pdf.bold,
        color: TEXT_DARK,
      });
      pdf.page.drawText(toWinAnsi(spec.subtitle), {
        x: x + 10,
        y: bottom + 52,
        size: 8,
        font: pdf.bold,
        color,
      });
      // Note
      const noteLines = wrapTextExact(spec.note, pdf.regular, 7.6, cw - 20);
      let ny = bottom + 40;
      for (const nl of noteLines.slice(0, 3)) {
        pdf.page.drawText(nl, {
          x: x + 10,
          y: ny,
          size: 7.6,
          font: pdf.regular,
          color: TEXT_MUTED,
        });
        ny -= 9.5;
      }
      // Print quantity footer
      pdf.page.drawRectangle({
        x: x + 6,
        y: bottom + 6,
        width: cw - 12,
        height: 15,
        color: ROW_ALT,
      });
      const qw = pdf.bold.widthOfTextAtSize(spec.qty, 7.2);
      pdf.page.drawText(spec.qty, {
        x: x + (cw - qw) / 2,
        y: bottom + 10.5,
        size: 7.2,
        font: pdf.bold,
        color: BRAND_DARK,
      });
    }
    pdf.y = bottom - 12;
  }

  // --- PAGE 4: PRESENTATION & CLASSROOM Q&A SHEET ---
  pdf.newPage();
  pdf.drawBanner(
    'CLASSROOM & PRESENTATION Q&A',
    'Page 4: Biology Talking Points & Instructor Reference Sheet',
    'Quick, clear answers explaining the molecular biology behind every game mechanic.',
  );

  for (const item of PRINTABLE_QA) {
    pdf.drawH2(item.q);
    pdf.drawParagraph(item.a, 9.6);
  }

  // --- PAGE 5: FACILITATOR GUIDE, GHANA BUDGET (GHS) & LEARNING CHECK ---
  pdf.newPage();
  pdf.drawBanner(
    'OUTREACH FACILITATOR GUIDE',
    'Page 5: Ghana Outreach Logistics, JHS/SHS Versions, GHS Budget & Learning Check',
    'BE3181 / BE3182 Ready-to-Submit Handout  |  5-10 Min Rounds  |  Under 30-Second Reset',
  );

  pdf.drawBullets([
    `Target Audience: ${FACILITATOR_GUIDE_DATA.targetAudience}`,
    `Players & Time: ${FACILITATOR_GUIDE_DATA.players}  |  ${FACILITATOR_GUIDE_DATA.roundTime}`,
    `Reset & Equipment: ${FACILITATOR_GUIDE_DATA.resetTime}. ${FACILITATOR_GUIDE_DATA.equipmentNeeds}`,
  ], 8.8);

  pdf.drawH2('Measurable Learning Outcomes & Age Adaptations');
  pdf.drawBullets(
    [
      ...MEASURABLE_LEARNING_OUTCOMES.map((o) => `[${o.level}] ${o.text}`),
      ...FACILITATOR_GUIDE_DATA.ageAdaptations.map((a) => `${a.tier}: ${a.summary}`),
    ],
    8.6,
  );

  pdf.drawH2('Sample Turn (Ama\'s First Turn)');
  pdf.drawBullets(
    SAMPLE_TURN_STEPS.map((s) => `${s.step} (${s.actor}): ${s.detail}`),
    8.6,
  );

  pdf.drawH2('Estimated Physical Kit Cost in Ghana Cedis (GHS)');
  pdf.drawTable(
    ['Outreach Material', 'Estimated Cost (GHS)'],
    FACILITATOR_GUIDE_DATA.estimatedCostGhs.map((row) => [row.item, row.cost]),
    [4.6, 1.9],
  );

  pdf.drawH2('Quick Learning Check & Expected Answers');
  pdf.drawTable(
    ['Tier', 'Question for Players', 'Expected Answer'],
    LEARNING_CHECK_QUESTIONS.map((q) => [q.level, q.question, q.expectedAnswer]),
    [0.6, 3.05, 2.85],
  );

  pdf.drawH2('Scientific Sources');
  pdf.drawBullets(FACILITATOR_GUIDE_DATA.scientificSources, 8.4);

  pdf.addFooters('Ribosome Race - Printable Classroom & Outreach Kit');
  return pdf.doc.save();
}
