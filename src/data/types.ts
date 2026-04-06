export type LicenseClass = 'A' | 'B' | 'C';

export interface Question {
  id: string;
  licenseClass: LicenseClass;
  category: string;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  /** Array of correct answer letters, e.g., ['A'] for single, ['A', 'C'] for multiple */
  correctAnswers: ('A' | 'B' | 'C' | 'D')[];
  explanation?: string;
  hasImage?: boolean;
  imageUrl?: string;
}

export interface QuizResult {
  questionId: string;
  /** Array of selected answers, e.g., ['A'] or ['A', 'C'] */
  selectedAnswers: ('A' | 'B' | 'C' | 'D')[];
  /** True if all correct answers selected AND no incorrect answers selected */
  isCorrect: boolean;
  timeSpent: number;
}

export interface QuizSession {
  id: string;
  licenseClass: LicenseClass;
  categoryFilter: string | null;
  questionIds: string[];
  results: QuizResult[];
  startTime: number;
  endTime?: number;
}

export const LICENSE_CLASS_LABELS: Record<LicenseClass, string> = {
  A: 'A类 - 入门级',
  B: 'B类 - 中级',
  C: 'C类 - 高级',
};

export const CATEGORY_LABELS: Record<string, string> = {
  'regulations': '法律法规',
  'safety': '安全操作',
  'propagation': '电波传播',
  'antennas': '天线技术',
  'circuits': '电路基础',
  'emissions': '发射与调制',
  'receivers': '接收技术',
  'equipment': '设备使用',
  'procedures': '操作程序',
};

/** Check if a question is multiple choice (has more than one correct answer) */
export function isMultipleChoice(question: Question): boolean {
  return question.correctAnswers.length > 1;
}

/** Check if selected answers match the correct answers */
export function checkAnswer(
  selected: ('A' | 'B' | 'C' | 'D')[],
  correct: ('A' | 'B' | 'C' | 'D')[]
): boolean {
  if (selected.length !== correct.length) return false;
  const sortedSelected = [...selected].sort();
  const sortedCorrect = [...correct].sort();
  return sortedSelected.every((val, idx) => val === sortedCorrect[idx]);
}

/** Format answers for display, e.g., "A" or "AC" or "ABCD" */
export function formatAnswers(answers: ('A' | 'B' | 'C' | 'D')[]): string {
  return answers.sort().join('');
}
