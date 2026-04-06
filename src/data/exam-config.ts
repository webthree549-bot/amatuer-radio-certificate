// Real exam configuration based on Chinese amateur radio license requirements

export interface ExamConfig {
  licenseClass: 'A' | 'B' | 'C';
  totalQuestions: number;
  passingScore: number; // Number of correct answers needed
  timeLimit: number; // minutes
  categoryDistribution: Record<string, number>; // category -> count
}

// Category mapping from PDF codes to our categories
// 1.x = regulations (法律法规)
// 2.x = safety (安全操作)
// 3.x = propagation (电波传播)
// 4.x = antennas (天线技术)
// 5.x = circuits (电路基础)

export const EXAM_CONFIGS: Record<'A' | 'B' | 'C', ExamConfig> = {
  A: {
    licenseClass: 'A',
    totalQuestions: 30,
    passingScore: 25,
    timeLimit: 40,
    // Based on question bank distribution:
    // 1.x: 33%, 2.x: 24%, 3.x: 28%, 4.x: 10%, 5.x: 5%
    categoryDistribution: {
      regulations: 10,  // ~33%
      safety: 7,        // ~24%
      propagation: 9,   // ~28%
      antennas: 3,      // ~10%
      circuits: 1,      // ~5%
    },
  },
  B: {
    licenseClass: 'B',
    totalQuestions: 50,
    passingScore: 40,
    timeLimit: 60,
    // Based on question bank distribution:
    // 1.x: 19%, 2.x: 29%, 3.x: 28%, 4.x: 21%, 5.x: 3%
    categoryDistribution: {
      regulations: 10,  // ~20%
      safety: 15,       // ~30%
      propagation: 14,  // ~28%
      antennas: 10,     // ~20%
      circuits: 1,      // ~2%
    },
  },
  C: {
    licenseClass: 'C',
    totalQuestions: 80,
    passingScore: 60,
    timeLimit: 90,
    // Based on question bank distribution:
    // 1.x: 14%, 2.x: 25%, 3.x: 25%, 4.x: 33%, 5.x: 2%
    categoryDistribution: {
      regulations: 11,  // ~14%
      safety: 20,       // ~25%
      propagation: 20,  // ~25%
      antennas: 26,     // ~33%
      circuits: 3,      // ~4%
    },
  },
};

// Helper to get exam config
export function getExamConfig(licenseClass: 'A' | 'B' | 'C'): ExamConfig {
  return EXAM_CONFIGS[licenseClass];
}

// Check if score passes
export function isPassing(score: number, licenseClass: 'A' | 'B' | 'C'): boolean {
  return score >= EXAM_CONFIGS[licenseClass].passingScore;
}

// Get pass rate percentage
export function getPassRate(licenseClass: 'A' | 'B' | 'C'): number {
  const config = EXAM_CONFIGS[licenseClass];
  return Math.round((config.passingScore / config.totalQuestions) * 100);
}
