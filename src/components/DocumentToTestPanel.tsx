import { useRef, useState } from 'react';
import {
  FileText,
  Upload,
  X,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Play,
  BookOpenCheck,
} from 'lucide-react';
import type { ExamMode, ExamSubject, Question } from '../types/exam';
import { OPTION_LETTERS } from '../utils/grading';

interface DocumentToTestPanelProps {
  onGeneratedAndSave: (subject: ExamSubject) => void;
  onLaunchExam: (subject: ExamSubject, mode: ExamMode) => void;
}

interface GeneratedApiResponse {
  examTitle: string;
  description: string;
  questions: Question[];
  error?: string;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} МБ`;
}

export function DocumentToTestPanel({
  onGeneratedAndSave,
  onLaunchExam,
}: DocumentToTestPanelProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [difficulty, setDifficulty] = useState('Омехта');
  const [language, setLanguage] = useState('auto');
  const [durationMinutes, setDurationMinutes] = useState(15);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedSubject, setGeneratedSubject] = useState<ExamSubject | null>(
    null,
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (incoming: FileList | File[]) => {
    setErrorMsg(null);
    const list = Array.from(incoming);
    const allowedExt = ['.pdf', '.docx', '.txt', '.md', '.doc'];
    const valid = list.filter((file) => {
      const lower = file.name.toLowerCase();
      return allowedExt.some((ext) => lower.endsWith(ext));
    });

    if (valid.length < list.length) {
      setErrorMsg(
        'Танҳо файлҳои Word (.docx) ва PDF (.pdf), ё матн (.txt) қабул карда мешаванд.',
      );
    }

    setFiles((prev) => {
      const merged = [...prev];
      for (const f of valid) {
        if (
          merged.length < 3 &&
          !merged.some((m) => m.name === f.name && m.size === f.size)
        ) {
          merged.push(f);
        }
      }
      return merged;
    });
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (files.length === 0) {
      setErrorMsg('Лутфан аввал файли Word (.docx) ё PDF (.pdf) бор кунед.');
      return;
    }

    setIsGenerating(true);
    setProgressText('Ҳуҷҷатҳо ба сервер фиристода мешаванд...');
    try {
      const formData = new FormData();
      files.forEach((file) => formData.append('files', file));
      formData.append('questionCount', String(questionCount));
      formData.append('difficulty', difficulty);
      formData.append('language', language);
      if (customTitle.trim()) {
        formData.append('customTitle', customTitle.trim());
      }

      const response = await fetch('/api/generate-exam-from-file', {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });

      const contentType = response.headers.get('content-type') || '';

      if (contentType.includes('application/json')) {
        const data = (await response.json()) as GeneratedApiResponse;
        if (!response.ok) {
          throw new Error(
            data?.error || 'Ҳангоми таҳлили ҳуҷҷат хатогӣ ба вуҷуд омад.',
          );
        }
        const subject: ExamSubject = {
          id: `doc-${Date.now()}`,
          title: data.examTitle,
          category: 'custom',
          categoryLabel: 'Аз ҳуҷҷат (Word / PDF)',
          description: data.description,
          durationMinutes: Math.max(1, Math.min(180, Number(durationMinutes) || 15)),
          passingPercent: 60,
          accentPattern: 'grid',
          isCustom: true,
          questions: data.questions,
        };
        onGeneratedAndSave(subject);
        setGeneratedSubject(subject);
        return;
      }

      if (!response.ok || !response.body) {
        throw new Error(
          'Сервер дархостро қабул карда натавонист. Лутфан дубора кӯшиш кунед.',
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalResult: GeneratedApiResponse | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          const evt = JSON.parse(trimmed) as {
            type: string;
            message?: string;
            elapsed?: number;
            error?: string;
            data?: GeneratedApiResponse;
          };
          if (evt.type === 'progress' && evt.message) {
            setProgressText(evt.message);
          } else if (evt.type === 'heartbeat' && typeof evt.elapsed === 'number') {
            setProgressText(`Саволҳо тартиб дода мешаванд (${evt.elapsed}с)...`);
          } else if (evt.type === 'error') {
            throw new Error(evt.error || 'Хатогии таҳлили ҳуҷҷат.');
          } else if (evt.type === 'result' && evt.data) {
            finalResult = evt.data;
          }
        }
      }

      if (!finalResult) {
        throw new Error(
          'Ҷавоби пурра аз сервер гирифта нашуд. Лутфан бори дигар кӯшиш кунед.',
        );
      }

      const subject: ExamSubject = {
        id: `doc-${Date.now()}`,
        title: finalResult.examTitle,
        category: 'custom',
        categoryLabel: 'Аз ҳуҷҷат (Word / PDF)',
        description: finalResult.description,
        durationMinutes: Math.max(1, Math.min(180, Number(durationMinutes) || 15)),
        passingPercent: 60,
        accentPattern: 'grid',
        isCustom: true,
        questions: finalResult.questions,
      };

      onGeneratedAndSave(subject);
      setGeneratedSubject(subject);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Пайвастшавӣ бо сервер имконнопазир гардид.';
      if (msg === 'Failed to fetch' || msg.includes('NetworkError')) {
        setErrorMsg(
          'Пайвастшавӣ бо сервер қатъ шуд. Лутфан саҳифаро нав кунед ё бо 1 файл ва 10–15 савол санҷед.',
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setIsGenerating(false);
      setProgressText('');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleGenerate}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div>
          <h2 className="font-editorial text-xl font-semibold text-slate-900">
            Боргузории ҳуҷҷати Word ё PDF барои сохтани тест
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Лексия, конспект ё китоби худро дар шакли <strong className="font-semibold text-slate-800">.docx</strong> ё <strong className="font-semibold text-slate-800">.pdf</strong> бор кунед — низом ба таври худкор саволҳои тестӣ бо 4 вариант (А, Б, В, Г) ва шарҳи дуруст омода месозад.
          </p>
        </div>

        {/* Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-colors ${
            isDragging
              ? 'border-blue-700 bg-blue-50/70'
              : 'border-slate-300 bg-slate-50/70 hover:border-slate-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(e) => {
              if (e.target.files) addFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-blue-700">
            <Upload className="h-5 w-5" />
          </div>

          <p className="mt-3 text-sm font-medium text-slate-900">
            Файли Word (.docx) ё PDF (.pdf)-ро ба ин ҷо кашед ё интихоб кунед
          </p>
          <p className="mt-1 text-xs text-slate-500">
            То 3 файл дар як вақт · Ҳаҷми максималӣ 20 МБ барои ҳар файл
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100"
          >
            Интихоби файл аз компютер / телефон
          </button>
        </div>

        {/* Selected Files List */}
        {files.length > 0 && (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${file.size}`}
                className="flex items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <FileText className="h-4 w-4 shrink-0 text-blue-700" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {file.name}
                    </p>
                    <p className="font-mono-tabular text-xs text-slate-500">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  aria-label={`Ҳазфи ${file.name}`}
                  className="cursor-pointer rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Generation Settings */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-4">
            <label
              htmlFor="doc-exam-title"
              className="block text-xs font-medium text-slate-700"
            >
              Номи тест (ихтиёрӣ — агар холӣ монад, худкор муайян мешавад)
            </label>
            <input
              id="doc-exam-title"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Масалан: Имтиҳон аз фанни Иқтисодиёт"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label
              htmlFor="doc-q-count"
              className="block text-xs font-medium text-slate-700"
            >
              Шумораи саволҳо
            </label>
            <select
              id="doc-q-count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              {[5, 10, 15, 20, 25, 30].map((n) => (
                <option key={n} value={n}>
                  {n} савол
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="doc-difficulty"
              className="block text-xs font-medium text-slate-700"
            >
              Сатҳи душворӣ
            </label>
            <select
              id="doc-difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              <option value="Омехта">Омехта</option>
              <option value="Осон">Осон</option>
              <option value="Миёна">Миёна</option>
              <option value="Душвор">Душвор</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="doc-language"
              className="block text-xs font-medium text-slate-700"
            >
              Забони саволҳо
            </label>
            <select
              id="doc-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            >
              <option value="auto">Мувофиқи ҳуҷҷат (Автоматӣ)</option>
              <option value="uz_cyrl">Ўзбекча (Кирилл)</option>
              <option value="uz_latn">O‘zbekcha (Lotin)</option>
              <option value="tg">Тоҷикӣ</option>
              <option value="ru">Русский</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="doc-duration"
              className="block text-xs font-medium text-slate-700"
            >
              Вақти имтиҳон (дақ)
            </label>
            <input
              id="doc-duration"
              type="number"
              min={1}
              max={180}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="font-mono-tabular mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
            />
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
          <p className="text-xs text-slate-500">
            Ҳар як савол дорои 4 варианти ҷавоб ва шарҳи мухтасар хоҳад буд.
          </p>

          <button
            type="submit"
            disabled={isGenerating || files.length === 0}
            className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{progressText || 'Таҳлили ҳуҷҷат ва сохтани тест...'}</span>
              </>
            ) : (
              <span>Сохтани тест аз ҳуҷҷат</span>
            )}
          </button>
        </div>
      </form>

      {/* Generated Result Preview & Immediate Start */}
      {generatedSubject && (
        <section className="space-y-6 rounded-xl border border-emerald-300 bg-white p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  Тест бо муваффақият сохта ва сабт шуд ({generatedSubject.questions.length} савол · 4 вариантӣ · Ҳадди аксар {generatedSubject.questions.length * 4} балл)
                </span>
              </div>
              <h3 className="font-editorial mt-1.5 text-2xl font-semibold text-slate-900">
                {generatedSubject.title}
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                {generatedSubject.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onLaunchExam(generatedSubject, 'exam')}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>Имтиҳонро оғоз кардан</span>
              </button>
              <button
                type="button"
                onClick={() => onLaunchExam(generatedSubject, 'study')}
                className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
              >
                <BookOpenCheck className="h-4 w-4 text-emerald-700" />
                <span>Реҷаи омӯзиш</span>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-900">
              Пешнамоиши саволҳои сохташуда
            </h4>

            <div className="divide-y divide-slate-200">
              {generatedSubject.questions.map((q, idx) => (
                <div key={q.id} className="py-4 first:pt-0 last:pb-0">
                  <p className="text-sm font-semibold text-slate-900">
                    <span className="font-mono-tabular mr-1.5 text-slate-500">
                      {idx + 1}.
                    </span>
                    {q.prompt}
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect = oIdx === q.correctIndex;
                      return (
                        <div
                          key={oIdx}
                          className={`rounded-lg border px-3 py-2 text-xs ${
                            isCorrect
                              ? 'border-emerald-400 bg-emerald-50/70 font-medium text-emerald-950'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          <span className="mr-1.5 font-semibold">
                            {OPTION_LETTERS[oIdx]})
                          </span>
                          <span>{opt}</span>
                        </div>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-slate-600">
                    Шарҳ: {q.explanation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
