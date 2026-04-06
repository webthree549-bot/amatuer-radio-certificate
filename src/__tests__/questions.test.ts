import {
  sampleQuestions,
  allQuestions,
  getQuestionsByClass,
  getQuestionsByCategory,
  getAllCategories,
  getCategoryStats,
  shuffleQuestions,
  questionStats,
} from '../data/questions';

describe('questions', () => {
  describe('question data', () => {
    it('has questions loaded', () => {
      expect(sampleQuestions.length).toBeGreaterThan(0);
      expect(allQuestions.length).toBeGreaterThan(0);
    });

    it('all questions have required fields', () => {
      for (const q of sampleQuestions) {
        expect(q.id).toBeDefined();
        expect(q.licenseClass).toMatch(/^[ABC]$/);
        expect(q.category).toBeDefined();
        expect(q.question).toBeDefined();
        expect(q.options).toBeDefined();
        expect(q.options.A).toBeDefined();
        expect(q.options.B).toBeDefined();
        expect(q.options.C).toBeDefined();
        expect(q.options.D).toBeDefined();
        expect(q.correctAnswers).toBeInstanceOf(Array);
        expect(q.correctAnswers.length).toBeGreaterThan(0);
      }
    });

    it('has questions for all license classes', () => {
      const aQuestions = getQuestionsByClass('A');
      const bQuestions = getQuestionsByClass('B');
      const cQuestions = getQuestionsByClass('C');

      expect(aQuestions.length).toBeGreaterThan(0);
      expect(bQuestions.length).toBeGreaterThan(0);
      expect(cQuestions.length).toBeGreaterThan(0);
    });
  });

  describe('getQuestionsByClass', () => {
    it('returns only questions for specified class', () => {
      const aQuestions = getQuestionsByClass('A');
      expect(aQuestions.every((q) => q.licenseClass === 'A')).toBe(true);

      const bQuestions = getQuestionsByClass('B');
      expect(bQuestions.every((q) => q.licenseClass === 'B')).toBe(true);
    });

    it('returns correct number of questions', () => {
      const aQuestions = getQuestionsByClass('A');
      expect(aQuestions.length).toBe(questionStats.byClass.A);
    });
  });

  describe('getQuestionsByCategory', () => {
    it('returns questions filtered by class and category', () => {
      const questions = getQuestionsByCategory('A', 'regulations');
      expect(questions.every((q) => q.licenseClass === 'A' && q.category === 'regulations')).toBe(
        true
      );
    });
  });

  describe('getAllCategories', () => {
    it('returns categories for specified class', () => {
      const categories = getAllCategories('A');
      expect(categories.length).toBeGreaterThan(0);
      expect(new Set(categories).size).toBe(categories.length); // No duplicates
    });
  });

  describe('getCategoryStats', () => {
    it('returns count per category', () => {
      const stats = getCategoryStats('A');
      expect(Object.keys(stats).length).toBeGreaterThan(0);

      // Verify counts are correct
      for (const [category, count] of Object.entries(stats)) {
        const actualCount = getQuestionsByCategory('A', category).length;
        expect(count).toBe(actualCount);
      }
    });

    it('sum of category counts equals total questions', () => {
      for (const cls of ['A', 'B', 'C'] as const) {
        const stats = getCategoryStats(cls);
        const sum = Object.values(stats).reduce((a, b) => a + b, 0);
        expect(sum).toBe(getQuestionsByClass(cls).length);
      }
    });
  });

  describe('shuffleQuestions', () => {
    it('returns requested number of questions', () => {
      const shuffled = shuffleQuestions(sampleQuestions, 10);
      expect(shuffled.length).toBe(10);
    });

    it('does not exceed available questions', () => {
      const shuffled = shuffleQuestions(sampleQuestions, sampleQuestions.length + 100);
      expect(shuffled.length).toBe(sampleQuestions.length);
    });

    it('returns different order on subsequent calls', () => {
      const q1 = shuffleQuestions(sampleQuestions, 5);
      const q2 = shuffleQuestions(sampleQuestions, 5);
      // Very unlikely to be same order twice
      const allSame = q1.every((q, i) => q.id === q2[i]?.id);
      expect(allSame).toBe(false);
    });

    it('preserves question objects', () => {
      const shuffled = shuffleQuestions(sampleQuestions, 5);
      for (const q of shuffled) {
        expect(sampleQuestions).toContain(q);
      }
    });
  });

  describe('questionStats', () => {
    it('has correct total', () => {
      expect(questionStats.total).toBe(sampleQuestions.length);
    });

    it('has correct per-class counts', () => {
      expect(questionStats.byClass.A).toBe(getQuestionsByClass('A').length);
      expect(questionStats.byClass.B).toBe(getQuestionsByClass('B').length);
      expect(questionStats.byClass.C).toBe(getQuestionsByClass('C').length);
    });
  });
});
