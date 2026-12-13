import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Printer,
  ArrowLeft,
  Trash2,
  RotateCcw,
  Target,
} from 'lucide-react';
import type { ExamAttempt, ExamMode, ExamSubject } from '../types/exam';
import {
  DEFAULT_POINTS_PER_QUESTION,
  OPTION_LETTERS,
  formatDateTimeTg,
  formatTimer,
} from '../utils/grading';

interface ResultsViewProps {
  attempts: ExamAttempt[];
  subjects: ExamSubject[];
  selectedAttemptId: string | null;
  onSelectAttempt: (id: string | null) => void;
  onClearHistory: () => void;
  onRetakeSubject: (subjectId: string, mode: ExamMode) => void;
  onPracticeMistakes: (subject: ExamSubject) => void;
  onGoCatalog: () => void;
}

function getAttemptPoints(att: ExamAttempt) {
  const ptsPerQ = att.pointsPerQuestion ?? DEFAULT_POINTS_PER_QUESTION;
  const earned = att.earnedPoints ?? att.correctCount * ptsPerQ;
  const maxPts = att.maxPoints ?? att.totalQuestions * ptsPerQ;
  return { ptsPerQ, earned, maxPts };
}

export function ResultsView({
  attempts,
  subjects,
  selectedAttemptId,
  onSelectAttempt,
  onClearHistory,
  onRetakeSubject,
  onPracticeMistakes,
  onGoCatalog,
}: ResultsViewProps) {
  const [modeFilter, setModeFilter] = useState<'all' | ExamMode>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const selectedAttempt = attempts.find((a) => a.id === selectedAttemptId) || null;

  if (selectedAttempt) {
    const subject = subjects.find((s) => s.id === selectedAttempt.subjectId);
    const { ptsPerQ, earned, maxPts } = getAttemptPoints(selectedAttempt);

    const missedQuestions = subject
      ? subject.questions.filter(
          (q) => selectedAttempt.answers[q.id] !== q.correctIndex,
        )
      : [];

    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectAttempt(null)}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Бозгашт ба рӯйхат</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {subject && missedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onPracticeMistakes({
                    ...subject,
                    id: `${subject.id}-mistakes-${Date.now()}`,
                    title: `${subject.title} (Такрори хатоҳо)`,
                    durationMinutes: Math.max(5, missedQuestions.length * 2),
                    questions: missedQuestions,
                  })
                }
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
              >
                <Target className="h-4 w-4" />
                <span>Такрори хатоҳо ({missedQuestions.length})</span>
              </button>
            )}

            {subject && (
              <button
                type="button"
                onClick={() =>
                  onRetakeSubject(subject.id, selectedAttempt.mode)
                }
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Такрори санҷиш</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              <Printer className="h-4 w-4" />
              <span>Чопи варақа</span>
            </button>
          </div>
        </div>

        {/* Printable Protocol Sheet */}
        <article className="print-sheet rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Варақаи расмии санҷиши дониш ·{' '}
                {selectedAttempt.mode === 'exam' ? 'Реҷаи имтиҳон' : 'Реҷаи омӯзиш'} · 1 савол = {ptsPerQ} балл
              </p>
              <h1 className="font-editorial mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                {selectedAttempt.subjectTitle}
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Имтиҳонсупоранда:{' '}
                <strong className="font-semibold text-slate-900">
                  {selectedAttempt.studentName}
                </strong>{' '}
                · {formatDateTimeTg(selectedAttempt.completedAt)}
              </p>
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold shrink-0 ${
                selectedAttempt.passed
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-red-300 bg-red-50 text-red-800'
              }`}
            >
              {selectedAttempt.passed ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Гузашт</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4" />
                  <span>Нагузашт</span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 divide-y divide-slate-200 border-b border-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="py-4 sm:pr-4">
              <p className="text-xs text-slate-500">Балли умумӣ ({ptsPerQ} балл/савол)</p>
              <p className="font-mono-tabular mt-1 text-2xl font-semibold text-blue-800">
                {earned} / {maxPts}
              </p>
            </div>
            <div className="py-4 sm:px-4">
              <p className="text-xs text-slate-500">Ҷавобҳои дуруст</p>
              <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
                {selectedAttempt.correctCount}/{selectedAttempt.totalQuestions} ({selectedAttempt.scorePercent}%)
              </p>
            </div>
            <div className="py-4 sm:px-4">
              <p className="text-xs text-slate-500">Баҳои меъёрӣ</p>
              <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
                {selectedAttempt.grade5} — {selectedAttempt.gradeLabel}
              </p>
            </div>
            <div className="py-4 sm:pl-4">
              <p className="text-xs text-slate-500">Вақти сарфшуда</p>
              <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
                {formatTimer(selectedAttempt.durationSeconds)}
              </p>
            </div>
          </div>

          {/* Question Breakdown */}
          <div className="mt-6 space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-slate-900">
              Таҳлили муфассали саволҳо
            </h2>

            {!subject ? (
              <p className="text-sm text-slate-500">
                Маълумоти саволҳои ин фан дигар дар феҳрист мавҷуд нест.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {subject.questions.map((q, idx) => {
                  const chosenIdx = selectedAttempt.answers[q.id];
                  const isCorrect = chosenIdx === q.correctIndex;
                  const wasSkipped = chosenIdx === undefined;

                  return (
                    <div key={q.id} className="py-5 first:pt-2">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-sm font-semibold text-slate-900">
                          <span className="font-mono-tabular mr-1.5 text-slate-500">
                            {idx + 1}.
                          </span>
                          {q.prompt}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                            isCorrect ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isCorrect ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Дуруст (+{ptsPerQ})</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" />
                              <span>{wasSkipped ? 'Беҷавоб (0)' : 'Нодуруст (0)'}</span>
                            </>
                          )}
                        </span>
                      </div>

                      <div className="mt-2 space-y-1 text-xs">
                        {!wasSkipped && (
                          <p
                            className={
                              isCorrect ? 'text-emerald-800' : 'text-red-700'
                            }
                          >
                            Интихоби шумо:{' '}
                            <strong>
                              {OPTION_LETTERS[chosenIdx]} — {q.options[chosenIdx]}
                            </strong>
                          </p>
                        )}
                        {!isCorrect && (
                          <p className="text-emerald-800">
                            Ҷавоби дуруст:{' '}
                            <strong>
                              {OPTION_LETTERS[q.correctIndex]} —{' '}
                              {q.options[q.correctIndex]}
                            </strong>
                          </p>
                        )}
                        <p className="pt-1 leading-relaxed text-slate-600">
                          Шарҳ: {q.explanation}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </article>
      </div>
    );
  }

  const filteredAttempts = attempts.filter(
    (a) => modeFilter === 'all' || a.mode === modeFilter,
  );

  const avgPercent =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + a.scorePercent, 0) / attempts.length,
        )
      : 0;
  const passedCount = attempts.filter((a) => a.passed).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Таърихи санҷишҳо · 1 савол = 4 балл · Чопи варақаи расмӣ
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-bold text-slate-900">
            Натиҷаҳо ва омор
          </h1>
        </div>

        {attempts.length > 0 && (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Тоза кардани таърих</span>
          </button>
        )}
      </div>

      {confirmClear && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-red-300 bg-red-50 p-4 sm:flex-row sm:items-center"
        >
          <p className="text-sm text-red-900">
            Оё мутмаин ҳастед, ки мехоҳед ҳамаи натиҷаҳои сабтшударо нест кунед?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Бекор кардан
            </button>
            <button
              type="button"
              onClick={() => {
                onClearHistory();
                setConfirmClear(false);
              }}
              className="cursor-pointer rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
            >
              Нест кардан
            </button>
          </div>
        </div>
      )}

      {attempts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <h2 className="font-editorial text-xl font-semibold text-slate-900">
            То ҳол ягон натиҷа сабт нашудааст
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Аз феҳристи фанҳо як имтиҳон ё реҷаи омӯзишро супоред, то балли умумӣ (4 балл/савол), баҳои 5-балла ва таҳлили пурраи саволҳо дар ин ҷо пайдо шавад.
          </p>
          <button
            type="button"
            onClick={onGoCatalog}
            className="cursor-pointer mt-6 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          >
            Гузаштан ба фанҳо
          </button>
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="px-6 py-4">
              <p className="text-xs text-slate-500">Шумораи санҷишҳо</p>
              <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
                {attempts.length}
              </p>
            </div>
            <div className="px-6 py-4">
              <p className="text-xs text-slate-500">Нишондиҳандаи миёна</p>
              <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
                {avgPercent}%
              </p>
            </div>
            <div className="px-6 py-4">
              <p className="text-xs text-slate-500">Бо муваффақият гузаштанд</p>
              <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
                {passedCount} / {attempts.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
            {[
              { id: 'all' as const, label: 'Ҳама' },
              { id: 'exam' as const, label: 'Имтиҳон' },
              { id: 'study' as const, label: 'Омӯзиш' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setModeFilter(tab.id)}
                className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  modeFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3.5">Фан</th>
                  <th className="px-4 py-3.5">Донишҷӯ</th>
                  <th className="px-4 py-3.5">Реҷа</th>
                  <th className="px-4 py-3.5 text-right">Балл</th>
                  <th className="px-4 py-3.5 text-right">Натиҷа</th>
                  <th className="px-4 py-3.5 text-right">Баҳо</th>
                  <th className="px-4 py-3.5">Ҳолат</th>
                  <th className="px-4 py-3.5 text-right">Сана</th>
                  <th className="px-5 py-3.5 text-right">Амал</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAttempts.map((att) => {
                  const { earned, maxPts } = getAttemptPoints(att);
                  return (
                    <tr
                      key={att.id}
                      className="transition-colors hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {att.subjectTitle}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {att.studentName}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {att.mode === 'exam' ? 'Имтиҳон' : 'Омӯзиш'}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right font-semibold text-blue-800">
                        {earned}/{maxPts}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right font-medium text-slate-900">
                        {att.correctCount}/{att.totalQuestions} ({att.scorePercent}%)
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right font-semibold text-slate-900">
                        {att.grade5} ({att.gradeLabel})
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold">
                        {att.passed ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Гузашт</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-red-700">
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Нагузашт</span>
                          </span>
                        )}
                      </td>
                      <td className="font-mono-tabular px-4 py-3.5 text-right text-xs text-slate-500">
                        {formatDateTimeTg(att.completedAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onSelectAttempt(att.id)}
                          className="cursor-pointer text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
                        >
                          Таҳлил ва чоп
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
