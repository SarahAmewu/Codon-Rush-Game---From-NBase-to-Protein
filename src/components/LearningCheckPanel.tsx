import { useState } from 'react';
import { CheckCircle2, Eye, RotateCcw, XCircle } from 'lucide-react';
import { LEARNING_CHECK_QUESTIONS, type LearningCheckQuestion } from '../game/outreachData';

interface LearningCheckPanelProps {
  defaultLevel?: 'ALL' | 'JHS' | 'SHS';
  compact?: boolean;
}

export function LearningCheckPanel({
  defaultLevel = 'ALL',
  compact = false,
}: LearningCheckPanelProps) {
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'JHS' | 'SHS'>(defaultLevel);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [showAnswerKey, setShowAnswerKey] = useState(false);

  const visibleQuestions: LearningCheckQuestion[] =
    levelFilter === 'ALL'
      ? LEARNING_CHECK_QUESTIONS
      : LEARNING_CHECK_QUESTIONS.filter((q) => q.level === levelFilter);

  const answeredCount = visibleQuestions.filter((q) => answers[q.id] !== undefined).length;
  const correctCount = visibleQuestions.filter((q) => answers[q.id] === q.correctIndex).length;

  const handleSelect = (qId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  const handleReset = () => {
    setAnswers({});
    setShowAnswerKey(false);
  };

  return (
    <div className="space-y-3">
      {/* Filter & Controls Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg bg-[#EAE3D2] p-1">
          {(
            [
              ['ALL', 'All (4)'],
              ['JHS', 'JHS (2)'],
              ['SHS', 'SHS (2)'],
            ] as const
          ).map(([lvl, label]) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded-md px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                levelFilter === lvl
                  ? 'bg-[#133830] text-white shadow-sm'
                  : 'text-[#3C4A45] hover:text-[#14201C]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          {answeredCount > 0 && (
            <span className="font-mono font-bold text-[#133830] tabular-nums">
              Score: {correctCount}/{visibleQuestions.length}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAnswerKey((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D4C8AE] bg-white px-2.5 py-1 text-xs font-semibold text-[#17221E] hover:bg-[#F5F0E3] whitespace-nowrap cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {showAnswerKey ? 'Hide Key' : 'Answer Key'}
          </button>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4C8AE] bg-white px-2.5 py-1 text-xs font-semibold text-[#3C4A45] hover:bg-[#F5F0E3] whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Question Cards */}
      <div className={compact ? 'space-y-2.5' : 'grid grid-cols-1 gap-3 md:grid-cols-2'}>
        {visibleQuestions.map((q, idx) => {
          const picked = answers[q.id];
          const isAnswered = picked !== undefined;
          const isCorrect = picked === q.correctIndex;

          return (
            <div
              key={q.id}
              className="rounded-xl border border-[#DFD5BE] bg-white p-3.5 text-[#17221E]"
            >
              <div className="flex items-baseline justify-between gap-2 text-[11px] font-semibold text-[#55645F]">
                <span>Question {idx + 1}</span>
                <span className="font-mono">{q.level} Level</span>
              </div>
              <p className="mt-1 text-xs font-bold leading-snug text-[#14201C]">{q.question}</p>

              <div className="mt-2.5 space-y-1.5">
                {q.options.map((opt, optIdx) => {
                  const chosen = picked === optIdx;
                  const rightOption = optIdx === q.correctIndex;
                  let style =
                    'border-[#E2DAC7] bg-[#FAF8F2] text-[#22302B] hover:border-[#133830]/50';

                  if (isAnswered) {
                    if (rightOption) {
                      style = 'border-emerald-600 bg-emerald-50 text-emerald-950 font-semibold';
                    } else if (chosen && !rightOption) {
                      style = 'border-rose-500 bg-rose-50 text-rose-950';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelect(q.id, optIdx)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${style}`}
                    >
                      <span>{opt}</span>
                      {isAnswered && rightOption && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-emerald-700"
                          aria-hidden="true"
                        />
                      )}
                      {isAnswered && chosen && !rightOption && (
                        <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {(isAnswered || showAnswerKey) && (
                <div
                  className={`mt-2.5 rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${
                    isAnswered && !isCorrect
                      ? 'border-amber-300 bg-amber-50 text-amber-950'
                      : 'border-emerald-200 bg-emerald-50/70 text-[#18332B]'
                  }`}
                >
                  <div className="font-bold">
                    {isAnswered
                      ? isCorrect
                        ? 'Correct! '
                        : 'Good try! '
                      : 'Expected Answer: '}
                    {q.expectedAnswer}
                  </div>
                  <p className="mt-0.5 text-[#374B44]">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
