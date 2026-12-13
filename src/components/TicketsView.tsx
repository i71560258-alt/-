import { useState } from 'react';
import { Shuffle, Eye, EyeOff, CheckCircle2, RotateCcw } from 'lucide-react';
import type { ExamTicket, SubjectCategory } from '../types/exam';

interface TicketsViewProps {
  tickets: ExamTicket[];
}

const TICKET_FILTERS: { id: SubjectCategory; label: string }[] = [
  { id: 'all', label: 'Ҳамаи билетҳо' },
  { id: 'exact', label: 'Фанҳои дақиқ' },
  { id: 'humanities', label: 'Гуманитарӣ' },
  { id: 'languages', label: 'Забонҳо' },
];

export function TicketsView({ tickets }: TicketsViewProps) {
  const [filter, setFilter] = useState<SubjectCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(tickets[0]?.id || '');
  const [revealedKeys, setRevealedKeys] = useState<Record<string, boolean>>({});
  const [masteredIds, setMasteredIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('imtihongoh_mastered_tickets_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const filteredTickets = tickets.filter(
    (t) => filter === 'all' || t.category === filter,
  );

  const activeTicket =
    filteredTickets.find((t) => t.id === selectedId) || filteredTickets[0];

  const handleDrawRandom = () => {
    if (filteredTickets.length === 0) return;
    const pool =
      filteredTickets.length > 1
        ? filteredTickets.filter((t) => t.id !== activeTicket?.id)
        : filteredTickets;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) {
      setSelectedId(pick.id);
      setRevealedKeys({});
    }
  };

  const toggleReveal = (key: string) => {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleMastered = (ticketId: string) => {
    setMasteredIds((prev) => {
      const next = { ...prev, [ticketId]: !prev[ticketId] };
      try {
        localStorage.setItem(
          'imtihongoh_mastered_tickets_v1',
          JSON.stringify(next),
        );
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const masteredCount = tickets.filter((t) => masteredIds[t.id]).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Омодагӣ ба имтиҳони шифоҳӣ ва хаттӣ · {masteredCount} аз {tickets.length} билет омӯхта шуд
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-bold text-slate-900">
            Билетҳои имтиҳонӣ
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Билетро тасодуфӣ кашед ё аз рӯйхат интихоб кунед. Аввал худатон ҷавоб диҳед, сипас ҷавоби намунавӣ ва нуктаҳои асосиро санҷед.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDrawRandom}
          className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
        >
          <Shuffle className="h-4 w-4" />
          <span>Кашидани билети тасодуфӣ</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {TICKET_FILTERS.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Ticket Selector List */}
        <aside className="space-y-2.5 lg:col-span-4">
          {filteredTickets.map((ticket) => {
            const isSelected = activeTicket?.id === ticket.id;
            const isMastered = Boolean(masteredIds[ticket.id]);

            return (
              <button
                key={ticket.id}
                type="button"
                onClick={() => {
                  setSelectedId(ticket.id);
                  setRevealedKeys({});
                }}
                className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-mono-tabular font-semibold text-slate-800">
                    Билети №{ticket.number}
                  </span>
                  {isMastered && (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Омода</span>
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {ticket.title}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {ticket.subjectTitle} · {ticket.items.length} савол
                </p>
              </button>
            );
          })}
        </aside>

        {/* Active Ticket Sheet */}
        {activeTicket && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
              <div>
                <p className="text-xs text-slate-500">
                  <span className="font-mono-tabular font-semibold text-slate-800">
                    Билети №{activeTicket.number}
                  </span>{' '}
                  · {activeTicket.subjectTitle}
                </p>
                <h2 className="font-editorial mt-1.5 text-2xl font-semibold text-slate-900">
                  {activeTicket.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => toggleMastered(activeTicket.id)}
                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  masteredIds[activeTicket.id]
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {masteredIds[activeTicket.id] ? (
                  <>
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Омӯхта шуд (бекор кардан)</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Ҳамчун омода қайд кардан</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-6 divide-y divide-slate-200">
              {activeTicket.items.map((item, idx) => {
                const revealKey = `${activeTicket.id}-${idx}`;
                const isRevealed = Boolean(revealedKeys[revealKey]);

                return (
                  <div key={revealKey} className="py-6 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          Саволи {idx + 1}
                        </p>
                        <h3 className="mt-1 text-base font-semibold leading-relaxed text-slate-900 sm:text-lg">
                          {item.prompt}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleReveal(revealKey)}
                        className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                      >
                        {isRevealed ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Пинҳон кардан</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Ҷавоби намунавӣ</span>
                          </>
                        )}
                      </button>
                    </div>

                    {isRevealed && (
                      <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Ҷавоби намунавӣ
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-slate-700">
                            {item.modelAnswer}
                          </p>
                        </div>

                        {item.keyPoints.length > 0 && (
                          <div className="border-t border-slate-200 pt-3">
                            <p className="text-xs font-semibold text-slate-900">
                              Нуктаҳои калидӣ барои баҳои баланд
                            </p>
                            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-xs leading-relaxed text-slate-700">
                              {item.keyPoints.map((kp, kIdx) => (
                                <li key={kIdx}>{kp}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
