'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { LicenseClass, Question, QuizResult, CATEGORY_LABELS, checkAnswer, formatAnswers } from '../data/types';
import { getQuestionsByClass, getCategoryStats } from '../data/questions';
import { getExamConfig, isPassing, getPassRate, ExamConfig } from '../data/exam-config';
import { useProgress } from '../hooks/useProgress';

interface QuizModeProps {
  licenseClass: LicenseClass;
  onExit: () => void;
}

type QuizMode = 'real' | 'practice';

type QuizState =
  | { type: 'setup' }
  | { type: 'playing'; questionIndex: number; results: QuizResult[]; selectedOptions: ('A' | 'B' | 'C' | 'D')[] }
  | { type: 'finished'; results: QuizResult[]; timeSpent: number };

interface DisplayOption {
  originalKey: 'A' | 'B' | 'C' | 'D';
  displayKey: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export function QuizMode({ licenseClass, onExit }: QuizModeProps) {
  const { recordStudy, recordWrongQuestion } = useProgress();
  const [quizState, setQuizState] = useState<QuizState>({ type: 'setup' });
  const [mode, setMode] = useState<QuizMode>('real');
  const [questionCount, setQuestionCount] = useState(10);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [displayOptionsList, setDisplayOptionsList] = useState<DisplayOption[][]>([]);

  const examConfig = getExamConfig(licenseClass);
  const allQuestions = getQuestionsByClass(licenseClass);
  const categoryStats = getCategoryStats(licenseClass);

  // Generate questions based on real exam distribution
  const generateRealExamQuestions = useCallback((): Question[] => {
    const result: Question[] = [];
    const usedIds = new Set<string>();

    // Get questions by category
    for (const [category, count] of Object.entries(examConfig.categoryDistribution)) {
      const categoryQuestions = allQuestions.filter(
        (q) => q.category === category && !usedIds.has(q.id)
      );

      // Shuffle and pick required count
      const shuffled = [...categoryQuestions].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, Math.min(count, shuffled.length));

      selected.forEach((q) => {
        result.push(q);
        usedIds.add(q.id);
      });
    }

    // If we don't have enough questions, fill with random from remaining
    if (result.length < examConfig.totalQuestions) {
      const remaining = allQuestions.filter((q) => !usedIds.has(q.id));
      const needed = examConfig.totalQuestions - result.length;
      const extra = remaining.sort(() => Math.random() - 0.5).slice(0, needed);
      result.push(...extra);
    }

    // Shuffle final result
    return result.sort(() => Math.random() - 0.5);
  }, [allQuestions, examConfig]);

  // Generate practice questions
  const generatePracticeQuestions = useCallback((): Question[] => {
    let pool = selectedCategory
      ? allQuestions.filter((q) => q.category === selectedCategory)
      : allQuestions;

    return pool.sort(() => Math.random() - 0.5).slice(0, questionCount);
  }, [allQuestions, selectedCategory, questionCount]);

  // Generate display options for a question
  const generateDisplayOptions = (question: Question): DisplayOption[] => {
    const options: DisplayOption[] = [
      { originalKey: 'A', displayKey: 'A', text: question.options.A },
      { originalKey: 'B', displayKey: 'B', text: question.options.B },
      { originalKey: 'C', displayKey: 'C', text: question.options.C },
      { originalKey: 'D', displayKey: 'D', text: question.options.D },
    ];

    // Always randomize options for enhanced training
    const shuffled = [...options].sort(() => Math.random() - 0.5);
    return shuffled.map((opt, idx) => ({
      ...opt,
      displayKey: ['A', 'B', 'C', 'D'][idx] as 'A' | 'B' | 'C' | 'D',
    }));
  };

  const startQuiz = useCallback(() => {
    const generatedQuestions = mode === 'real' ? generateRealExamQuestions() : generatePracticeQuestions();
    setQuestions(generatedQuestions);

    // Generate display options for all questions
    const allDisplayOptions = generatedQuestions.map(q => generateDisplayOptions(q));
    setDisplayOptionsList(allDisplayOptions);

    setStartTime(Date.now());
    setQuizState({
      type: 'playing',
      questionIndex: 0,
      results: [],
      selectedOptions: [],
    });
  }, [mode, generateRealExamQuestions, generatePracticeQuestions]);

  // Get current display options
  const currentDisplayOptions = useMemo(() => {
    if (quizState.type !== 'playing' || questions.length === 0) return [];
    return displayOptionsList[quizState.questionIndex] || [];
  }, [quizState, questions, displayOptionsList]);

  // Map display key to original key
  const getOriginalKey = useCallback((displayKey: 'A' | 'B' | 'C' | 'D'): 'A' | 'B' | 'C' | 'D' => {
    const option = currentDisplayOptions.find((o) => o.displayKey === displayKey);
    return option?.originalKey || displayKey;
  }, [currentDisplayOptions]);

  const handleOptionToggle = useCallback((displayKey: 'A' | 'B' | 'C' | 'D') => {
    if (quizState.type !== 'playing') return;

    const originalKey = getOriginalKey(displayKey);

    setQuizState((prev) => {
      if (prev.type !== 'playing') return prev;

      const currentSelected = prev.selectedOptions;
      let newSelected: ('A' | 'B' | 'C' | 'D')[];

      if (currentSelected.includes(originalKey)) {
        newSelected = currentSelected.filter((o) => o !== originalKey);
      } else {
        newSelected = [...currentSelected, originalKey];
      }

      return {
        ...prev,
        selectedOptions: newSelected,
      };
    });
  }, [quizState.type, getOriginalKey]);

  const handleSubmitAnswer = useCallback(() => {
    if (quizState.type !== 'playing') return;

    const currentQuestion = questions[quizState.questionIndex];
    const selectedOptions = quizState.selectedOptions;

    if (selectedOptions.length === 0) return;

    const isCorrect = checkAnswer(selectedOptions, currentQuestion.correctAnswers);
    const timeSpent = Date.now() - startTime;

    // Record study progress
    recordStudy({
      questionId: currentQuestion.id,
      licenseClass,
      category: currentQuestion.category,
      isCorrect,
    });

    // Record wrong question if incorrect
    if (!isCorrect) {
      recordWrongQuestion(currentQuestion.id, licenseClass, currentQuestion.category);
    }

    const result: QuizResult = {
      questionId: currentQuestion.id,
      selectedAnswers: selectedOptions,
      isCorrect,
      timeSpent,
    };

    const newResults = [...quizState.results, result];

    if (quizState.questionIndex < questions.length - 1) {
      setQuizState({
        type: 'playing',
        questionIndex: quizState.questionIndex + 1,
        results: newResults,
        selectedOptions: [],
      });
    } else {
      setQuizState({
        type: 'finished',
        results: newResults,
        timeSpent: Date.now() - startTime,
      });
    }
  }, [quizState, questions, startTime, licenseClass, recordStudy, recordWrongQuestion]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (quizState.type !== 'playing') return;

      const key = e.key.toUpperCase();
      if (['A', 'B', 'C', 'D'].includes(key)) {
        handleOptionToggle(key as 'A' | 'B' | 'C' | 'D');
      } else if (e.key === 'Enter') {
        handleSubmitAnswer();
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleOptionToggle, handleSubmitAnswer, quizState.type]);

  // Setup Screen
  if (quizState.type === 'setup') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">{licenseClass}类模拟考试</h2>
          <button onClick={onExit} className="text-gray-600 hover:text-gray-800">
            返回
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 space-y-6">
          {/* Mode Selection */}
          <div>
            <label className="block text-sm font-medium mb-3">选择考试模式</label>
            <div className="grid grid-cols-2 gap-4">
              <button
                onClick={() => setMode('real')}
                className={`p-4 rounded-lg border-2 text-left transition-all ${
                  mode === 'real'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="font-bold">真实考试模式</div>
                <div className="text-sm text-gray-600 mt-1">
                  {examConfig.totalQuestions}题 / {examConfig.timeLimit}分钟
                </div>
                <div className="text-sm text-gray-500">
                  及格: {examConfig.passingScore}分 ({getPassRate(licenseClass)}%)
                </div>
                <div className="text-xs text-gray-400 mt-2">
                  按真实考试题型分布出题
                </div>
              </button>
              <button
                onClick={() => setMode('practice')}
                className={`p-4 rounded-lg border-2 text-left transition-all ${
                  mode === 'practice'
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <div className="font-bold">自由练习模式</div>
                <div className="text-sm text-gray-600 mt-1">自定义题量</div>
                <div className="text-sm text-gray-500">可选分类</div>
                <div className="text-xs text-gray-400 mt-2">
                  灵活设置题目数量
                </div>
              </button>
            </div>
          </div>

          {/* Practice Mode Settings */}
          {mode === 'practice' && (
            <>
              {/* Question Count */}
              <div>
                <label className="block text-sm font-medium mb-3">选择题目数量</label>
                <div className="flex flex-wrap gap-2">
                  {[5, 10, 15, 20, 30, 50].map((count) => (
                    <button
                      key={count}
                      onClick={() => setQuestionCount(count)}
                      className={`px-4 py-2 rounded-lg border ${
                        questionCount === count
                          ? 'bg-blue-500 text-white border-blue-500'
                          : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300'
                      }`}
                    >
                      {count}题
                    </button>
                  ))}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  当前题库共有 {selectedCategory ? categoryStats[selectedCategory] || 0 : allQuestions.length} 题
                </p>
              </div>

              {/* Category Filter */}
              <div>
                <label className="block text-sm font-medium mb-3">选择分类（可选）</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className={`px-3 py-1 text-sm rounded-full border ${
                      !selectedCategory
                        ? 'bg-blue-500 text-white border-blue-500'
                        : 'bg-white text-gray-700 border-gray-300'
                    }`}
                  >
                    全部
                  </button>
                  {Object.entries(categoryStats).map(([cat, count]) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat === selectedCategory ? null : cat)}
                      className={`px-3 py-1 text-sm rounded-full border ${
                        selectedCategory === cat
                          ? 'bg-blue-500 text-white border-blue-500'
                          : 'bg-white text-gray-700 border-gray-300'
                      }`}
                    >
                      {CATEGORY_LABELS[cat]} ({count})
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Real Exam Distribution Info */}
          {mode === 'real' && (
            <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <p className="font-medium mb-2">{licenseClass}类考试题型分布：</p>
              <div className="text-sm space-y-1">
                {Object.entries(examConfig.categoryDistribution).map(([cat, count]) => (
                  <div key={cat} className="flex justify-between">
                    <span>{CATEGORY_LABELS[cat]}</span>
                    <span className="font-medium">{count}题</span>
                  </div>
                ))}
                <div className="border-t pt-1 mt-1 flex justify-between font-bold">
                  <span>合计</span>
                  <span>{examConfig.totalQuestions}题</span>
                </div>
              </div>
            </div>
          )}

          {/* Start Button */}
          <button
            onClick={startQuiz}
            disabled={mode === 'practice' && allQuestions.length === 0}
            className="w-full py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            开始考试
          </button>

          <p className="text-sm text-gray-500 text-center">
            提示：答题时可以使用键盘 A、B、C、D 选择，Enter 键提交
          </p>
        </div>
      </div>
    );
  }

  // Playing Screen
  if (quizState.type === 'playing') {
    const currentQuestion = questions[quizState.questionIndex];
    const progress = ((quizState.questionIndex + 1) / questions.length) * 100;
    const selectedOptions = quizState.selectedOptions;

    // Get display keys for selected options
    const selectedDisplayKeys = selectedOptions.map((originalKey) => {
      const option = currentDisplayOptions.find((o) => o.originalKey === originalKey);
      return option?.displayKey || originalKey;
    });

    return (
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold">
              {mode === 'real' ? '真实考试' : '模拟考试'} ({licenseClass}类)
            </h2>
            <p className="text-gray-600 text-sm">
              第 {quizState.questionIndex + 1} 题 / 共 {questions.length} 题
            </p>
          </div>
          <div className="text-right">
            <div className="text-lg font-semibold">
              得分: {quizState.results.filter((r) => r.isCorrect).length}
            </div>
            {mode === 'real' && (
              <div className="text-xs text-gray-500">
                及格: {examConfig.passingScore}分
              </div>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
          <div
            className="bg-blue-500 h-2 rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Question Card */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <div className="text-sm text-gray-500 mb-4">
            编号: {currentQuestion.id} | 分类: {CATEGORY_LABELS[currentQuestion.category]}
          </div>

          <h3 className="text-xl font-semibold mb-6">{currentQuestion.question}</h3>

          {/* Options */}
          <div className="grid grid-cols-1 gap-3">
            {currentDisplayOptions.map((option) => {
              const isSelected = selectedOptions.includes(option.originalKey);
              return (
                <button
                  key={option.displayKey}
                  onClick={() => handleOptionToggle(option.displayKey)}
                  className={`text-left p-4 rounded-lg border-2 transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                >
                  <span className="font-bold mr-3 text-blue-600">{option.displayKey}.</span>
                  {option.text}
                  {isSelected && (
                    <span className="ml-2 text-blue-600">✓</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmitAnswer}
            disabled={selectedOptions.length === 0}
            className="w-full mt-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            提交答案 {selectedOptions.length > 0 && `(${formatAnswers(selectedDisplayKeys)})`}
          </button>

          <p className="mt-4 text-sm text-gray-400 text-center">
            按键盘 A/B/C/D 选择，Enter 键提交
          </p>
        </div>
      </div>
    );
  }

  // Finished Screen
  if (quizState.type === 'finished') {
    const correctCount = quizState.results.filter((r) => r.isCorrect).length;
    const accuracy = Math.round((correctCount / questions.length) * 100);
    const minutes = Math.floor(quizState.timeSpent / 60000);
    const seconds = Math.floor((quizState.timeSpent % 60000) / 1000);
    const passed = isPassing(correctCount, licenseClass);

    return (
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">考试结果</h2>
          <button onClick={onExit} className="text-gray-600 hover:text-gray-800">
            返回首页
          </button>
        </div>

        {/* Score Card */}
        <div className={`rounded-xl shadow-lg p-6 mb-6 ${passed ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
          <div className="text-center mb-4">
            <div className={`text-4xl font-bold ${passed ? 'text-green-600' : 'text-red-600'}`}>
              {passed ? '及格' : '不及格'}
            </div>
            <div className="text-gray-600 mt-1">
              {mode === 'real' && `及格线: ${examConfig.passingScore}分 (${getPassRate(licenseClass)}%)`}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
              <div className="text-3xl font-bold text-blue-600">{accuracy}%</div>
              <div className="text-sm text-gray-600">正确率</div>
            </div>
            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
              <div className="text-3xl font-bold text-green-600">{correctCount}</div>
              <div className="text-sm text-gray-600">答对题数</div>
            </div>
            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
              <div className="text-3xl font-bold text-red-600">
                {questions.length - correctCount}
              </div>
              <div className="text-sm text-gray-600">答错题数</div>
            </div>
            <div className="p-4 bg-white dark:bg-gray-800 rounded-lg">
              <div className="text-3xl font-bold">{minutes}:{seconds.toString().padStart(2, '0')}</div>
              <div className="text-sm text-gray-600">用时</div>
            </div>
          </div>
        </div>

        {/* Question Review */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
          <h3 className="text-lg font-semibold mb-4">题目回顾</h3>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {questions.map((q, idx) => {
              const result = quizState.results[idx];
              const isMultiAnswer = q.correctAnswers.length > 1;

              // Get display options for this question
              const questionDisplayOptions = displayOptionsList[idx] || [];

              // Map selected answers to display keys
              const selectedDisplayAnswers = result.selectedAnswers.map((originalKey) => {
                const option = questionDisplayOptions.find((o) => o.originalKey === originalKey);
                return option?.displayKey || originalKey;
              });

              return (
                <div
                  key={q.id}
                  className={`p-4 rounded-lg border-l-4 ${
                    result.isCorrect
                      ? 'bg-green-50 border-green-500 dark:bg-green-900/10'
                      : 'bg-red-50 border-red-500 dark:bg-red-900/10'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                        result.isCorrect
                          ? 'bg-green-500 text-white'
                          : 'bg-red-500 text-white'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-medium mb-2">{q.question}</p>
                      <div className="text-sm space-y-1">
                        <p>
                          你的答案: {' '}
                          <span className={result.isCorrect ? 'text-green-600' : 'text-red-600'}>
                            {formatAnswers(selectedDisplayAnswers)}
                          </span>
                          {isMultiAnswer && (
                            <span className="ml-2 text-xs text-gray-500">(多选)</span>
                          )}
                        </p>
                        {!result.isCorrect && (
                          <p className="text-green-600">
                            正确答案: {formatAnswers(q.correctAnswers)}
                          </p>
                        )}
                        {q.explanation && (
                          <p className="text-gray-500 mt-2">{q.explanation}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4 mt-6">
          <button
            onClick={() => setQuizState({ type: 'setup' })}
            className="flex-1 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600"
          >
            再考一次
          </button>
          <button
            onClick={onExit}
            className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300"
          >
            返回首页
          </button>
        </div>
      </div>
    );
  }

  return null;
}
