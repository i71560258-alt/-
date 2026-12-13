import { useState } from 'react';
import { X, Clock, BookOpenCheck, Shuffle } from 'lucide-react';
import type { ExamMode, ExamSubject } from '../types/exam';
import { DEFAULT_POINTS_PER_QUESTION } from '../utils/grading';

interface LaunchExamModalProps {
  subjects: ExamSubject[];
  initialSubjectId?: string;
  initialMode?: ExamMode;
  defaultStudentName: string;
  onClose: () => void;
  onStart: (
    subject: ExamSubject,
    mode: ExamMode,
    studentName: string,
    shuffle: boolean,
  ) => void;
}

export function LaunchExamModal({
  subjects,
  initialSubjectId,
  initialMode = 'exam',
  defaultStudentName,
  onClose,
  onStart,
}: LaunchExamModalProps) {
  const [selectedId, setSelectedId] = useState(
    initialSubjectId || subjects[0]?.id || '',
  );
  const [mode, setMode] = useState<ExamMode>(initialMode);
  const [studentName, setStudentName] = useState(defaultStudentName);
  const [shuffle, setShuffle] = useState(true);

  const selectedSubject =
    subjects.find((s) => s.id === selectedId) || subjects[0];

  if (!selectedSubject) return null;

  const ptsPerQ = selectedSubject.pointsPerQuestion ?? DEFAULT_POINTS_PER_QUESTION;
  const maxPts = selectedSubject.questions.length * ptsPerQ;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart(
      selectedSubject,
      mode,
      studentName.trim() || 'Донишҷӯ',
      shuffle,
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-exam-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="launch-exam-title"
              className="font-editorial text-xl font-semibold text-slate-900"
            >
              Танзими оғози санҷиш
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Фан ва реҷаи мувофиқро интихоб намоед.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Пӯшидан"
            className="cursor-pointer rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <label
              htmlFor="student-name-input"
              className="block text-sm font-medium text-slate-800"
            >
              Ном ва насаби имтиҳонсупоранда
            </label>
            <input
              id="student-name-input"
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="Масалан: Рустам Сафаров"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="subject-select"
              className="block text-sm font-medium text-slate-800"
            >
              Интихоби фан
            </label>
            <select
              id="subject-select"
              value={selectedSubject.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            >
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.title} ({subj.questions.length} савол)
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-500">
              {selectedSubject.categoryLabel} · {selectedSubject.questions.length} савол ·{' '}
              {selectedSubject.durationMinutes} дақиқа · {ptsPerQ} балл/савол (Ҳадди аксар {maxPts} балл)
            </p>
          </div>

          <div>
            <span className="block text-sm font-medium text-slate-800">
              Реҷаи баргузорӣ
            </span>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('exam')}
                className={`cursor-pointer rounded-lg border p-3.5 text-left transition-colors ${
                  mode === 'exam'
                    ? 'border-blue-700 bg-blue-50/70 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Clock className="h-4 w-4 text-blue-700" />
                  <span>Реҷаи имтиҳон</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Бо вақтсанҷи қатъӣ ва натиҷаи ниҳоӣ пас аз анҷом.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('study')}
                className={`cursor-pointer rounded-lg border p-3.5 text-left transition-colors ${
                  mode === 'study'
                    ? 'border-blue-700 bg-blue-50/70 text-slate-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <BookOpenCheck className="h-4 w-4 text-emerald-700" />
                  <span>Реҷаи омӯзиш</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Санҷиши фаврии ҳар савол бо шарҳи муфассал.
                </p>
              </button>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <Shuffle className="h-4 w-4 text-slate-600" />
              <span className="text-xs font-medium text-slate-800">
                Омехта кардани тартиби саволҳо ва вариантҳо
              </span>
            </div>
            <input
              type="checkbox"
              checked={shuffle}
              onChange={(e) => setShuffle(e.target.checked)}
              className="h-4 w-4 cursor-pointer accent-blue-700"
            />
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Бекор кардан
            </button>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800"
            >
              Оғоз кардан
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
