import { Award, RotateCcw, Settings2 } from 'lucide-react';
import { CODON_BY_ID } from '../game/constants';
import type { Player } from '../game/types';
import { ConfettiBurst } from './ConfettiBurst';
import { PolypeptideString } from './PolypeptideString';

interface VictoryModalProps {
  winner: Player;
  players: Player[];
  turnNumber: number;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
  canPlayAgain?: boolean;
  backLabel?: string;
}

export function VictoryModal({
  winner,
  players,
  turnNumber,
  onPlayAgain,
  onBackToSetup,
  canPlayAgain = true,
  backLabel = 'Change Setup',
}: VictoryModalProps) {
  const totalCodons = winner.strip.codons.length;
  const totalBases = winner.strip.dnaBases.length;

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

      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-[#D8CBB0] bg-[#FAF8F2] text-[#18221F] shadow-2xl my-auto">
        {/* Top Banner */}
        <div className="bg-[#11352E] px-6 py-6 text-[#FAF7F0]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F5D27A]">
            <Award className="h-4 w-4" aria-hidden="true" />
            <span>Polypeptide Complete · Turn {turnNumber}</span>
          </div>
          <h2
            id="victory-title"
            className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight"
          >
            &ldquo;PROTEIN!&rdquo; — {winner.name} Wins
          </h2>
          <p className="mt-1.5 text-sm text-[#CBE0D9]">
            All {totalBases} DNA bases transcribed, all {totalCodons} codons decoded, and the Red
            STOP bead locked onto the polypeptide chain.
          </p>

          <div className="mt-5 flex justify-center rounded-xl border border-white/12 bg-[#0B231F] py-4 px-4 overflow-x-auto">
            <PolypeptideString beads={winner.beads} totalSlots={totalCodons} />
          </div>
        </div>

        {/* Central Dogma Synthesis Breakdown */}
        <div className="space-y-5 px-6 py-5">
          <div>
            <h3 className="font-display text-sm font-bold text-[#14201C]">
              Synthesized Protein Summary ({winner.strip.label})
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
            <h3 className="font-display text-sm font-bold text-[#14201C]">Final Table Standings</h3>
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
                    <span className="text-[#667670]">{p.strip.label}</span>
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

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E1D8C5] bg-[#F5F0E3] px-6 py-4">
          <button
            type="button"
            onClick={onBackToSetup}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D4C8AE] bg-white px-4 py-2.5 text-xs font-semibold text-[#2E3C37] hover:bg-[#EFEAE0] whitespace-nowrap cursor-pointer"
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
            {backLabel}
          </button>
          {canPlayAgain ? (
            <button
              type="button"
              onClick={onPlayAgain}
              className="inline-flex items-center gap-2 rounded-lg bg-[#133830] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1B4C41] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Play Again
            </button>
          ) : (
            <span className="text-xs font-semibold text-[#54635E]">
              Waiting for room host to start a rematch…
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
