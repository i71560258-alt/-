import type { AppView } from '../types/exam';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onQuickStart: () => void;
}

const NAV_ITEMS: { id: Exclude<AppView, 'runner'>; label: string }[] = [
  { id: 'catalog', label: 'Фанҳо' },
  { id: 'tickets', label: 'Билетҳо' },
  { id: 'builder', label: 'Сохтани тест' },
  { id: 'results', label: 'Натиҷаҳо' },
];

export function Header({ activeView, onNavigate, onQuickStart }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          className="font-editorial cursor-pointer text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 rounded-md"
        >
          ИмтиҳонГоҳ
        </button>

        <nav
          aria-label="Навигатсияи асосӣ"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded-xs ${
                  isActive
                    ? 'border-blue-700 text-slate-900 font-semibold'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onQuickStart}
            className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            Оғози санҷиш
          </button>
        </div>
      </div>

      <nav
        aria-label="Навигатсияи мобилӣ"
        className="flex md:hidden items-center justify-around border-t border-slate-100 bg-white px-2 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isActive ? 'bg-blue-50 text-blue-800 font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
