import type { ExamSubject, Question } from '../types/exam';

export const DEFAULT_POINTS_PER_QUESTION = 4;

export interface GradeResult {
  grade5: 2 | 3 | 4 | 5;
  label: string;
}

export function calculateTajikGrade(percent: number): GradeResult {
  if (percent >= 85) {
    return { grade5: 5, label: 'Аъло' };
  }
  if (percent >= 70) {
    return { grade5: 4, label: 'Хуб' };
  }
  if (percent >= 55) {
    return { grade5: 3, label: 'Қаноатбахш' };
  }
  return { grade5: 2, label: 'Ғайриқаноатбахш' };
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTimeTg(isoString: string): string {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('tg-TJ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return isoString;
  }
}

export function shuffleExamSubject(subject: ExamSubject): ExamSubject {
  const shuffledQuestions: Question[] = [...subject.questions]
    .sort(() => Math.random() - 0.5)
    .map((q) => {
      const indexed = q.options.map((text, idx) => ({
        text,
        isCorrect: idx === q.correctIndex,
      }));
      const mixed = [...indexed].sort(() => Math.random() - 0.5);
      const newCorrectIndex = mixed.findIndex((item) => item.isCorrect);
      return {
        ...q,
        options: mixed.map((item) => item.text),
        correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
      };
    });

  return {
    ...subject,
    questions: shuffledQuestions,
  };
}

export const OPTION_LETTERS = ['А', 'Б', 'В', 'Г'] as const;
