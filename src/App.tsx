import { useMemo, useState } from 'react';
import { shuffleExamSubject } from './utils/grading';
import { DEFAULT_EXAMS, DEFAULT_TICKETS } from './data/defaultExams';
import type { AppView, ExamAttempt, ExamMode, ExamSubject } from './types/exam';
import {
  loadAttempts,
  loadCustomExams,
  loadStudentName,
  saveAttempts,
  saveCustomExams,
  saveStudentName,
} from './utils/storage';
import { Header } from './components/Header';
import { CatalogView } from './components/CatalogView';
import { TicketsView } from './components/TicketsView';
import { ExamBuilderView } from './components/ExamBuilderView';
import { ResultsView } from './components/ResultsView';
import { ExamRunner } from './components/ExamRunner';
import { LaunchExamModal } from './components/LaunchExamModal';

interface ActiveSession {
  subject: ExamSubject;
  mode: ExamMode;
  studentName: string;
}

interface LaunchConfig {
  subjectId?: string;
  mode: ExamMode;
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('catalog');
  const [customExams, setCustomExams] = useState<ExamSubject[]>(() =>
    loadCustomExams(),
  );
  const [attempts, setAttempts] = useState<ExamAttempt[]>(() => loadAttempts());
  const [studentName, setStudentName] = useState<string>(() =>
    loadStudentName(),
  );
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(
    null,
  );
  const [launchConfig, setLaunchConfig] = useState<LaunchConfig | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(
    null,
  );

  const allSubjects = useMemo(
    () => [...DEFAULT_EXAMS, ...customExams],
    [customExams],
  );

  const handleNavigate = (view: AppView) => {
    setActiveSession(null);
    if (view !== 'results') {
      setSelectedAttemptId(null);
    }
    setActiveView(view);
  };

  const handleOpenLaunch = (subjectId?: string, mode: ExamMode = 'exam') => {
    setLaunchConfig({ subjectId, mode });
  };

  const handleStartExam = (
    subject: ExamSubject,
    mode: ExamMode,
    name: string,
    shuffle = false,
  ) => {
    setStudentName(name);
    saveStudentName(name);
    setLaunchConfig(null);
    const preparedSubject = shuffle ? shuffleExamSubject(subject) : subject;
    setActiveSession({ subject: preparedSubject, mode, studentName: name });
    setActiveView('runner');
  };

  const handleCompleteExam = (attempt: ExamAttempt) => {
    setAttempts((prev) => {
      const next = [attempt, ...prev];
      saveAttempts(next);
      return next;
    });
    setActiveSession(null);
    setSelectedAttemptId(attempt.id);
    setActiveView('results');
  };

  const handleSaveCustomSubject = (subject: ExamSubject) => {
    setCustomExams((prev) => {
      const next = [subject, ...prev];
      saveCustomExams(next);
      return next;
    });
  };

  const handleDeleteCustomSubject = (subjectId: string) => {
    setCustomExams((prev) => {
      const next = prev.filter((s) => s.id !== subjectId);
      saveCustomExams(next);
      return next;
    });
  };

  const handleClearHistory = () => {
    setAttempts([]);
    saveAttempts([]);
    setSelectedAttemptId(null);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        onQuickStart={() => handleOpenLaunch(allSubjects[0]?.id, 'exam')}
      />

      <main className="flex-1">
        {activeView === 'runner' && activeSession ? (
          <ExamRunner
            subject={activeSession.subject}
            mode={activeSession.mode}
            studentName={activeSession.studentName}
            onComplete={handleCompleteExam}
            onExit={() => handleNavigate('catalog')}
          />
        ) : activeView === 'tickets' ? (
          <TicketsView tickets={DEFAULT_TICKETS} />
        ) : activeView === 'builder' ? (
          <ExamBuilderView
            customSubjects={customExams}
            onSaveSubject={handleSaveCustomSubject}
            onStartCustomSubject={(id) => handleOpenLaunch(id, 'exam')}
            onLaunchDirect={(subject, mode) => {
              const name = studentName.trim() || 'Донишҷӯ';
              setActiveSession({ subject, mode, studentName: name });
              setActiveView('runner');
            }}
            onDeleteCustomSubject={handleDeleteCustomSubject}
          />
        ) : activeView === 'results' ? (
          <ResultsView
            attempts={attempts}
            subjects={allSubjects}
            selectedAttemptId={selectedAttemptId}
            onSelectAttempt={setSelectedAttemptId}
            onClearHistory={handleClearHistory}
            onRetakeSubject={(id, mode) => handleOpenLaunch(id, mode)}
            onPracticeMistakes={(mistakeSubject) => {
              const name = studentName.trim() || 'Донишҷӯ';
              setActiveSession({
                subject: mistakeSubject,
                mode: 'study',
                studentName: name,
              });
              setActiveView('runner');
            }}
            onGoCatalog={() => handleNavigate('catalog')}
          />
        ) : (
          <CatalogView
            subjects={allSubjects}
            ticketsCount={DEFAULT_TICKETS.length}
            attempts={attempts}
            onOpenLaunch={handleOpenLaunch}
            onGoTickets={() => handleNavigate('tickets')}
            onGoBuilder={() => handleNavigate('builder')}
            onDeleteCustomSubject={handleDeleteCustomSubject}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>ИмтиҳонГоҳ · Низоми интерактивӣ барои омодагӣ ва санҷиши дониш</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('catalog')}
              className="cursor-pointer hover:text-slate-900"
            >
              Фанҳо
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('tickets')}
              className="cursor-pointer hover:text-slate-900"
            >
              Билетҳо
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('builder')}
              className="cursor-pointer hover:text-slate-900"
            >
              Сохтани тест
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('results')}
              className="cursor-pointer hover:text-slate-900"
            >
              Натиҷаҳо
            </button>
          </div>
        </div>
      </footer>

      {launchConfig && (
        <LaunchExamModal
          subjects={allSubjects}
          initialSubjectId={launchConfig.subjectId}
          initialMode={launchConfig.mode}
          defaultStudentName={studentName}
          onClose={() => setLaunchConfig(null)}
          onStart={handleStartExam}
        />
      )}
    </div>
  );
}
