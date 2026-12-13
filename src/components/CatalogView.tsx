import { useState } from 'react';
import { Search, Trash2, ArrowRight, Plus } from 'lucide-react';
import type { ExamAttempt, ExamMode, ExamSubject, SubjectCategory } from '../types/exam';
import { SubjectArtwork } from './SubjectArtwork';

interface CatalogViewProps {
  subjects: ExamSubject[];
  ticketsCount: number;
  attempts: ExamAttempt[];
  onOpenLaunch: (subjectId?: string, mode?: ExamMode) => void;
  onGoTickets: () => void;
  onGoBuilder: () => void;
  onDeleteCustomSubject: (subjectId: string) => void;
}

const FILTER_TABS: { id: SubjectCategory; label: string }[] = [
  { id: 'all', label: 'Ҳамаи фанҳо' },
  { id: 'exact', label: 'Фанҳои дақиқ' },
  { id: 'humanities', label: 'Гуманитарӣ' },
  { id: 'languages', label: 'Забонҳо' },
  { id: 'custom', label: 'Тестҳои шахсӣ' },
];

export function CatalogView({
  subjects,
  ticketsCount,
  attempts,
  onOpenLaunch,
  onGoTickets,
  onGoBuilder,
  onDeleteCustomSubject,
}: CatalogViewProps) {
  const [filter, setFilter] = useState<SubjectCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const totalQuestions = subjects.reduce((sum, s) => sum + s.questions.length, 0);

  const filteredSubjects = subjects.filter((subject) => {
    const matchesCategory = filter === 'all' || subject.category === filter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      subject.title.toLowerCase().includes(q) ||
      subject.description.toLowerCase().includes(q) ||
      subject.categoryLabel.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 lg:py-10">
      {/* Hero Split */}
      <section className="space-y-8">
        <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-7 sm:p-9 lg:col-span-7">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-wide text-slate-500">
                Низоми имтиҳонӣ · Омодагии академӣ ва санҷиши дониш
              </p>
              <h1 className="font-editorial text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl [text-wrap:balance]">
                Омодагии дақиқ ба имтиҳонҳои донишгоҳӣ ва санҷишҳои тестӣ
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-slate-600">
                Дониши худро дар реҷаи имтиҳони вақтдор бисанҷед, билетҳои шифоҳиро бо ҷавобҳои намунавӣ такрор намоед ва маҷмӯаи тестҳои шахсиро тартиб диҳед.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onOpenLaunch(subjects[0]?.id, 'exam')}
                className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
              >
                <span>Оғози санҷиши фаврӣ</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onGoBuilder}
                className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
              >
                <span>Аз Word / PDF тест сохтан</span>
              </button>
              <button
                type="button"
                onClick={onGoTickets}
                className="cursor-pointer text-sm font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline whitespace-nowrap shrink-0"
              >
                Билетҳои шифоҳӣ
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:col-span-5">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_exam_library_1797178438811.jpg"
                alt="Толори мутолиа ва омодагӣ ба имтиҳон"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-64 w-full object-cover lg:h-full"
              />
            ) : (
              <div className="flex h-64 w-full flex-col items-center justify-center bg-slate-100 p-8 text-center lg:h-full">
                <p className="font-editorial text-xl font-semibold text-slate-800">
                  Муҳити омодагии имтиҳонӣ
                </p>
                <p className="mt-2 text-sm text-slate-500">
                  Тестҳои вақтдор, шарҳи саволҳо ва варақаи расмии натиҷаҳо
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 4-Column KPI Strip */}
        <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500">Фанҳои таълимӣ</p>
            <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
              {subjects.length}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500">Саволҳои санҷишӣ</p>
            <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
              {totalQuestions}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500">Билетҳои шифоҳӣ</p>
            <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
              {ticketsCount}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs text-slate-500">Санҷишҳои анҷомшуда</p>
            <p className="font-mono-tabular mt-1 text-2xl font-semibold text-slate-900">
              {attempts.length}
            </p>
          </div>
        </div>
      </section>

      {/* Catalog Toolbar & Grid */}
      <section className="space-y-6">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-slate-900">
              Феҳристи фанҳои имтиҳонӣ
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Фанни дилхоҳро интихоб карда, санҷиш ё реҷаи омӯзишро оғоз намоед.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Ҷустуҷӯи фан..."
              aria-label="Ҷустуҷӯи фан"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Филтри категорияҳои фан"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onGoBuilder}
            className="cursor-pointer inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Илова кардани тести нав</span>
          </button>
        </div>

        {filteredSubjects.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
            <p className="font-editorial text-lg font-semibold text-slate-900">
              Ягон фан ёфт нашуд
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              Филтр ё калимаи ҷустуҷӯро тағйир диҳед ё тести шахсии худро созед.
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setSearchQuery('');
                }}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Намоиши ҳама
              </button>
              <button
                type="button"
                onClick={onGoBuilder}
                className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
              >
                Сохтани тест
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredSubjects.map((subject) => (
              <article
                key={subject.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
              >
                <SubjectArtwork
                  title={subject.title}
                  coverImage={subject.coverImage}
                  pattern={subject.accentPattern}
                  className="aspect-4/3 w-full border-b border-slate-100"
                />

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate">
                        {subject.categoryLabel} · {subject.questions.length} савол ·{' '}
                        {subject.durationMinutes} дақ
                      </span>
                      {subject.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteCustomSubject(subject.id)}
                          aria-label={`Нест кардани ${subject.title}`}
                          title="Нест кардани тести шахсӣ"
                          className="cursor-pointer rounded p-1 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <h3 className="mt-2 font-editorial text-lg font-semibold leading-snug text-slate-900">
                      {subject.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600">
                      {subject.description}
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenLaunch(subject.id, 'exam')}
                      className="cursor-pointer rounded-lg bg-blue-700 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap"
                    >
                      Имтиҳон
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLaunch(subject.id, 'study')}
                      className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
                    >
                      Реҷаи омӯзиш
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
