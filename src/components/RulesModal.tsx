import { useState } from 'react';
import { Printer, X } from 'lucide-react';
import { ALL_CODONS, CHALLENGE_DNA_STRIPS, DNA_STRIPS, MUTATION_INFO } from '../game/constants';
import { SAMPLE_TURN_STEPS } from '../game/outreachData';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  onOpenPrintableKit?: () => void;
}

type RulesTab = 'turn' | 'biology' | 'strips';

export function RulesModal({ open, onClose, onOpenPrintableKit }: RulesModalProps) {
  const [tab, setTab] = useState<RulesTab>('turn');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#D8CBB0] bg-[#FAF8F2] text-[#18221F] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E1D8C5] px-6 py-4">
          <div>
            <h2 id="rules-modal-title" className="font-display text-xl font-bold text-[#14201C]">
              Ribosome Race · Game Guide &amp; Rules
            </h2>
            <p className="text-xs text-[#54635E]">
              Central Dogma of Molecular Biology · Standard &amp; Challenge Modes
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules guide"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#DCD2BC] text-[#35443F] hover:bg-[#EFEAE0] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="border-b border-[#E1D8C5] bg-[#F2ECE0] px-6 py-2.5">
          <div className="inline-flex rounded-lg bg-[#E4DAC6] p-1">
            {(
              [
                ['turn', 'How a Turn Works'],
                ['biology', 'Base Pairing & Codons'],
                ['strips', 'DNA Strips & Actions'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  tab === id
                    ? 'bg-[#133830] text-white shadow-sm'
                    : 'text-[#3F4E49] hover:text-[#14201C]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#2A3733]">
          {tab === 'turn' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  Goal, Who Goes First &amp; Reset
                </h3>
                <p className="mt-1 text-sm text-[#3F4E49]">
                  <strong>Goal:</strong> Transcribe every base on your Ghanaian protein DNA strip
                  from left to right (12 bases / 4 codons in <strong>JHS Standard Mode</strong>, or
                  15 bases / 5 codons in <strong>SHS Challenge Mode</strong>), decode each 3-base
                  codon on the Mini Decoder Menu, and snap all Amino Acid beads ending with the Red
                  STOP bead. First to finish shouts <strong>PROTEIN!</strong> and wins.
                </p>
                <p className="mt-1.5 text-xs text-[#54635E]">
                  <strong>Who goes first:</strong> Player 1 starts (or youngest player at a physical
                  table) and play moves clockwise. <strong>Reset:</strong> Tap{' '}
                  <em>Play Again (Reset)</em> or <em>New Deal</em> to reset in under 5 seconds.
                </p>
              </div>

              <div className="space-y-3 border-t border-[#E4DCC9] pt-4">
                <div>
                  <div className="font-mono text-xs font-bold text-[#15803D]">
                    Step 1 · Draw 1 Card (or Mulligan)
                  </div>
                  <p className="mt-0.5 text-sm text-[#3F4E49]">
                    Click the face-down mRNA Draw Deck to pick 1 card (bringing your hand to 4
                    cards). If your entire hand is unhelpful for your upcoming bases, spend your
                    turn on a <strong>Mulligan</strong>: discard your hand and draw 3 fresh cards.
                  </p>
                </div>

                <div>
                  <div className="font-mono text-xs font-bold text-[#15803D]">
                    Step 2 · Play Matching Cards in Exact Order
                  </div>
                  <p className="mt-0.5 text-sm text-[#3F4E49]">
                    Look at the next empty DNA base from left to right. Click 1, 2, or 3 matching
                    mRNA cards in exact order to lay them below your DNA strip. Every time you
                    finish a 3-card codon, click its matching Amino Acid row on the{' '}
                    <strong>Mini Decoder Menu</strong> to snap that bead onto your string.
                  </p>
                </div>

                <div>
                  <div className="font-mono text-xs font-bold text-[#15803D]">
                    Step 3 · Check Hand Limit (Max 3 Cards)
                  </div>
                  <p className="mt-0.5 text-sm text-[#3F4E49]">
                    If you played at least 1 card, you hold 3 or fewer cards—simply end your turn.
                    If you couldn&apos;t play any cards and still hold 4 cards, discard 1 unwanted
                    card face-up into the Discard Pile so you end with 3 cards. When the draw pile
                    runs empty, the Discard Pile automatically shuffles back in.
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#C6D8D1] bg-[#EEF6F3] p-3.5">
                <div className="font-display text-sm font-bold text-[#133830]">
                  One Sample Turn (Ama&apos;s Opening Turn)
                </div>
                <div className="mt-2 space-y-1.5 text-xs text-[#2B3D37]">
                  {SAMPLE_TURN_STEPS.map((s) => (
                    <p key={s.step}>
                      <strong className="font-mono text-[#133830]">
                        {s.step} ({s.actor}):
                      </strong>{' '}
                      {s.detail}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'biology' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  The Golden Base-Pairing Rule (DNA → mRNA)
                </h3>
                <p className="mt-1 text-sm text-[#3F4E49]">
                  During transcription, RNA polymerase builds a complementary mRNA strand where{' '}
                  <strong>Uracil (U)</strong> replaces Thymine (T):
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {[
                    ['T (Thymine)', 'A (Adenine)'],
                    ['A (Adenine)', 'U (Uracil)'],
                    ['G (Guanine)', 'C (Cytosine)'],
                    ['C (Cytosine)', 'G (Guanine)'],
                  ].map(([dna, mrna]) => (
                    <div
                      key={dna}
                      className="flex items-center justify-between rounded-lg border border-[#E1D8C5] bg-white px-3 py-2 text-xs"
                    >
                      <span className="font-mono font-bold text-[#374151]">DNA {dna}</span>
                      <span className="text-[#85928D]">→</span>
                      <span className="font-mono font-bold text-[#15803D]">mRNA {mrna}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E4DCC9] pt-4">
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  Mini Decoder Menu (Standard + Challenge Codons)
                </h3>
                <div className="mt-2 divide-y divide-[#E5DEC9] rounded-xl border border-[#E1D8C5] bg-white">
                  {ALL_CODONS.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-3.5 py-2 text-xs">
                      <span className="font-mono font-bold text-[#14201C] w-16">
                        {c.bases.join(' - ')}
                      </span>
                      <span className="font-semibold text-[#2A3733] flex-1">
                        {c.name} ({c.roleNote}){c.challengeOnly ? ' · Challenge' : ''}
                      </span>
                      <span className="font-mono font-bold text-[#485752]">
                        {c.colorName} ({c.id})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'strips' && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  Standard DNA Template Strips (12 Bases · 4 Codons)
                </h3>
                <div className="mt-2 space-y-2">
                  {DNA_STRIPS.map((strip) => (
                    <div
                      key={strip.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E1D8C5] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#14201C]">Strip {strip.id}</span>
                      <span className="font-mono font-bold text-[#374151]">
                        {strip.codons.map((c) => c.join('-')).join(' | ')}
                      </span>
                      <span className="font-mono font-semibold text-[#15803D]">
                        {strip.expectedProtein.join(' – ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E4DCC9] pt-4">
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  Challenge DNA Template Strips (15 Bases · 5 Codons)
                </h3>
                <div className="mt-2 space-y-2">
                  {CHALLENGE_DNA_STRIPS.map((strip) => (
                    <div
                      key={strip.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E1D8C5] bg-white px-3.5 py-2.5 text-xs"
                    >
                      <span className="font-semibold text-[#14201C]">{strip.label}</span>
                      <span className="font-mono font-bold text-[#374151]">
                        {strip.codons.map((c) => c.join('-')).join(' | ')}
                      </span>
                      <span className="font-mono font-semibold text-[#15803D]">
                        {strip.expectedProtein.join('–')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E4DCC9] pt-4">
                <h3 className="font-display text-base font-bold text-[#14201C]">
                  Mutation &amp; Proofread Repair Cards
                </h3>
                <div className="mt-2 space-y-2.5">
                  {(['POINT_MUTATION', 'FRAMESHIFT', 'REPAIR_ENZYME'] as const).map((key) => {
                    const m = MUTATION_INFO[key];
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-[#E1D8C5] bg-white p-3.5"
                      >
                        <div className="font-display text-sm font-bold text-[#14201C]">
                          {m.title}
                        </div>
                        <p className="mt-0.5 text-xs text-[#3F4E49]">{m.description}</p>
                        <p className="mt-1 text-[11px] text-[#60706A]">
                          Biology note: {m.biologyNote}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E1D8C5] bg-[#F5F0E3] px-6 py-3">
          {onOpenPrintableKit ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPrintableKit();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4C8AE] bg-white px-3.5 py-2 text-xs font-bold text-[#18221F] hover:bg-[#EFEAE0] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              Printable Kit &amp; Q&amp;A Sheet
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#133830] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1A4B40] cursor-pointer"
          >
            Back to Table
          </button>
        </div>
      </div>
    </div>
  );
}
