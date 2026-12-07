import { useState } from 'react';
import { Award, GraduationCap, Home, RotateCcw } from 'lucide-react';
import { CODON_BY_ID } from '../game/constants';
import type { Player } from '../game/types';
import { ConfettiBurst } from './ConfettiBurst';
import { LearningCheckPanel } from './LearningCheckPanel';
import { PolypeptideString } from './PolypeptideString';

interface VictoryModalProps {
  winner: Player;
  players: Player[];
  turnNumber: number;
  onPlayAgain: () => void;
  onBackToHome: () => void;
  canPlayAgain?: boolean;
  backLabel?: string;
}

export function VictoryModal({
  winner,
  players,
  turnNumber,
  onPlayAgain,
  onBackToHome,
  canPlayAgain = true,
  backLabel = 'Back to Home',
}: VictoryModalProps) {
  const [view, setView] = useState<'summary' | 'check'>('summary');
  const totalCodons = winner.strip.codons.length;
  const totalBases = winner.strip.dnaBases.length;
  const isShsMode = totalCodons >= 5;

  const standings = [...players].sort((a, b) => {
    if (a.id === winner.id) return -1;
    if (b.id === winner.id) return 1;
    const beadDiff = b.beads.length - a.beads.length;
    if (beadDiff !== 0) return beadDiff;
    return b.placedMrna.length - a.placedMrna.length;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <ConfettiBurst />

      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#D8CBB0] bg-[#FAF8F2] text-[#18221F] shadow-2xl my-auto">
        {/* Top Banner */}
        <div className="bg-[#11352E] px-6 py-5 text-[#FAF7F0]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#F5D27A]">
            <span className="inline-flex items-center gap-1.5">
              <Award className="h-4 w-4" aria-hidden="true" />
              Polypeptide Complete · Turn {turnNumber}
            </span>
            <span className="font-mono text-[#CBE0D9]">
              {isShsMode ? 'SHS Challenge Round' : 'JHS Standard Round'}
            </span>
          </div>
          <h2
            id="victory-title"
            className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-tight"
          >
            &ldquo;PROTEIN!&rdquo; — {winner.name} Wins
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#CBE0D9]">
            Synthesized{' '}
            <strong className="font-semibold text-white">
              {winner.strip.proteinTitle ?? winner.strip.label}
            </strong>{' '}
            ({totalBases} DNA bases → {totalCodons} codons).
            {winner.strip.ghanaContext ? ` ${winner.strip.ghanaContext}` : ''}
          </p>

          <div className="mt-4 flex justify-center rounded-xl border border-white/12 bg-[#0B231F] py-3.5 px-4 overflow-x-auto">
            <PolypeptideString beads={winner.beads} totalSlots={totalCodons} />
          </div>
        </div>

        {/* Segmented Switch: Results vs Quick Learning Check */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E1D8C5] bg-[#F2ECE0] px-6 py-2.5">
          <div className="inline-flex rounded-lg bg-[#E4DAC6] p-1">
            <button
              type="button"
              onClick={() => setView('summary')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                view === 'summary'
                  ? 'bg-[#133830] text-white shadow-sm'
                  : 'text-[#3F4E49] hover:text-[#14201C]'
              }`}
            >
              Protein &amp; Standings
            </button>
            <button
              type="button"
              onClick={() => setView('check')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                view === 'check'
                  ? 'bg-[#133830] text-white shadow-sm'
                  : 'text-[#3F4E49] hover:text-[#14201C]'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              Quick Learning Check
            </button>
          </div>
          <span className="hidden sm:inline text-[11px] font-medium text-[#54635E]">
            1-click reset below for the next group
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {view === 'summary' ? (
            <div className="space-y-5">
              <div>
                <h3 className="font-display text-sm font-bold text-[#14201C]">
                  Synthesized Protein Summary ({winner.strip.proteinTitle ?? winner.strip.label})
                </h3>
                <div
                  className={`mt-2 grid grid-cols-2 gap-2 ${
                    totalCodons >= 5 ? 'sm:grid-cols-5' : 'sm:grid-cols-4'
                  }`}
                >
                  {winner.strip.codons.map((dnaCodon, idx) => {
                    const mrnaCodon = winner.placedMrna
                      .slice(idx * 3, idx * 3 + 3)
                      .map((c) => c.base)
                      .join('-');
                    const bead = winner.beads[idx];
                    const entry = bead ? CODON_BY_ID[bead] : null;
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-[#E2DAC7] bg-white p-2.5 text-center"
                      >
                        <div className="font-mono text-[11px] text-[#5B6B65]">
                          DNA {dnaCodon.join('-')}
                        </div>
                        <div className="mt-0.5 font-mono text-xs font-bold text-[#14532D]">
                          mRNA {mrnaCodon}
                        </div>
                        <div className="mt-1 font-display text-xs font-bold text-[#14201C]">
                          {entry ? `${entry.id} (${entry.name})` : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Table Standings */}
              <div>
                <h3 className="font-display text-sm font-bold text-[#14201C]">
                  Final Table Standings
                </h3>
                <div className="mt-2 divide-y divide-[#E5DEC9] rounded-xl border border-[#E1D8C5] bg-white">
                  {standings.map((p, index) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-bold text-[#5C6C66] tabular-nums">
                          #{index + 1}
                        </span>
                        <span className="font-semibold text-[#14201C]">{p.name}</span>
                        <span className="text-[#667670]">
                          {p.strip.proteinTitle ?? p.strip.label}
                        </span>
                      </div>
                      <div className="font-mono font-semibold text-[#1E4A3D] tabular-nums">
                        {p.beads.length}/{p.strip.codons.length} beads · {p.placedMrna.length}/
                        {p.strip.dnaBases.length} bases
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#4C5C57]">
                Answer these quick questions to check what you learned from this round!
              </p>
              <LearningCheckPanel defaultLevel={isShsMode ? 'SHS' : 'JHS'} compact />
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E1D8C5] bg-[#F5F0E3] px-6 py-3.5">
          <div>
            {view === 'summary' ? (
              <button
                type="button"
                onClick={() => setView('check')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#133830]/40 bg-white px-3.5 py-2 text-xs font-bold text-[#133830] hover:bg-[#EEF6F3] whitespace-nowrap cursor-pointer"
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Learning Check
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView('summary')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4C8AE] bg-white px-3.5 py-2 text-xs font-semibold text-[#2E3C37] hover:bg-[#EFEAE0] whitespace-nowrap cursor-pointer"
              >
                Back to Results
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-2 rounded-lg border border-[#133830]/35 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#133830] hover:bg-[#EFEAE0] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              {backLabel}
            </button>
            {canPlayAgain ? (
              <button
                type="button"
                onClick={onPlayAgain}
                className="inline-flex items-center gap-2 rounded-lg bg-[#133830] px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#1B4C41] transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                New Game
              </button>
            ) : (
              <span className="text-xs font-semibold text-[#54635E]">
                Waiting for room host to start a rematch…
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
