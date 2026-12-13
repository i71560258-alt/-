import type { ExamAttempt, ExamSubject } from '../types/exam';

const CUSTOM_EXAMS_KEY = 'imtihongoh_custom_exams_v1';
const ATTEMPTS_KEY = 'imtihongoh_attempts_v1';
const STUDENT_NAME_KEY = 'imtihongoh_student_name_v1';

export function loadCustomExams(): ExamSubject[] {
  try {
    const raw = localStorage.getItem(CUSTOM_EXAMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomExams(exams: ExamSubject[]): void {
  try {
    localStorage.setItem(CUSTOM_EXAMS_KEY, JSON.stringify(exams));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadAttempts(): ExamAttempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttempts(attempts: ExamAttempt[]): void {
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts));
  } catch {
    // Ignore storage quota errors silently
  }
}

export function loadStudentName(): string {
  try {
    return localStorage.getItem(STUDENT_NAME_KEY) || '';
  } catch {
    return '';
  }
}

export function saveStudentName(name: string): void {
  try {
    localStorage.setItem(STUDENT_NAME_KEY, name);
  } catch {
    // Ignore storage quota errors silently
  }
}
