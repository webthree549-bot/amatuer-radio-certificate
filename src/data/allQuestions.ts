// Real amateur radio exam questions
// Extracted from official question banks

import { Question } from './types';
import { classAQuestions } from './classA-questions';
import { classBQuestions } from './classB-questions';
import { classCQuestions } from './classC-questions';

// Combine all questions
export const allQuestions: Question[] = [
  ...classAQuestions,
  ...classBQuestions,
  ...classCQuestions,
];

// Statistics
export const questionStats = {
  total: allQuestions.length,
  byClass: {
    A: classAQuestions.length,
    B: classBQuestions.length,
    C: classCQuestions.length,
  },
  byCategory: {
    regulations: allQuestions.filter(q => q.category === 'regulations').length,
    safety: allQuestions.filter(q => q.category === 'safety').length,
    propagation: allQuestions.filter(q => q.category === 'propagation').length,
    antennas: allQuestions.filter(q => q.category === 'antennas').length,
    circuits: allQuestions.filter(q => q.category === 'circuits').length,
    emissions: allQuestions.filter(q => q.category === 'emissions').length,
    receivers: allQuestions.filter(q => q.category === 'receivers').length,
    equipment: allQuestions.filter(q => q.category === 'equipment').length,
    procedures: allQuestions.filter(q => q.category === 'procedures').length,
  },
};

console.log('Loaded questions:', questionStats);
