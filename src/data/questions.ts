import { Question } from './types';
import { classAQuestions } from './classA-questions';
import { classBQuestions } from './classB-questions';
import { classCQuestions } from './classC-questions';

// Combine all real questions from the official question banks
export const sampleQuestions: Question[] = [
  ...classAQuestions,
  ...classBQuestions,
  ...classCQuestions,
];

// Export for backward compatibility
export const allQuestions = sampleQuestions;

// Statistics
export const questionStats = {
  total: sampleQuestions.length,
  byClass: {
    A: classAQuestions.length,
    B: classBQuestions.length,
    C: classCQuestions.length,
  },
};

// Helper functions
export function getQuestionsByClass(licenseClass: 'A' | 'B' | 'C'): Question[] {
  return sampleQuestions.filter(q => q.licenseClass === licenseClass);
}

export function getQuestionsByCategory(licenseClass: 'A' | 'B' | 'C', category: string): Question[] {
  return sampleQuestions.filter(q => q.licenseClass === licenseClass && q.category === category);
}

export function getAllCategories(licenseClass: 'A' | 'B' | 'C'): string[] {
  const categories = new Set<string>();
  sampleQuestions
    .filter(q => q.licenseClass === licenseClass)
    .forEach(q => categories.add(q.category));
  return Array.from(categories);
}

export function getCategoryStats(licenseClass: 'A' | 'B' | 'C') {
  const stats: Record<string, number> = {};
  sampleQuestions
    .filter(q => q.licenseClass === licenseClass)
    .forEach(q => {
      stats[q.category] = (stats[q.category] || 0) + 1;
    });
  return stats;
}

export function shuffleQuestions(questions: Question[], count: number): Question[] {
  const shuffled = [...questions].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}
