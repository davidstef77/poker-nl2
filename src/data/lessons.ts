/** Lecțiile cursului „Învață” (editabile în lessons1.ts / lessons2.ts). */
import { LESSONS_1 } from './lessons1';
import { LESSONS_2 } from './lessons2';

export type Block =
  | { p: string }
  | { ex: string }
  | { range: 'rfi' | 'vsRaise' | 'vs3bet' }
  | { ranking: true }
  | { glossary: true };

export interface QuizQ { q: string; opts: string[]; c: number; e: string }

export interface Lesson { id: string; titlu: string; blocuri: Block[]; quiz: QuizQ[] }

export const LESSONS: Lesson[] = [...LESSONS_1, ...LESSONS_2];
