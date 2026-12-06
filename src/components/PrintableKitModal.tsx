import { useState } from 'react';
import { BookOpen, ClipboardCheck, Dna, Download, Printer, Scissors, X } from 'lucide-react';
import {
  ALL_CODONS,
  CHALLENGE_DNA_STRIPS,
  DNA_STRIPS,
  MRNA_CARD_STYLE,
  MUTATION_INFO,
} from '../game/constants';
import {
  FACILITATOR_GUIDE_DATA,
  LEARNING_CHECK_QUESTIONS,
  MEASURABLE_LEARNING_OUTCOMES,
  SAMPLE_TURN_STEPS,
} from '../game/outreachData';
import type { MrnaBase } from '../game/types';

interface PrintableKitModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type KitTab = 'strips' | 'cards' | 'facilitator' | 'qa';

const CLASSROOM_QA = [
  {
    q: 'How does Ribosome Race model the Central Dogma of Molecular Biology?',
    a: 'Information flows from DNA → mRNA → Protein. Matching mRNA cards to your DNA template strip models Transcription (normally performed by RNA Polymerase), and using the 3-letter Mini Decoder Menu to link Amino Acid beads models Translation at the Ribosome.',
  },
  {
    q: 'Why does the mRNA card deck contain Uracil (U) instead of Thymine (T)?',
    a: 'RNA uses Uracil (U) in place of Thymine (T). Whenever the DNA template reads Adenine (A), the complementary mRNA card is Uracil (U). DNA Thymine (T) still pairs with mRNA Adenine (A), and G pairs with C.',
  },
  {
    q: 'Why does every DNA strip start with T-A-C and end with A-T-T?',
    a: 'DNA T-A-C transcribes to mRNA A-U-G (Methionine), the universal Start Codon that tells the ribosome where to begin translation. DNA A-T-T transcribes to mRNA U-A-A, a Stop Codon that signals release of the finished polypeptide.',
  },
  {
    q: 'What is the biological difference between a Point Mutation and a Frameshift?',
    a: 'A Point Mutation alters a single nucleotide (modeled by swapping 1 card). A Frameshift inserts or deletes bases so the 3-base reading frame shifts downstream—disrupting an unfinished codon in progress.',
  },
  {
    q: 'What role does the Proofread / Repair Enzyme card play in real cells?',
    a: 'DNA Polymerase proofreading and cellular DNA repair pathways detect mismatched bases and correct damage before mutations become permanent. In the game, holding Proofread Enzyme automatically blocks an incoming Mutation.',
  },
  {
    q: 'Why are codons read in groups of 3 nucleotides?',
    a: 'With 4 RNA bases (A, U, C, G), single bases (4) or pairs (16) cannot encode all 20 standard amino acids. Triplets yield 4³ = 64 codons—enough for all 20 amino acids plus Start and Stop signals.',
  },
];

const PRINT_BASES: { base: MrnaBase; standardQty: number; challengeQty: number }[] = [
  { base: 'A', standardQty: 19, challengeQty: 22 },
  { base: 'U', standardQty: 15, challengeQty: 15 },
  { base: 'C', standardQty: 9, challengeQty: 15 },
  { base: 'G', standardQty: 8, challengeQty: 15 },
];

export function PrintableKitModal({ isOpen, onClose }: PrintableKitModalProps) {
  const [tab, setTab] = useState<KitTab>('strips');
  const [busyKey, setBusyKey] = useState<'kit' | 'pdf' | 'docx' | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  if (!isOpen) return null;

  const triggerDownload = async (
    key: 'kit' | 'pdf' | 'docx',
    url: string,
    filename: string,
    expectedTypeFragment: string,
  ) => {
    setBusyKey(key);
    setDownloadError(null);
    try {
      const response = await fetch(url, { credentials: 'same-origin' });
      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok || !contentType.includes(expectedTypeFragment)) {
        throw new Error(`Could not download ${filename}. Please try again.`);
      }
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
    } catch (err: unknown) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed. Please try again.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div
      className="printable-kit-overlay fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="printable-kit-title"
    >
      <div className="printable-kit-sheet w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-[#FAF8F2] text-[#161816] border-2 border-[#D6CFC0] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="no-print px-6 py-4 bg-[#12332D] text-[#F8F6F0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#FACC15]">
              Classroom Tabletop Kit &amp; Presentation Handout
            </p>
            <h2 id="printable-kit-title" className="text-xl font-display font-bold">
              Printable Ribosome Race Kit
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                void triggerDownload(
                  'docx',
                  '/api/guide/docx',
                  'Ribosome_Race_Physical_Game_Guide.docx',
                  'wordprocessingml',
                )
              }
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 disabled:opacity-55 text-[#FAF8F2] text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {busyKey === 'docx' ? 'Saving...' : 'Word (.docx)'}
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                void triggerDownload(
                  'pdf',
                  '/api/guide/pdf',
                  'Ribosome_Race_Physical_Game_Guide.pdf',
                  'application/pdf',
                )
              }
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 disabled:opacity-55 text-[#FAF8F2] text-xs font-bold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {busyKey === 'pdf' ? 'Saving...' : 'Guide PDF'}
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() =>
                void triggerDownload(
                  'kit',
                  '/api/printable-kit/pdf',
                  'Ribosome_Race_Printable_Kit.pdf',
                  'application/pdf',
                )
              }
              className="whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EAB308] hover:bg-[#FACC15] disabled:opacity-55 text-[#111827] text-xs font-bold transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {busyKey === 'kit' ? 'Creating PDF...' : 'Print / Save PDF'}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close printable kit"
              className="p-2 rounded-lg text-[#D8ECE6] hover:bg-white/10 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {downloadError && (
          <div
            role="alert"
            className="no-print mx-6 mt-3 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-900"
          >
            {downloadError}
          </div>
        )}

        {/* Tabs */}
        <div className="no-print px-6 pt-3 pb-2 bg-[#EFECE3] border-b border-[#D6CFC0] flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'strips', label: 'DNA Strips & Decoder', icon: Dna },
              { id: 'cards', label: 'Cut-Out Card Sheet', icon: Scissors },
              { id: 'facilitator', label: 'Facilitator & Check', icon: ClipboardCheck },
              { id: 'qa', label: 'Presentation Q&A', icon: BookOpen },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={[
                  'whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer',
                  active
                    ? 'bg-[#12332D] text-[#FAF8F2]'
                    : 'bg-white text-[#3F4A44] border border-[#D6CFC0] hover:bg-[#FAF8F2]',
                ].join(' ')}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm leading-relaxed">
          {/* Print Header visible only on printed pages */}
          <div className="hidden print:block border-b-2 border-[#161816] pb-3 mb-4">
            <h1 className="text-2xl font-display font-extrabold">
              RIBOSOME RACE — Classroom Tabletop Kit
            </h1>
            <p className="text-xs text-[#4B554E] mt-1">
              The Central Dogma Card &amp; Bead Game · 2–4 Players · Transcription (DNA → mRNA) &amp;
              Translation (Codon → Amino Acid)
            </p>
          </div>

          {tab === 'strips' && (
            <>
              <section className="print-avoid-break">
                <h3 className="text-base font-display font-bold mb-2">
                  Standard DNA Template Strips (12 Bases · 4 Codons)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {DNA_STRIPS.map((strip) => (
                    <div
                      key={strip.id}
                      className="rounded-xl border-2 border-dashed border-[#A89F8D] bg-white p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-1 gap-2">
                        <span>{strip.label}</span>
                        <span className="font-mono text-[#4B554E]">
                          {strip.expectedProtein.join(' – ')}
                        </span>
                      </div>
                      {strip.proteinTitle && (
                        <p className="text-[11px] font-semibold text-[#15803D] mb-2">
                          Ghana Mission: {strip.proteinTitle}
                        </p>
                      )}
                      <div className="grid grid-cols-4 gap-1.5">
                        {strip.codons.map((codon, idx) => (
                          <div
                            key={`${strip.id}-${idx}`}
                            className="rounded-lg border border-[#D6CFC0] bg-[#FAF8F2] px-2 py-1.5 text-center"
                          >
                            <div className="text-[10px] font-mono uppercase text-[#647068]">
                              {idx === 0 ? 'Start' : idx === 3 ? 'Stop' : `C${idx + 1}`}
                            </div>
                            <div className="font-mono font-bold tracking-widest text-sm">
                              {codon.join('-')}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="print-avoid-break">
                <h3 className="text-base font-display font-bold mb-2">
                  SHS Challenge DNA Template Strips (15 Bases · 5 Codons)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CHALLENGE_DNA_STRIPS.map((strip) => (
                    <div
                      key={strip.id}
                      className="rounded-xl border-2 border-dashed border-[#A89F8D] bg-white p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold mb-1 gap-2">
                        <span>{strip.label}</span>
                        <span className="font-mono text-[11px] text-[#4B554E]">
                          {strip.expectedProtein.join('–')}
                        </span>
                      </div>
                      {strip.proteinTitle && (
                        <p className="text-[11px] font-semibold text-[#15803D] mb-2">
                          Ghana Mission: {strip.proteinTitle}
                        </p>
                      )}
                      <div className="grid grid-cols-5 gap-1">
                        {strip.codons.map((codon, idx) => (
                          <div
                            key={`${strip.id}-${idx}`}
                            className="rounded-md border border-[#D6CFC0] bg-[#FAF8F2] px-1 py-1 text-center"
                          >
                            <div className="font-mono font-bold text-xs">{codon.join('-')}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="print-avoid-break">
                <h3 className="text-base font-display font-bold mb-2">
                  Shared Mini Decoder Menu &amp; Golden Base-Pairing Rule
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-xl border border-[#D6CFC0] bg-white p-4">
                    <p className="text-xs font-mono uppercase tracking-[0.14em] text-[#4B554E] mb-2">
                      DNA → mRNA Pairing
                    </p>
                    <ul className="space-y-1.5 font-mono text-xs font-bold">
                      <li>DNA T (Thymine) → mRNA A (Adenine)</li>
                      <li>DNA A (Adenine) → mRNA U (Uracil)</li>
                      <li>DNA G (Guanine) → mRNA C (Cytosine)</li>
                      <li>DNA C (Cytosine) → mRNA G (Guanine)</li>
                    </ul>
                  </div>

                  <div className="md:col-span-2 rounded-xl border border-[#D6CFC0] bg-white overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#EFECE3] text-[#4B554E] font-mono uppercase">
                        <tr>
                          <th className="py-2 px-3">mRNA Codon</th>
                          <th className="py-2 px-3">Amino Acid</th>
                          <th className="py-2 px-3">Bead</th>
                          <th className="py-2 px-3">Tier</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#ECE7DC]">
                        {ALL_CODONS.map((entry) => (
                          <tr key={entry.id}>
                            <td className="py-1.5 px-3 font-mono font-bold">
                              {entry.bases.join(' - ')}
                            </td>
                            <td className="py-1.5 px-3 font-semibold">{entry.name}</td>
                            <td className="py-1.5 px-3 font-bold">
                              {entry.colorName} ({entry.id})
                            </td>
                            <td className="py-1.5 px-3 text-[#4B554E]">
                              {entry.challengeOnly ? 'Challenge' : 'Standard'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </section>
            </>
          )}

          {tab === 'cards' && (
            <>
              <section className="print-avoid-break">
                <h3 className="text-base font-display font-bold mb-1">
                  mRNA Nucleotide Card Templates (Print &amp; Cut)
                </h3>
                <p className="text-xs text-[#4B554E] mb-3">
                  Standard Deck: 60 cards total · Challenge Deck: 76 cards total. Cut along the
                  dashed borders or label index cards using the quantities below.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {PRINT_BASES.map(({ base, standardQty, challengeQty }) => {
                    const style = MRNA_CARD_STYLE[base];
                    return (
                      <div
                        key={base}
                        className="rounded-xl border-2 border-dashed border-[#8E8677] bg-white p-3 flex flex-col justify-between min-h-[158px]"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono font-bold text-[#4B554E]">
                          <span>mRNA</span>
                          <span>{base}</span>
                        </div>
                        <div className="text-center my-2">
                          <div className="text-4xl font-display font-extrabold">{base}</div>
                          <div className="text-xs font-bold mt-0.5">{style.name}</div>
                          <div className="text-[11px] text-[#4B554E]">{style.pillText}</div>
                        </div>
                        <div className="text-[10px] font-mono text-center border-t border-[#ECE7DC] pt-1.5 text-[#4B554E]">
                          Std: ×{standardQty} · Chg: ×{challengeQty}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="print-avoid-break">
                <h3 className="text-base font-display font-bold mb-2">
                  Mutation &amp; Repair Action Cards (3 Copies Each in Deck)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['POINT_MUTATION', 'FRAMESHIFT', 'REPAIR_ENZYME'] as const).map((key) => {
                    const info = MUTATION_INFO[key];
                    return (
                      <div
                        key={key}
                        className="rounded-xl border-2 border-dashed border-[#8E8677] bg-white p-3.5 flex flex-col justify-between"
                      >
                        <div>
                          <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#4B554E]">
                            {key === 'REPAIR_ENZYME' ? 'Repair Card · ×3' : 'Mutation Card · ×3'}
                          </p>
                          <h4 className="font-display font-bold text-base mt-0.5">{info.title}</h4>
                          <p className="text-xs text-[#2D3530] mt-1.5">{info.description}</p>
                        </div>
                        <p className="text-[11px] text-[#4B554E] italic border-t border-[#ECE7DC] pt-2 mt-3">
                          {info.biologyNote}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {tab === 'facilitator' && (
            <div className="space-y-5">
              <div className="rounded-xl bg-[#EFECE3] border border-[#D6CFC0] p-4">
                <h3 className="text-base font-display font-bold">
                  Ghana Outreach Facilitator Guide &amp; Learning Check Answer Key
                </h3>
                <p className="text-xs text-[#4B554E] mt-1">
                  Ready for Academic City Open Days, Parents&apos; Evenings, and JHS/SHS school
                  visits. Included automatically when you click <strong>Print / Save PDF</strong>.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#D6CFC0] bg-white p-3.5 space-y-1.5">
                  <p className="font-mono uppercase tracking-[0.12em] text-[#15803D] font-bold">
                    Session Logistics
                  </p>
                  <p>
                    <strong>Audience:</strong> {FACILITATOR_GUIDE_DATA.targetAudience}
                  </p>
                  <p>
                    <strong>Players:</strong> {FACILITATOR_GUIDE_DATA.players}
                  </p>
                  <p>
                    <strong>Play Time:</strong> {FACILITATOR_GUIDE_DATA.roundTime}
                  </p>
                  <p>
                    <strong>Reset Time:</strong> {FACILITATOR_GUIDE_DATA.resetTime}
                  </p>
                  <p>
                    <strong>Equipment / Internet:</strong> {FACILITATOR_GUIDE_DATA.equipmentNeeds}
                  </p>
                </div>

                <div className="rounded-xl border border-[#D6CFC0] bg-white p-3.5 space-y-2">
                  <p className="font-mono uppercase tracking-[0.12em] text-[#15803D] font-bold">
                    Measurable Learning Outcomes
                  </p>
                  <ul className="space-y-1.5">
                    {MEASURABLE_LEARNING_OUTCOMES.map((item, idx) => (
                      <li key={idx}>
                        <strong className="text-[#12332D]">{item.level}:</strong> {item.text}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <section>
                <h4 className="text-sm font-display font-bold mb-2">JHS vs SHS Age Adaptations</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {FACILITATOR_GUIDE_DATA.ageAdaptations.map((adapt) => (
                    <div
                      key={adapt.tier}
                      className="rounded-xl border border-[#D6CFC0] bg-white p-3.5"
                    >
                      <p className="font-bold text-[#12332D]">{adapt.tier}</p>
                      <p className="text-[#3D4741] mt-1">{adapt.summary}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h4 className="text-sm font-display font-bold mb-2">
                  Sample First Turn (Ama&apos;s Turn)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                  {SAMPLE_TURN_STEPS.map((s) => (
                    <div key={s.step} className="rounded-xl border border-[#D6CFC0] bg-white p-3">
                      <p className="font-mono font-bold text-[#15803D]">{s.step}</p>
                      <p className="font-semibold text-[#161816] mt-0.5">{s.actor}</p>
                      <p className="text-[#3D4741] mt-1">{s.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h4 className="text-sm font-display font-bold mb-2">
                  Estimated Physical Kit Cost in Ghana Cedis (GHS)
                </h4>
                <div className="rounded-xl border border-[#D6CFC0] bg-white overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#EFECE3] text-[#4B554E] font-mono uppercase">
                      <tr>
                        <th className="py-2 px-3">Kit Item</th>
                        <th className="py-2 px-3 text-right">Est. Cost (GHS)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECE7DC]">
                      {FACILITATOR_GUIDE_DATA.estimatedCostGhs.map((row, idx) => {
                        const isTotal = idx === FACILITATOR_GUIDE_DATA.estimatedCostGhs.length - 1;
                        return (
                          <tr key={row.item} className={isTotal ? 'bg-[#F5F1E6] font-bold' : ''}>
                            <td className="py-1.5 px-3">{row.item}</td>
                            <td className="py-1.5 px-3 text-right font-mono">{row.cost}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              <section>
                <h4 className="text-sm font-display font-bold mb-2">
                  Quick Learning Check &amp; Expected Answers
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {LEARNING_CHECK_QUESTIONS.map((q, idx) => (
                    <div key={q.id} className="rounded-xl border border-[#D6CFC0] bg-white p-3.5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#15803D] font-bold">
                        Check {idx + 1} · {q.level}
                      </p>
                      <p className="font-bold text-[#161816] mt-0.5">{q.question}</p>
                      <p className="mt-1.5 text-[#12332D]">
                        <strong>Expected Answer:</strong> {q.expectedAnswer}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-[#D6CFC0] bg-white p-3.5 text-xs">
                <p className="font-mono uppercase tracking-[0.12em] text-[#15803D] font-bold mb-1.5">
                  Scientific Sources
                </p>
                <ul className="list-disc pl-4 space-y-1 text-[#3D4741]">
                  {FACILITATOR_GUIDE_DATA.scientificSources.map((src) => (
                    <li key={src}>{src}</li>
                  ))}
                </ul>
              </section>
            </div>
          )}

          {tab === 'qa' && (
            <section className="space-y-3">
              <div className="rounded-xl bg-[#EFECE3] border border-[#D6CFC0] p-4">
                <h3 className="text-base font-display font-bold">
                  Class Presentation &amp; Instructor Q&amp;A Cheat Sheet
                </h3>
                <p className="text-xs text-[#4B554E] mt-1">
                  Quick talking points linking every game mechanic directly to Cell &amp; Molecular
                  Biology concepts.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CLASSROOM_QA.map((item, idx) => (
                  <div
                    key={idx}
                    className="print-avoid-break rounded-xl border border-[#D6CFC0] bg-white p-4"
                  >
                    <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#15803D] font-bold">
                      Q{idx + 1}
                    </p>
                    <h4 className="font-display font-bold text-sm mt-0.5 text-[#161816]">
                      {item.q}
                    </h4>
                    <p className="text-xs text-[#3D4741] mt-1.5 leading-relaxed">{item.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
