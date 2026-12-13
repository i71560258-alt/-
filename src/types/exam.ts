export type SubjectCategory = 'all' | 'exact' | 'humanities' | 'languages' | 'custom';

export type DifficultyLevel = 'Осон' | 'Миёна' | 'Душвор';

export type ExamMode = 'exam' | 'study';

export type AppView = 'catalog' | 'tickets' | 'builder' | 'results' | 'runner';

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: DifficultyLevel;
}

export interface ExamSubject {
  id: string;
  title: string;
  category: Exclude<SubjectCategory, 'all'>;
  categoryLabel: string;
  description: string;
  durationMinutes: number;
  passingPercent: number;
  pointsPerQuestion?: number;
  coverImage?: string;
  accentPattern: 'grid' | 'waves' | 'lattice' | 'compass';
  isCustom?: boolean;
  questions: Question[];
}

export interface TicketItem {
  prompt: string;
  modelAnswer: string;
  keyPoints: string[];
}

export interface ExamTicket {
  id: string;
  number: number;
  subjectTitle: string;
  category: Exclude<SubjectCategory, 'all'>;
  title: string;
  items: TicketItem[];
}

export interface ExamAttempt {
  id: string;
  subjectId: string;
  subjectTitle: string;
  studentName: string;
  mode: ExamMode;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  totalQuestions: number;
  correctCount: number;
  pointsPerQuestion: number;
  earnedPoints: number;
  maxPoints: number;
  scorePercent: number;
  grade5: 2 | 3 | 4 | 5;
  gradeLabel: string;
  passed: boolean;
  answers: Record<string, number>;
}
