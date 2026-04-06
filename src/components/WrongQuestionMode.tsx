'use client';

import { useState, useMemo, useEffect } from 'react';
import { LicenseClass, Question, CATEGORY_LABELS, checkAnswer, formatAnswers } from '../data/types';
import { getQuestionsByClass } from '../data/questions';
import { useProgress } from '../hooks/useProgress';

interface WrongQuestionModeProps {
  licenseClass: LicenseClass;
  onExit: () => void;
}

interface DisplayOption {
  originalKey: 'A' | 'B' | 'C' | 'D';
  displayKey: 'A' | 'B' | 'C' | 'D';
  text: string;
}

export function WrongQuestionMode({ licenseClass, onExit }: WrongQuestionModeProps) {
  const {
    isLoaded,
    wrongQuestions,
    removeWrongQuestion,
    recordStudy,
    recordWrongQuestion,
  } = useProgress();

  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<('A' | 'B' | 'C' | 'D')[]>([]);
  const [randomizeOptions, setRandomizeOptions] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(new Set());

  // Get wrong questions for this class - filter from wrongQuestions state directly
  const wrongQuestionsList = useMemo(() => {
    return wrongQuestions.filter(w => w.licenseClass === licenseClass);
  }, [wrongQuestions, licenseClass, isLoaded]);

  // Get full question data
  const allQuestions = getQuestionsByClass(licenseClass);
  const questions = useMemo(() => {
    const wrongIds = new Set(wrongQuestionsList.map(w => w.questionId));
    return allQuestions.filter(q => wrongIds.has(q.id) && !masteredIds.has(q.id));
  }, [allQuestions, wrongQuestionsList, masteredIds]);

  const currentQuestion: Question | undefined = questions[currentIndex];

  // Shuffle options
  const displayOptions: DisplayOption[] = useMemo(() => {
    if (!currentQuestion) return [];

    const options: DisplayOption[] = [
      { originalKey: 'A', displayKey: 'A', text: currentQuestion.options.A },
      { originalKey: 'B', displayKey: 'B', text: currentQuestion.options.B },
      { originalKey: 'C', displayKey: 'C', text: currentQuestion.options.C },
      { originalKey: 'D', displayKey: 'D', text: currentQuestion.options.D },
    ];

    if (randomizeOptions) {
      const shuffled = [...options].sort(() => Math.random() - 0.5);
      return shuffled.map((opt, idx) => ({
        ...opt,
        displayKey: ['A', 'B', 'C', 'D'][idx] as 'A' | 'B' | 'C' | 'D',
      }));
    }

    return options;
  }, [currentQuestion, randomizeOptions]);

  // Map display key to original
  const getOriginalKey = (displayKey: 'A' | 'B' | 'C' | 'D'): 'A' | 'B' | 'C' | 'D' => {
    const option = displayOptions.find((o) => o.displayKey === displayKey);
    return option?.originalKey || displayKey;
  };

  // Get display keys for correct answers
  const getDisplayKeysForCorrectAnswers = (): ('A' | 'B' | 'C' | 'D')[] => {
    if (!randomizeOptions) return currentQuestion?.correctAnswers || [];

    return (currentQuestion?.correctAnswers || []).map((originalKey) => {
      const option = displayOptions.find((o) => o.originalKey === originalKey);
      return option?.displayKey || originalKey;
    });
  };

  // Get display keys for selected answers
  const getDisplayKeysForSelected = (): ('A' | 'B' | 'C' | 'D')[] => {
    return selectedOptions.map((originalKey) => {
      const option = displayOptions.find((o) => o.originalKey === originalKey);
      return option?.displayKey || originalKey;
    });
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
    if (selectedOptions.length === 0) return;
    setShowAnswer(true);

    // Record study progress
    if (currentQuestion) {
      const isCorrect = checkAnswer(selectedOptions, currentQuestion.correctAnswers);
      recordStudy({
        questionId: currentQuestion.id,
        licenseClass,
        category: currentQuestion.category,
        isCorrect,
      });

      if (!isCorrect) {
        recordWrongQuestion(currentQuestion.id, licenseClass, currentQuestion.category);
      }
    }
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setShowAnswer(false);
      setSelectedOptions([]);
    }
  };

  const handleMastered = () => {
    if (currentQuestion) {
      removeWrongQuestion(currentQuestion.id);
      setMasteredIds(prev => new Set([...prev, currentQuestion.id]));

      // Move to next or exit if no more
      if (questions.length <= 1) {
        onExit();
      } else {
        handleNext();
      }
    }
  };

  const handleRetry = () => {
    setShowAnswer(false);
    setSelectedOptions([]);
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!currentQuestion) return;

      const key = e.key.toUpperCase();

      if (['A', 'B', 'C', 'D'].includes(key) && !showAnswer) {
        e.preventDefault();
        handleOptionToggle(key as 'A' | 'B' | 'C' | 'D');
      } else if (key === 'ENTER') {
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

  // Adapt explanation for randomized options
  const getAdaptedExplanation = (explanation: string): string => {
    if (!randomizeOptions) return explanation;

    // Create mapping from original to display
    const mapping: Record<string, string> = {};
    displayOptions.forEach((opt) => {
      mapping[opt.originalKey] = opt.displayKey;
    });

    let adapted = explanation;
    const sortedKeys = Object.keys(mapping).sort((a, b) => b.length - a.length);

    for (const originalKey of sortedKeys) {
      const displayKey = mapping[originalKey];
      if (originalKey !== displayKey) {
        const patterns = [
          { regex: new RegExp(`(答案是|答案为|答案[：:])(\\s*)${originalKey}(?![A-Za-z])`, 'g'), replace: `$1$2${displayKey}` },
          { regex: new RegExp(`(选择|选项)(\\s*)${originalKey}(?![A-Za-z])`, 'g'), replace: `$1$2${displayKey}` },
          { regex: new RegExp(`(正确)(\\s*)${originalKey}(?![A-Za-z])`, 'g'), replace: `$1$2${displayKey}` },
          { regex: new RegExp(`([（(])${originalKey}([）)])`, 'g'), replace: `$1${displayKey}$2` },
        ];

        for (const { regex, replace } of patterns) {
          adapted = adapted.replace(regex, replace);
        }
      }
    }

    return adapted;
  };

  if (!isLoaded) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">加载中...</p>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-12">
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-8">
          <p className="text-2xl font-bold text-green-700 mb-4">🎉 恭喜！</p>
          <p className="text-gray-700 dark:text-gray-300 mb-2">
            你当前没有错题记录，或者所有错题都已掌握。
          </p>
          <p className="text-gray-500 text-sm">
            在学习和考试模式中答错的题目会自动收录到这里。
          </p>
        </div>
        <button
          onClick={onExit}
          className="mt-6 px-6 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
        >
          返回
        </button>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">暂无题目</p>
        <button
          onClick={onExit}
          className="mt-4 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
        >
          返回
        </button>
      </div>
    );
  }

  const isCorrect = showAnswer
    ? checkAnswer(selectedOptions, currentQuestion?.correctAnswers || [])
    : false;

  const wrongCount = wrongQuestionsList.find(w => w.questionId === currentQuestion.id)?.wrongCount || 1;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">
            {licenseClass}类错题练习
            <span className="text-lg font-normal text-red-600 ml-2">
              (共{questions.length}道错题)
            </span>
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

      {/* Settings */}
      <div className="mb-4 flex items-center gap-4">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={randomizeOptions}
            onChange={(e) => {
              setRandomizeOptions(e.target.checked);
              setShowAnswer(false);
              setSelectedOptions([]);
            }}
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700">随机选项顺序</span>
        </label>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
        <div
          className="bg-red-500 h-2 rounded-full transition-all"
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
          {wrongCount > 1 && (
            <span className="ml-2 text-red-600 font-medium">
              错{wrongCount}次
            </span>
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
            const displaySelectedAnswers = getDisplayKeysForSelected();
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
                    <p className="text-gray-700 dark:text-gray-300">
                      {getAdaptedExplanation(currentQuestion.explanation)}
                    </p>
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

                {/* Action Buttons */}
                <div className="flex gap-3 mt-4">
                  {isCorrect ? (
                    <button
                      onClick={handleMastered}
                      className="flex-1 py-2 bg-green-500 text-white rounded-lg font-semibold hover:bg-green-600"
                    >
                      ✓ 已掌握，移除错题
                    </button>
                  ) : (
                    <button
                      onClick={handleRetry}
                      className="flex-1 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600"
                    >
                      再试一次
                    </button>
                  )}
                  <button
                    onClick={handleNext}
                    disabled={currentIndex >= questions.length - 1}
                    className="flex-1 py-2 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 disabled:opacity-50"
                  >
                    下一题
                  </button>
                </div>
              </div>
            );
          })()
        )}
      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
          className="px-6 py-2 bg-gray-200 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          上一题
        </button>
        <button
          onClick={handleNext}
          disabled={currentIndex >= questions.length - 1}
          className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          下一题
        </button>
      </div>
    </div>
  );
}
