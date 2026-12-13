import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import type { ExamAttempt, ExamMode, ExamSubject } from '../types/exam';
import {
  DEFAULT_POINTS_PER_QUESTION,
  OPTION_LETTERS,
  calculateTajikGrade,
  formatTimer,
} from '../utils/grading';

interface ExamRunnerProps {
  subject: ExamSubject;
  mode: ExamMode;
  studentName: string;
  onComplete: (attempt: ExamAttempt) => void;
  onExit: () => void;
}

export function ExamRunner({
  subject,
  mode,
  studentName,
  onComplete,
  onExit,
}: ExamRunnerProps) {
  const totalDurationSeconds = Math.max(60, subject.durationMinutes * 60);
  const pointsPerQuestion = subject.pointsPerQuestion ?? DEFAULT_POINTS_PER_QUESTION;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(totalDurationSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const startedAtRef = useRef(new Date().toISOString());
  const submittedRef = useRef(false);

  const questions = subject.questions;
  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const maxPoints = questions.length * pointsPerQuestion;

  const liveCorrectCount = questions.reduce((sum, q) => {
    return answers[q.id] === q.correctIndex ? sum + 1 : sum;
  }, 0);
  const liveEarnedPoints = liveCorrectCount * pointsPerQuestion;

  const finalizeExam = (finalElapsed: number) => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    let correctCount = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
      }
    }

    const total = questions.length;
    const earnedPoints = correctCount * pointsPerQuestion;
    const scorePercent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const { grade5, label } = calculateTajikGrade(scorePercent);

    const attempt: ExamAttempt = {
      id: `att-${Date.now()}`,
      subjectId: subject.id,
      subjectTitle: subject.title,
      studentName,
      mode,
      startedAt: startedAtRef.current,
      completedAt: new Date().toISOString(),
      durationSeconds: finalElapsed,
      totalQuestions: total,
      correctCount,
      pointsPerQuestion,
      earnedPoints,
      maxPoints: total * pointsPerQuestion,
      scorePercent,
      grade5,
      gradeLabel: label,
      passed: scorePercent >= subject.passingPercent,
      answers,
    };

    onComplete(attempt);
  };

  useEffect(() => {
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (mode === 'exam') {
            window.clearInterval(interval);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [mode]);

  useEffect(() => {
    if (mode === 'exam' && secondsLeft === 0 && !submittedRef.current) {
      finalizeExam(totalDurationSeconds);
    }
  });

  // Keyboard shortcuts: 1-4 options, Left/Right navigation, F to flag
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentQuestion) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < currentQuestion.options.length) {
          if (mode === 'study' && answers[currentQuestion.id] !== undefined) {
            return;
          }
          setAnswers((prev) => ({
            ...prev,
            [currentQuestion.id]: idx,
          }));
        }
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'f') {
        setFlaggedIds((prev) => ({
          ...prev,
          [currentQuestion.id]: !prev[currentQuestion.id],
        }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [answers, currentQuestion, mode, questions.length]);

  if (!currentQuestion) {
    return null;
  }

  const selectedOption = answers[currentQuestion.id];
  const isAnswered = selectedOption !== undefined;
  const isFlagged = Boolean(flaggedIds[currentQuestion.id]);
  const isStudyRevealed = mode === 'study' && isAnswered;

  const handleSelectOption = (optionIndex: number) => {
    if (mode === 'study' && isAnswered) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const toggleFlag = () => {
    setFlaggedIds((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id],
    }));
  };

  const timePercentLeft = Math.max(
    0,
    Math.min(100, (secondsLeft / totalDurationSeconds) * 100),
  );
  const isLowTime = secondsLeft <= 120 || timePercentLeft <= 15;
  const isCriticalTime = secondsLeft <= 45;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* Exam Session Header with Explicit Remaining Time */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {mode === 'exam' ? 'Реҷаи имтиҳон' : 'Реҷаи омӯзиш'} · {studentName} ·{' '}
              <span className="font-mono-tabular font-medium text-slate-700">
                1 савол = {pointsPerQuestion} балл
              </span>
            </p>
            <h1 className="font-editorial truncate text-xl font-semibold text-slate-900">
              {subject.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2 text-sm font-medium ${
                isCriticalTime
                  ? 'border-red-300 bg-red-50 text-red-800'
                  : isLowTime
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-xs text-slate-600">Вақти боқимонда:</span>
                <span className="font-mono-tabular font-semibold">
                  {formatTimer(secondsLeft)}
                </span>
              </div>
              {mode === 'exam' && isLowTime && (
                <span className="text-xs font-semibold">
                  {isCriticalTime ? '· Вақт тамом мешавад' : '· Вақт кам монд'}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setConfirmExit(true)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              Баромадан
            </button>

            <button
              type="button"
              onClick={() => setConfirmFinish(true)}
              className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
            >
              Анҷом додан
            </button>
          </div>
        </div>

        {/* Remaining Time Progress Bar */}
        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
            aria-label="Шкалаи вақти боқимонда"
          >
            <div
              className={`h-full transition-all duration-500 ${
                isCriticalTime
                  ? 'bg-red-600'
                  : isLowTime
                    ? 'bg-amber-500'
                    : 'bg-blue-700'
              }`}
              style={{ width: `${timePercentLeft}%` }}
            />
          </div>
          <span className="font-mono-tabular text-xs text-slate-500 shrink-0">
            Сарфшуда: {formatTimer(elapsedSeconds)}
          </span>
        </div>
      </div>

      {/* Inline Confirmations */}
      {confirmExit && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2.5 text-sm text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Агар ҳоло бароед, пешрафти ҷории ин санҷиш сабт намешавад. Оё мутмаин ҳастед?
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmExit(false)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Идома додан
            </button>
            <button
              type="button"
              onClick={onExit}
              className="cursor-pointer rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-800"
            >
              Бале, баромадан
            </button>
          </div>
        </div>
      )}

      {confirmFinish && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="text-sm text-slate-900">
            {unansweredCount > 0 ? (
              <span>
                Шумо ба{' '}
                <strong className="font-mono-tabular">
                  {answeredCount} аз {questions.length}
                </strong>{' '}
                савол ҷавоб додед ({unansweredCount} савол беҷавоб монд). Мехоҳед имтиҳонро супоред?
              </span>
            ) : (
              <span>
                Ба ҳамаи {questions.length} савол ҷавоб дода шуд. Имтиҳонро барои санҷиш супорем?
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmFinish(false)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Бозгашт ба тест
            </button>
            <button
              type="button"
              onClick={() => finalizeExam(elapsedSeconds)}
              className="cursor-pointer rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
            >
              Тасдиқ ва натиҷа
            </button>
          </div>
        </div>
      )}

      {/* Two-Zone Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Question Stage */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <p className="text-xs font-medium text-slate-500">
              Саволи{' '}
              <span className="font-mono-tabular text-slate-900">
                {currentIndex + 1} / {questions.length}
              </span>{' '}
              · Сатҳ: {currentQuestion.difficulty} ·{' '}
              <span className="font-mono-tabular text-slate-700">
                +{pointsPerQuestion} балл
              </span>
            </p>

            <button
              type="button"
              onClick={toggleFlag}
              className={`cursor-pointer inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isFlagged
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>{isFlagged ? 'Нишонашуда' : 'Нишона гузоштан'}</span>
            </button>
          </div>

          <h2 className="font-editorial mt-6 text-xl font-semibold leading-relaxed text-slate-900 sm:text-2xl">
            {currentQuestion.prompt}
          </h2>

          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Вариантҳои ҷавоб">
            {currentQuestion.options.map((optionText, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOption = currentQuestion.correctIndex === idx;

              let optionStyle =
                'border-slate-200 bg-white text-slate-800 hover:border-slate-400 hover:bg-slate-50';
              let letterStyle = 'border-slate-300 bg-slate-50 text-slate-700';

              if (isStudyRevealed) {
                if (isCorrectOption) {
                  optionStyle = 'border-emerald-500 bg-emerald-50/70 text-emerald-950';
                  letterStyle = 'border-emerald-600 bg-emerald-600 text-white';
                } else if (isSelected && !isCorrectOption) {
                  optionStyle = 'border-red-400 bg-red-50/70 text-red-950';
                  letterStyle = 'border-red-600 bg-red-600 text-white';
                } else {
                  optionStyle = 'border-slate-200 bg-slate-50/50 text-slate-500';
                }
              } else if (isSelected) {
                optionStyle = 'border-blue-700 bg-blue-50/60 text-slate-900';
                letterStyle = 'border-blue-700 bg-blue-700 text-white';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isStudyRevealed}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 disabled:cursor-default ${optionStyle}`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold ${letterStyle}`}
                    >
                      {OPTION_LETTERS[idx] ?? idx + 1}
                    </span>
                    <span className="text-sm font-medium leading-relaxed sm:text-base">
                      {optionText}
                    </span>
                  </div>

                  {isStudyRevealed && isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Дуруст (+{pointsPerQuestion} балл)</span>
                    </span>
                  )}
                  {isStudyRevealed && isSelected && !isCorrectOption && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0">
                      <XCircle className="h-4 w-4" />
                      <span>Нодуруст (0 балл)</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Study Mode Explanation */}
          {isStudyRevealed && (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
              <p className="text-xs font-semibold text-slate-900">
                Шарҳи савол ва асосноккунӣ
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {currentQuestion.explanation}
              </p>
            </div>
          )}

          {/* Question Footer Navigation */}
          <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Қаблӣ</span>
            </button>

            <span className="hidden text-xs text-slate-400 sm:inline">
              1–4 интихоб · ← → гузариш · F нишона
            </span>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                }
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
              >
                <span>Саволи баъдӣ</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmFinish(true)}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
              >
                <span>Супоридани имтиҳон</span>
              </button>
            )}
          </div>
        </section>

        {/* Right Navigator Sidebar */}
        <aside className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4 lg:self-start">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Нақшаи саволҳо
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              <span className="font-mono-tabular font-medium text-slate-800">
                {answeredCount} / {questions.length}
              </span>{' '}
              савол ҷавоб дода шуд
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-blue-700 transition-all duration-200"
                style={{
                  width: `${questions.length > 0 ? (answeredCount / questions.length) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const qAns = answers[q.id];
              const hasAns = qAns !== undefined;
              const flagged = Boolean(flaggedIds[q.id]);

              let btnClass =
                'border-slate-200 bg-white text-slate-700 hover:border-slate-400';

              if (mode === 'study' && hasAns) {
                btnClass =
                  qAns === q.correctIndex
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                    : 'border-red-400 bg-red-50 text-red-800';
              } else if (hasAns) {
                btnClass = 'border-blue-700 bg-blue-50 text-blue-900';
              }

              if (flagged && !hasAns) {
                btnClass = 'border-amber-400 bg-amber-50 text-amber-900';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Саволи ${idx + 1}${flagged ? ' (Нишонашуда)' : ''}`}
                  className={`font-mono-tabular relative cursor-pointer flex h-10 items-center justify-center rounded-lg border text-xs font-semibold transition-colors ${btnClass} ${
                    isCurrent ? 'ring-2 ring-slate-900 ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                  {flagged && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-white bg-amber-500"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span>Арзиши 1 савол</span>
              <span className="font-mono-tabular font-semibold text-slate-900">
                {pointsPerQuestion} балл
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>{mode === 'study' ? 'Балли ҷорӣ' : 'Ҳадди аксари балл'}</span>
              <span className="font-mono-tabular font-semibold text-blue-800">
                {mode === 'study' ? `${liveEarnedPoints} / ${maxPoints}` : maxPoints} балл
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2">
              <span>Ҷавобдодашуда</span>
              <span className="font-mono-tabular font-medium text-slate-900">
                {answeredCount}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Нишонашуда</span>
              <span className="font-mono-tabular font-medium text-amber-700">
                {Object.values(flaggedIds).filter(Boolean).length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>Боқимонда</span>
              <span className="font-mono-tabular font-medium text-slate-600">
                {unansweredCount}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
