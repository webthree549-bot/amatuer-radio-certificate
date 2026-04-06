import {
  LicenseClass,
  Question,
  isMultipleChoice,
  checkAnswer,
  formatAnswers,
  CATEGORY_LABELS,
  LICENSE_CLASS_LABELS,
} from '../data/types';

describe('types', () => {
  describe('isMultipleChoice', () => {
    it('returns true for questions with multiple correct answers', () => {
      const question: Question = {
        id: 'test-1',
        licenseClass: 'A',
        category: 'regulations',
        question: 'Test question?',
        options: { A: 'A', B: 'B', C: 'C', D: 'D' },
        correctAnswers: ['A', 'C'],
      };
      expect(isMultipleChoice(question)).toBe(true);
    });

    it('returns false for questions with single correct answer', () => {
      const question: Question = {
        id: 'test-1',
        licenseClass: 'A',
        category: 'regulations',
        question: 'Test question?',
        options: { A: 'A', B: 'B', C: 'C', D: 'D' },
        correctAnswers: ['B'],
      };
      expect(isMultipleChoice(question)).toBe(false);
    });
  });

  describe('checkAnswer', () => {
    it('returns true when selected matches correct answers', () => {
      expect(checkAnswer(['A'], ['A'])).toBe(true);
      expect(checkAnswer(['A', 'C'], ['A', 'C'])).toBe(true);
      expect(checkAnswer(['A', 'B', 'C'], ['A', 'B', 'C'])).toBe(true);
    });

    it('returns false when selected does not match', () => {
      expect(checkAnswer(['A'], ['B'])).toBe(false);
      expect(checkAnswer(['A'], ['A', 'C'])).toBe(false);
      expect(checkAnswer(['A', 'C'], ['A'])).toBe(false);
      expect(checkAnswer(['A', 'B'], ['A', 'C'])).toBe(false);
    });

    it('handles different order of answers', () => {
      expect(checkAnswer(['C', 'A'], ['A', 'C'])).toBe(true);
      expect(checkAnswer(['B', 'A', 'C'], ['A', 'B', 'C'])).toBe(true);
    });

    it('returns false for empty selections', () => {
      expect(checkAnswer([], ['A'])).toBe(false);
    });
  });

  describe('formatAnswers', () => {
    it('formats single answer correctly', () => {
      expect(formatAnswers(['A'])).toBe('A');
      expect(formatAnswers(['D'])).toBe('D');
    });

    it('formats multiple answers in sorted order', () => {
      expect(formatAnswers(['C', 'A'])).toBe('AC');
      expect(formatAnswers(['D', 'A', 'B'])).toBe('ABD');
      expect(formatAnswers(['A', 'B', 'C', 'D'])).toBe('ABCD');
    });
  });

  describe('CATEGORY_LABELS', () => {
    it('has labels for all categories', () => {
      expect(CATEGORY_LABELS['regulations']).toBe('法律法规');
      expect(CATEGORY_LABELS['safety']).toBe('安全操作');
      expect(CATEGORY_LABELS['propagation']).toBe('电波传播');
      expect(CATEGORY_LABELS['antennas']).toBe('天线技术');
      expect(CATEGORY_LABELS['circuits']).toBe('电路基础');
      expect(CATEGORY_LABELS['emissions']).toBe('发射与调制');
      expect(CATEGORY_LABELS['receivers']).toBe('接收技术');
      expect(CATEGORY_LABELS['equipment']).toBe('设备使用');
      expect(CATEGORY_LABELS['procedures']).toBe('操作程序');
    });
  });

  describe('LICENSE_CLASS_LABELS', () => {
    it('has labels for all license classes', () => {
      expect(LICENSE_CLASS_LABELS['A']).toBe('A类 - 入门级');
      expect(LICENSE_CLASS_LABELS['B']).toBe('B类 - 中级');
      expect(LICENSE_CLASS_LABELS['C']).toBe('C类 - 高级');
    });
  });
});
