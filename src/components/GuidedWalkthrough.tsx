import { Compass, X } from 'lucide-react';
import { motion } from 'motion/react';
import { DNA_TO_MRNA } from '../game/constants';
import type { DnaBase, MrnaBase, TurnPhase } from '../game/types';

interface GuidedWalkthroughProps {
  turnPhase: TurnPhase;
  expectedDna: DnaBase | null;
  pendingCodonBases: [MrnaBase, MrnaBase, MrnaBase] | null;
  handCount: number;
  basePlayedThisTurn: number;
  onDismiss: () => void;
}

export function GuidedWalkthrough({
  turnPhase,
  expectedDna,
  pendingCodonBases,
  handCount,
  basePlayedThisTurn,
  onDismiss,
}: GuidedWalkthroughProps) {
  let stepNumber = 1;
  let stepTitle = 'Draw 1 mRNA Card';
  let stepBody =
    'Click "Draw 1 Card" (or tap the Draw Deck) to begin your turn with 4 cards. If all 3 cards in hand are unhelpful, use Mulligan to trade them for 3 fresh cards.';

  if (turnPhase === 'PLAY_PHASE') {
    stepNumber = 2;
    const expectedMrna = expectedDna ? DNA_TO_MRNA[expectedDna] : null;
    if (basePlayedThisTurn === 0 && expectedDna && expectedMrna) {
      stepTitle = `Transcribe DNA ${expectedDna} → mRNA ${expectedMrna}`;
      stepBody = `Look at the glowing slot on your DNA strip (${expectedDna}). Play mRNA ${expectedMrna} from your hand (remember: Uracil U replaces Thymine T!). You can play up to 3 matching cards in exact left-to-right order, or click End Turn.`;
    } else if (expectedDna && expectedMrna) {
      stepTitle = `Nice Transcription! Next DNA Base is ${expectedDna}`;
      stepBody = `Keep chaining matching mRNA cards (need ${expectedMrna} next, max 3 per turn), play an Action card, or click "End Turn" when ready.`;
    }
  } else if (turnPhase === 'DECODE_CODON') {
    stepNumber = 3;
    const codonLabel = pendingCodonBases ? pendingCodonBases.join(' - ') : 'your 3-base codon';
    stepTitle = `Translate Codon ${codonLabel}`;
    stepBody = `You finished a 3-letter mRNA codon! Click the matching row for ${codonLabel} in the Mini Decoder Menu on the right to snap its Amino Acid bead onto your polypeptide string.`;
  } else if (turnPhase === 'DISCARD_PHASE') {
    stepNumber = 4;
    stepTitle = 'Hand Limit: Discard 1 Card';
    stepBody = `You ended with ${handCount} cards. Click 1 unwanted card in your hand to discard it face-up so you finish your turn with at most 3 cards.`;
  } else if (turnPhase === 'READY_TO_SHOUT') {
    stepNumber = 4;
    stepTitle = 'Complete the Polypeptide!';
    stepBody = 'All codons decoded and the Red STOP bead is attached. Click "SHOUT PROTEIN!" to win!';
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22 }}
      className="rounded-xl bg-[var(--rr-board-bg)] text-[var(--rr-board-text)] border border-[var(--rr-board-border)] px-4 py-3 shadow-md flex flex-wrap items-start justify-between gap-3"
    >
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <div className="w-8 h-8 rounded-lg bg-[var(--rr-accent)] text-[var(--rr-accent-text)] flex items-center justify-center shrink-0 mt-0.5">
          <Compass className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--rr-board-muted)]">
            <span>Turn 1 Quick Guide</span>
            <span aria-hidden="true">·</span>
            <span className="font-bold text-[var(--rr-board-text)] tabular-nums">
              Step {stepNumber} of 4
            </span>
          </div>
          <p className="text-sm font-display font-bold mt-0.5">{stepTitle}</p>
          <p className="text-xs text-[var(--rr-board-muted)] leading-relaxed mt-0.5">{stepBody}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        className="whitespace-nowrap shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--rr-board-border)] text-xs font-semibold text-[var(--rr-board-muted)] hover:text-[var(--rr-board-text)] hover:bg-black/5 transition cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
        Skip Guide
      </button>
    </motion.div>
  );
}
