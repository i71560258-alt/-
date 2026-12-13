import { useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type {
  DifficultyLevel,
  ExamMode,
  ExamSubject,
  Question,
} from '../types/exam';
import { OPTION_LETTERS } from '../utils/grading';
import { DocumentToTestPanel } from './DocumentToTestPanel';

interface ExamBuilderViewProps {
  customSubjects: ExamSubject[];
  onSaveSubject: (subject: ExamSubject) => void;
  onStartCustomSubject: (subjectId: string) => void;
  onLaunchDirect: (subject: ExamSubject, mode: ExamMode) => void;
  onDeleteCustomSubject: (subjectId: string) => void;
}

interface DraftQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: DifficultyLevel;
}

function createEmptyQuestion(): DraftQuestion {
  return {
    id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    prompt: '',
    options: ['', '', '', ''],
    correctIndex: 0,
    explanation: '',
    difficulty: 'Миёна',
  };
}

export function ExamBuilderView({
  customSubjects,
  onSaveSubject,
  onStartCustomSubject,
  onLaunchDirect,
  onDeleteCustomSubject,
}: ExamBuilderViewProps) {
  const [builderTab, setBuilderTab] = useState<'document' | 'manual'>('document');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [passingPercent, setPassingPercent] = useState(60);
  const [questions, setQuestions] = useState<DraftQuestion[]>([
    createEmptyQuestion(),
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateQuestion = (
    index: number,
    updater: (q: DraftQuestion) => DraftQuestion,
  ) => {
    setQuestions((prev) => prev.map((q, idx) => (idx === index ? updater(q) : q)));
  };

  const handleAddQuestion = () => {
    setQuestions((prev) => [...prev, createEmptyQuestion()]);
  };

  const handleRemoveQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!title.trim()) {
      setErrorMsg('Лутфан номи фан ё имтиҳонро ворид намоед.');
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        setErrorMsg(`Матни саволи №${i + 1} холӣ буда наметавонад.`);
        return;
      }
      if (q.options.some((opt) => !opt.trim())) {
        setErrorMsg(`Ҳамаи 4 варианти саволи №${i + 1}-ро пур кунед.`);
        return;
      }
    }

    const cleanQuestions: Question[] = questions.map((q) => ({
      id: q.id,
      prompt: q.prompt.trim(),
      options: q.options.map((o) => o.trim()),
      correctIndex: q.correctIndex,
      explanation:
        q.explanation.trim() ||
        `Варианти дуруст: ${q.options[q.correctIndex].trim()}.`,
      difficulty: q.difficulty,
    }));

    const newSubject: ExamSubject = {
      id: `custom-${Date.now()}`,
      title: title.trim(),
      category: 'custom',
      categoryLabel: 'Тести шахсӣ',
      description:
        description.trim() ||
        `Маҷмӯаи санҷишии шахсӣ бо ${cleanQuestions.length} савол.`,
      durationMinutes: Math.max(1, Math.min(180, Number(durationMinutes) || 15)),
      passingPercent: Math.max(10, Math.min(100, Number(passingPercent) || 60)),
      accentPattern: 'lattice',
      isCustom: true,
      questions: cleanQuestions,
    };

    onSaveSubject(newSubject);
    setTitle('');
    setDescription('');
    setDurationMinutes(15);
    setPassingPercent(60);
    setQuestions([createEmptyQuestion()]);
    setSuccessMsg(`Имтиҳони «${newSubject.title}» бо муваффақият сабт гардид.`);
  };

  const handleExportJson = (subject: ExamSubject) => {
    const blob = new Blob([JSON.stringify(subject, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${subject.title.replace(/\s+/g, '_')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (
          !parsed ||
          typeof parsed.title !== 'string' ||
          !Array.isArray(parsed.questions) ||
          parsed.questions.length === 0
        ) {
          setErrorMsg('Сохтори файли JSON нодуруст аст.');
          return;
        }
        const imported: ExamSubject = {
          id: `custom-${Date.now()}`,
          title: parsed.title,
          category: 'custom',
          categoryLabel: 'Тести шахсӣ',
          description:
            typeof parsed.description === 'string'
              ? parsed.description
              : 'Имтиҳони воридшуда аз файли JSON.',
          durationMinutes: Number(parsed.durationMinutes) || 15,
          passingPercent: Number(parsed.passingPercent) || 60,
          accentPattern: 'grid',
          isCustom: true,
          questions: parsed.questions.map((q: Question, idx: number) => ({
            id: `imp-${Date.now()}-${idx}`,
            prompt: String(q.prompt || ''),
            options: Array.isArray(q.options)
              ? q.options.map(String)
              : ['А', 'Б', 'В', 'Г'],
            correctIndex: Number(q.correctIndex) || 0,
            explanation: String(q.explanation || 'Шарҳ илова нашудааст.'),
            difficulty:
              q.difficulty === 'Осон' ||
              q.difficulty === 'Миёна' ||
              q.difficulty === 'Душвор'
                ? q.difficulty
                : 'Миёна',
          })),
        };
        onSaveSubject(imported);
        setSuccessMsg(`Имтиҳони «${imported.title}» ворид карда шуд.`);
      } catch {
        setErrorMsg('Хондани файли JSON имконнопазир гардид.');
      } finally {
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Конструктори тестҳо · Табдили Word / PDF ба тест ва сохтани дастӣ
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-bold text-slate-900">
            Сохтани имтиҳон ва бонки саволҳо
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Ҳуҷҷати Word (.docx) ё PDF-ро бор кунед, то тест бо 4 вариант омода шавад, ё саволҳоро дастӣ ворид намоед.
          </p>
        </div>

        <div className="shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>Воридоти JSON</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div
        role="tablist"
        aria-label="Усули сохтани тест"
        className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={builderTab === 'document'}
          onClick={() => setBuilderTab('document')}
          className={`cursor-pointer whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium transition-colors ${
            builderTab === 'document'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Аз Word / PDF сохтан
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={builderTab === 'manual'}
          onClick={() => setBuilderTab('manual')}
          className={`cursor-pointer whitespace-nowrap rounded-md px-4 py-2 text-xs font-medium transition-colors ${
            builderTab === 'manual'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Сохтани дастӣ
        </button>
      </div>

      {builderTab === 'manual' && errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-700" />
          <span>{errorMsg}</span>
        </div>
      )}

      {builderTab === 'manual' && successMsg && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {builderTab === 'document' ? (
            <DocumentToTestPanel
              onGeneratedAndSave={onSaveSubject}
              onLaunchExam={onLaunchDirect}
            />
          ) : (
            <form
              onSubmit={handleSave}
              className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
            >
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="exam-title"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Номи фан ё имтиҳон
                  </label>
                  <input
                    id="exam-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Масалан: Физикаи умумӣ — Қисми 1"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="exam-desc"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Тавсифи кӯтоҳ
                  </label>
                  <input
                    id="exam-desc"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Мавзӯъҳо ва мақсади санҷиш..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="exam-duration"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Давомнокӣ (дақиқа)
                  </label>
                  <input
                    id="exam-duration"
                    type="number"
                    min={1}
                    max={180}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="exam-passing"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Ҳадди гузариш (%)
                  </label>
                  <input
                    id="exam-passing"
                    type="number"
                    min={10}
                    max={100}
                    value={passingPercent}
                    onChange={(e) => setPassingPercent(Number(e.target.value))}
                    className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                  />
                </div>
              </div>

              <div className="space-y-6 border-t border-slate-200 pt-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-editorial text-xl font-semibold text-slate-900">
                    Саволҳо ({questions.length})
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Иловаи савол</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-200">
                  {questions.map((q, qIndex) => (
                    <div key={q.id} className="space-y-4 py-6 first:pt-0">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-sm font-semibold text-slate-900">
                          Саволи №{qIndex + 1}
                        </span>

                        <div className="flex items-center gap-3">
                          <select
                            aria-label={`Сатҳи душвории саволи ${qIndex + 1}`}
                            value={q.difficulty}
                            onChange={(e) =>
                              updateQuestion(qIndex, (prev) => ({
                                ...prev,
                                difficulty: e.target.value as DifficultyLevel,
                              }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-700"
                          >
                            <option value="Осон">Осон</option>
                            <option value="Миёна">Миёна</option>
                            <option value="Душвор">Душвор</option>
                          </select>

                          {questions.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveQuestion(qIndex)}
                              aria-label={`Ҳазфи саволи ${qIndex + 1}`}
                              className="cursor-pointer rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <textarea
                          rows={2}
                          value={q.prompt}
                          onChange={(e) =>
                            updateQuestion(qIndex, (prev) => ({
                              ...prev,
                              prompt: e.target.value,
                            }))
                          }
                          placeholder="Матни саволро нависед..."
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        {q.options.map((opt, oIndex) => (
                          <div key={oIndex} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct-${q.id}`}
                              checked={q.correctIndex === oIndex}
                              onChange={() =>
                                updateQuestion(qIndex, (prev) => ({
                                  ...prev,
                                  correctIndex: oIndex,
                                }))
                              }
                              aria-label={`Варианти ${OPTION_LETTERS[oIndex]} дуруст аст`}
                              className="h-4 w-4 cursor-pointer accent-blue-700"
                            />
                            <span className="text-xs font-semibold text-slate-500">
                              {OPTION_LETTERS[oIndex]}
                            </span>
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) =>
                                updateQuestion(qIndex, (prev) => {
                                  const nextOptions = [...prev.options] as [
                                    string,
                                    string,
                                    string,
                                    string,
                                  ];
                                  nextOptions[oIndex] = e.target.value;
                                  return { ...prev, options: nextOptions };
                                })
                              }
                              placeholder={`Варианти ${OPTION_LETTERS[oIndex]}`}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <input
                          type="text"
                          value={q.explanation}
                          onChange={(e) =>
                            updateQuestion(qIndex, (prev) => ({
                              ...prev,
                              explanation: e.target.value,
                            }))
                          }
                          placeholder="Шарҳи ҷавоби дуруст (ихтиёрӣ)..."
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-700 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
                <button
                  type="submit"
                  className="cursor-pointer rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800"
                >
                  Сабти имтиҳон
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Saved Custom Exams List */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="font-editorial text-lg font-semibold text-slate-900">
              Тестҳои шахсӣ ва аз ҳуҷҷат
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Ҳамаи тестҳои сохташуда дар хотираи браузер нигоҳ дошта мешаванд.
            </p>

            {customSubjects.length === 0 ? (
              <div className="mt-5 rounded-lg border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
                <p className="text-xs text-slate-600">
                  Шумо то ҳол ягон тест насохтаед. Файли Word ё PDF-ро бор кунед ё дастӣ тест созед.
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100">
                {customSubjects.map((subj) => (
                  <div key={subj.id} className="py-3.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-semibold text-slate-900">
                      {subj.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {subj.categoryLabel} · {subj.questions.length} савол ·{' '}
                      {subj.durationMinutes} дақ
                    </p>
                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartCustomSubject(subj.id)}
                        className="cursor-pointer rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                      >
                        Оғоз
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportJson(subj)}
                        className="cursor-pointer inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>JSON</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCustomSubject(subj.id)}
                        aria-label={`Нест кардани ${subj.title}`}
                        className="cursor-pointer ml-auto rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
