'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { LicenseClass, Question, CATEGORY_LABELS, checkAnswer, formatAnswers } from '../data/types';
import { getQuestionsByClass, getCategoryStats } from '../data/questions';
import { useProgress } from '../hooks/useProgress';

interface StudyModeProps {
  licenseClass: LicenseClass;
  onExit: () => void;
}

interface ShuffledOptions {
  originalKey: 'A' | 'B' | 'C' | 'D';
  displayKey: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export function StudyMode({ licenseClass, onExit }: StudyModeProps) {
  const { recordStudy, recordWrongQuestion, saveStudyIndex, getStudyIndex } = useProgress();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<('A' | 'B' | 'C' | 'D')[]>([]);
  const [randomizeOptions, setRandomizeOptions] = useState(false);
  const [isRestored, setIsRestored] = useState(false);

  const questions = selectedCategory
    ? getQuestionsByClass(licenseClass).filter((q) => q.category === selectedCategory)
    : getQuestionsByClass(licenseClass);

  const categoryStats = getCategoryStats(licenseClass);
  const categories = Object.keys(categoryStats);

  const currentQuestion: Question | undefined = questions[currentIndex];

  // Restore last study position
  useEffect(() => {
    if (!isRestored) {
      const key = selectedCategory ? `${licenseClass}-${selectedCategory}` : `${licenseClass}-all`;
      const savedIndex = getStudyIndex(key);
      if (savedIndex > 0 && savedIndex < questions.length) {
        const confirmed = window.confirm(`是否恢复到上次学习位置？第 ${savedIndex + 1} 题`);
        if (confirmed) {
          setCurrentIndex(savedIndex);
        }
      }
      setIsRestored(true);
    }
  }, [selectedCategory, licenseClass, questions.length, getStudyIndex, isRestored]);

  // Save study position when changing questions
  useEffect(() => {
    if (isRestored && currentIndex > 0) {
      const key = selectedCategory ? `${licenseClass}-${selectedCategory}` : `${licenseClass}-all`;
      saveStudyIndex(key, currentIndex);
    }
  }, [currentIndex, selectedCategory, licenseClass, saveStudyIndex, isRestored]);

  // Shuffle options if randomize is enabled
  const displayOptions: ShuffledOptions[] = useMemo(() => {
    if (!currentQuestion) return [];

    const options: ShuffledOptions[] = [
      { originalKey: 'A', displayKey: 'A', text: currentQuestion.options.A },
      { originalKey: 'B', displayKey: 'B', text: currentQuestion.options.B },
      { originalKey: 'C', displayKey: 'C', text: currentQuestion.options.C },
      { originalKey: 'D', displayKey: 'D', text: currentQuestion.options.D },
    ];

    if (randomizeOptions) {
      // Shuffle the array but keep display keys sequential
      const shuffled = [...options].sort(() => Math.random() - 0.5);
      return shuffled.map((opt, idx) => ({
        ...opt,
        displayKey: ['A', 'B', 'C', 'D'][idx] as 'A' | 'B' | 'C' | 'D',
      }));
    }

    return options;
  }, [currentQuestion, randomizeOptions]);

  // Map display selection back to original
  const getOriginalKey = (displayKey: 'A' | 'B' | 'C' | 'D'): 'A' | 'B' | 'C' | 'D' => {
    const option = displayOptions.find((o) => o.displayKey === displayKey);
    return option?.originalKey || displayKey;
  };

  // Map original correct answers to display keys for showing results
  const getDisplayKeysForCorrectAnswers = (): ('A' | 'B' | 'C' | 'D')[] => {
    if (!randomizeOptions) return currentQuestion?.correctAnswers || [];

    return (currentQuestion?.correctAnswers || []).map((originalKey) => {
      const option = displayOptions.find((o) => o.originalKey === originalKey);
      return option?.displayKey || originalKey;
    });
  };

  // Create a mapping from original keys to display keys
  const getKeyMapping = (): Record<string, string> => {
    const mapping: Record<string, string> = {};
    displayOptions.forEach((opt) => {
      mapping[opt.originalKey] = opt.displayKey;
    });
    return mapping;
  };

  // Replace original answer keys with display keys in explanation text
  const getAdaptedExplanation = (explanation: string): string => {
    if (!randomizeOptions) return explanation;

    const keyMapping = getKeyMapping();
    let adapted = explanation;

    // Build a map of original correct answers to display keys for multi-answer replacement
    const correctAnswers = currentQuestion?.correctAnswers || [];
    const displayAnswers = getDisplayKeysForCorrectAnswers();
    const answerMap: Record<string, string> = {};
    correctAnswers.forEach((orig, idx) => {
      answerMap[orig] = displayAnswers[idx] || orig;
    });

    // First, replace combined answer patterns like "答案是AC" "正确AB"
    // Sort by length descending to replace "AB" before "A"
    const answerEntries = Object.entries(answerMap).sort((a, b) => b[0].length - a[0].length);

    // Build the full correct answer string (e.g., "AC")
    const fullOriginalAnswer = correctAnswers.join('');
    const fullDisplayAnswer = displayAnswers.join('');

    if (fullOriginalAnswer !== fullDisplayAnswer && fullOriginalAnswer.length > 1) {
      // Replace the full combined answer first
      const combinedPatterns = [
        { regex: new RegExp(`(答案是|答案为|答案[：:])(\\s*)${fullOriginalAnswer}(?![A-Za-z])`, 'g'), replace: `$1$2${fullDisplayAnswer}` },
        { regex: new RegExp(`(正确|正确答案)(\\s*)${fullOriginalAnswer}(?![A-Za-z])`, 'g'), replace: `$1$2${fullDisplayAnswer}` },
      ];
      for (const { regex, replace } of combinedPatterns) {
        adapted = adapted.replace(regex, replace);
      }
    }

    // Then replace individual answer references (for single answers or remaining references)
    for (const [originalKey, displayKey] of answerEntries) {
      if (originalKey !== displayKey) {
        // Only replace these specific patterns (with word boundaries)
        const patterns = [
          // "答案是A" "答案为A" "答案：A" "答案:A" (not followed by another letter)
          { regex: new RegExp(`(答案是|答案为|答案[：:])(\\s*)${originalKey}(?![A-Za-z])`, 'g'), replace: `$1$2${displayKey}` },
          // "选择A" "选项A"
          { regex: new RegExp(`(选择|选项)(\\s*)${originalKey}(?![A-Za-z])`, 'g'), replace: `$1$2${displayKey}` },
          // "正确A" (when not part of a larger word)
          { regex: new RegExp(`(正确)(\\s*)${originalKey}(?![A-Za-z])`, 'g'), replace: `$1$2${displayKey}` },
          // 括号中的 (A) （A）
          { regex: new RegExp(`([（(])${originalKey}([）)])`, 'g'), replace: `$1${displayKey}$2` },
        ];

        for (const { regex, replace } of patterns) {
          adapted = adapted.replace(regex, replace);
        }
      }
    }

    return adapted;
  };

  const handleOptionToggle = (displayKey: 'A' | 'B' | 'C' | 'D') => {
    if (showAnswer) return;

    const originalKey = getOriginalKey(displayKey);

    setSelectedOptions((prev) => {
      if (prev.includes(originalKey)) {
        return prev.filter((o) => o !== originalKey);
      } else {
        return [...prev, originalKey];
      }
    });
  };

  const handleSubmit = () => {
    if (selectedOptions.length === 0 || !currentQuestion) return;
    setShowAnswer(true);

    // Record study progress
    const isCorrect = checkAnswer(selectedOptions, currentQuestion.correctAnswers);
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
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setShowAnswer(false);
      setSelectedOptions([]);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setShowAnswer(false);
      setSelectedOptions([]);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentQuestion) return;

      const key = e.key.toUpperCase();

      // A/B/C/D keys toggle options
      if (['A', 'B', 'C', 'D'].includes(key) && !showAnswer) {
        e.preventDefault();
        handleOptionToggle(key as 'A' | 'B' | 'C' | 'D');
      }

      // Enter key submits or goes to next
      if (key === 'ENTER') {
        e.preventDefault();
        if (!showAnswer) {
          if (selectedOptions.length > 0) {
            handleSubmit();
          }
        } else {
          handleNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentQuestion, showAnswer, selectedOptions, displayOptions]);

  const handleCategorySelect = (category: string) => {
    setSelectedCategory(category === selectedCategory ? null : category);
    setCurrentIndex(0);
    setShowAnswer(false);
    setSelectedOptions([]);
  };

  const isCorrect = showAnswer
    ? checkAnswer(selectedOptions, currentQuestion?.correctAnswers || [])
    : false;

  if (!currentQuestion) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">该类别暂无题目</p>
        <button
          onClick={onExit}
          className="mt-4 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
        >
          返回
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">
            {licenseClass}类学习模式
            {selectedCategory && (
              <span className="text-lg font-normal text-gray-600 ml-2">
                - {CATEGORY_LABELS[selectedCategory]}
              </span>
            )}
          </h2>
          <p className="text-gray-600 text-sm mt-1">
            题目 {currentIndex + 1} / {questions.length}
          </p>
        </div>
        <button
          onClick={onExit}
          className="px-4 py-2 text-gray-600 hover:text-gray-800"
        >
          退出
        </button>
      </div>

      {/* Category Filter */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => handleCategorySelect('')}
          className={`px-3 py-1 text-sm rounded-full border ${
            !selectedCategory
              ? 'bg-blue-500 text-white border-blue-500'
              : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300'
          }`}
        >
          全部题目 ({getQuestionsByClass(licenseClass).length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => handleCategorySelect(cat)}
            className={`px-3 py-1 text-sm rounded-full border ${
              selectedCategory === cat
                ? 'bg-blue-500 text-white border-blue-500'
                : 'bg-white text-gray-700 border-gray-300 hover:border-blue-300'
            }`}
          >
            {CATEGORY_LABELS[cat]} ({categoryStats[cat]})
          </button>
        ))}
      </div>

      {/* Settings */}
      <div className="mb-4 flex items-center gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={randomizeOptions}
            onChange={(e) => {
              // Clear state before changing randomize to avoid race condition
              setSelectedOptions([]);
              setShowAnswer(false);
              setRandomizeOptions(e.target.checked);
            }}
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700">随机选项顺序</span>
        </label>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
        <div
          className="bg-blue-500 h-2 rounded-full transition-all"
          style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-6">
        <div className="text-sm text-gray-500 mb-4">
          编号: {currentQuestion.id} | 分类: {CATEGORY_LABELS[currentQuestion.category]}
          {currentQuestion.correctAnswers.length > 1 && (
            <span className="ml-2 text-blue-600 font-medium">(多选题)</span>
          )}
        </div>

        <h3 className="text-xl font-semibold mb-6">{currentQuestion.question}</h3>

        {/* Options */}
        <div className="space-y-3">
          {displayOptions.map((option) => {
            const isSelected = selectedOptions.includes(option.originalKey);
            const isCorrectOption = currentQuestion.correctAnswers.includes(option.originalKey);

            return (
              <button
                key={option.displayKey}
                onClick={() => handleOptionToggle(option.displayKey)}
                disabled={showAnswer}
                className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                  showAnswer
                    ? isCorrectOption
                      ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                      : isSelected && !isCorrectOption
                      ? 'border-red-500 bg-red-50 dark:bg-red-900/20'
                      : 'border-gray-200 opacity-60'
                    : isSelected
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 hover:border-blue-300'
                }`}
              >
                <span className="font-bold mr-3">{option.displayKey}.</span>
                {option.text}
                {showAnswer && isCorrectOption && (
                  <span className="ml-2 text-green-600 font-bold">✓</span>
                )}
                {showAnswer && isSelected && !isCorrectOption && (
                  <span className="ml-2 text-red-600 font-bold">✗</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Submit / Result */}
        {!showAnswer ? (
          <button
            onClick={handleSubmit}
            disabled={selectedOptions.length === 0}
            className="w-full mt-6 py-3 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            提交答案
          </button>
        ) : (
          (() => {
            const displayCorrectAnswers = getDisplayKeysForCorrectAnswers();
            // Map selected options (original keys) to display keys for showing user's answer
            const displaySelectedAnswers = selectedOptions.map((originalKey) => {
              const option = displayOptions.find((o) => o.originalKey === originalKey);
              return option?.displayKey || originalKey;
            });
            return (
              <div className={`mt-6 p-4 rounded-lg ${isCorrect ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
                <p className={`font-bold text-lg ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                  {isCorrect ? '✓ 回答正确！' : '✗ 回答错误'}
                </p>
                <p className="text-gray-700 dark:text-gray-300 mt-2">
                  正确答案: <span className="font-bold">{formatAnswers(displayCorrectAnswers)}</span>
                  {selectedOptions.length > 0 && (
                    <span className="ml-4">
                      你的答案: <span className="font-bold">{formatAnswers(displaySelectedAnswers)}</span>
                    </span>
                  )}
                </p>

                {/* Explanation */}
                <div className="mt-4 p-3 bg-white dark:bg-gray-700 rounded border-l-4 border-blue-500">
                  <p className="font-semibold text-blue-800 dark:text-blue-200 mb-1">解析:</p>
                  {randomizeOptions && (
                    <p className="text-amber-600 text-sm mb-2 italic">
                      提示：选项已随机排序，解析中的选项编号对应原始顺序
                    </p>
                  )}
                  {currentQuestion.explanation ? (
                    <p className="text-gray-700 dark:text-gray-300">{getAdaptedExplanation(currentQuestion.explanation)}</p>
                  ) : (
                    <p className="text-gray-500 italic">
                      本题考查{CATEGORY_LABELS[currentQuestion.category]}相关知识。
                      正确答案为{displayCorrectAnswers.join('')}。
                      {currentQuestion.correctAnswers.length > 1
                        ? '本题为多选题，需要选择所有正确选项。'
                        : '本题为单选题。'}
                    </p>
                  )}
                </div>
              </div>
            );
          })()
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className="px-6 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          上一题
        </button>
        <button
          onClick={handleNext}
          disabled={currentIndex === questions.length - 1}
          className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          下一题
        </button>
      </div>
    </div>
  );
}
