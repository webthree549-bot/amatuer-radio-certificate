import {
  getExamConfig,
  isPassing,
  getPassRate,
  EXAM_CONFIGS,
} from '../data/exam-config';

describe('exam-config', () => {
  describe('getExamConfig', () => {
    it('returns correct config for A class', () => {
      const config = getExamConfig('A');
      expect(config.licenseClass).toBe('A');
      expect(config.totalQuestions).toBe(30);
      expect(config.passingScore).toBe(25);
      expect(config.timeLimit).toBe(40);
      expect(config.categoryDistribution).toEqual({
        regulations: 10,
        safety: 7,
        propagation: 9,
        antennas: 3,
        circuits: 1,
      });
    });

    it('returns correct config for B class', () => {
      const config = getExamConfig('B');
      expect(config.licenseClass).toBe('B');
      expect(config.totalQuestions).toBe(50);
      expect(config.passingScore).toBe(40);
      expect(config.timeLimit).toBe(60);
    });

    it('returns correct config for C class', () => {
      const config = getExamConfig('C');
      expect(config.licenseClass).toBe('C');
      expect(config.totalQuestions).toBe(80);
      expect(config.passingScore).toBe(60);
      expect(config.timeLimit).toBe(90);
    });
  });

  describe('isPassing', () => {
    it('returns true for passing scores', () => {
      expect(isPassing(25, 'A')).toBe(true);
      expect(isPassing(30, 'A')).toBe(true);
      expect(isPassing(40, 'B')).toBe(true);
      expect(isPassing(60, 'C')).toBe(true);
    });

    it('returns false for failing scores', () => {
      expect(isPassing(24, 'A')).toBe(false);
      expect(isPassing(0, 'A')).toBe(false);
      expect(isPassing(39, 'B')).toBe(false);
      expect(isPassing(59, 'C')).toBe(false);
    });
  });

  describe('getPassRate', () => {
    it('returns correct pass rate percentage', () => {
      expect(getPassRate('A')).toBe(83); // 25/30 = 83.33%
      expect(getPassRate('B')).toBe(80); // 40/50 = 80%
      expect(getPassRate('C')).toBe(75); // 60/80 = 75%
    });
  });

  describe('EXAM_CONFIGS', () => {
    it('has configs for all license classes', () => {
      expect(EXAM_CONFIGS['A']).toBeDefined();
      expect(EXAM_CONFIGS['B']).toBeDefined();
      expect(EXAM_CONFIGS['C']).toBeDefined();
    });

    it('distribution sums match total questions', () => {
      for (const cls of ['A', 'B', 'C'] as const) {
        const config = EXAM_CONFIGS[cls];
        const sum = Object.values(config.categoryDistribution).reduce(
          (a, b) => a + b,
          0
        );
        expect(sum).toBe(config.totalQuestions);
      }
    });
  });
});
