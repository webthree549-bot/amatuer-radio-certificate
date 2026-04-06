'use client';

import { useState } from 'react';
import { LicenseClass } from '../data/types';
import { LicenseSelector } from '../components/LicenseSelector';
import { StudyMode } from '../components/StudyMode';
import { QuizMode } from '../components/QuizMode';
import { WrongQuestionMode } from '../components/WrongQuestionMode';
import { useProgress } from '../hooks/useProgress';

type AppState =
  | { type: 'home' }
  | { type: 'selecting'; mode: 'study' | 'quiz' | 'wrong' }
  | { type: 'studying'; licenseClass: LicenseClass }
  | { type: 'quizzing'; licenseClass: LicenseClass }
  | { type: 'wrongQuestions'; licenseClass: LicenseClass };

export default function Home() {
  const [appState, setAppState] = useState<AppState>({ type: 'home' });
  const [selectedLicense, setSelectedLicense] = useState<LicenseClass | null>(null);
  const { isLoaded, getStudyStats, getWrongQuestionsByClass, clearAllProgress } = useProgress();

  const handleModeSelect = (mode: 'study' | 'quiz' | 'wrong') => {
    if (selectedLicense) {
      if (mode === 'study') {
        setAppState({ type: 'studying', licenseClass: selectedLicense });
      } else if (mode === 'quiz') {
        setAppState({ type: 'quizzing', licenseClass: selectedLicense });
      } else {
        setAppState({ type: 'wrongQuestions', licenseClass: selectedLicense });
      }
    } else {
      setAppState({ type: 'selecting', mode });
    }
  };

  const handleLicenseSelect = (licenseClass: LicenseClass) => {
    setSelectedLicense(licenseClass);
    if (appState.type === 'selecting') {
      if (appState.mode === 'study') {
        setAppState({ type: 'studying', licenseClass });
      } else if (appState.mode === 'quiz') {
        setAppState({ type: 'quizzing', licenseClass });
      } else {
        setAppState({ type: 'wrongQuestions', licenseClass });
      }
    }
  };

  const handleExit = () => {
    setAppState({ type: 'home' });
  };

  // Home Screen
  if (appState.type === 'home') {
    const statsA = isLoaded ? getStudyStats('A') : { total: 0, correct: 0, wrong: 0, accuracy: 0 };
    const statsB = isLoaded ? getStudyStats('B') : { total: 0, correct: 0, wrong: 0, accuracy: 0 };
    const statsC = isLoaded ? getStudyStats('C') : { total: 0, correct: 0, wrong: 0, accuracy: 0 };
    const wrongA = isLoaded ? getWrongQuestionsByClass('A').length : 0;
    const wrongB = isLoaded ? getWrongQuestionsByClass('B').length : 0;
    const wrongC = isLoaded ? getWrongQuestionsByClass('C').length : 0;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
        <div className="container mx-auto px-4 py-12">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
              业余无线电学习考试平台
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              支持 A类、B类、C类 业余电台操作证学习与模拟考试
            </p>
          </div>

          {/* License Selector */}
          <div className="max-w-4xl mx-auto mb-12">
            <h2 className="text-xl font-semibold text-center mb-6 text-gray-800 dark:text-gray-200">
              选择操作证类别
            </h2>
            <LicenseSelector selected={selectedLicense} onSelect={setSelectedLicense} />
          </div>

          {/* Mode Selection */}
          <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <button
              onClick={() => handleModeSelect('study')}
              className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all border-2 border-transparent hover:border-blue-500"
            >
              <div className="text-4xl mb-4">📚</div>
              <h3 className="text-xl font-bold mb-2">学习模式</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                按分类浏览题目，查看答案解析
              </p>
            </button>

            <button
              onClick={() => handleModeSelect('quiz')}
              className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all border-2 border-transparent hover:border-green-500"
            >
              <div className="text-4xl mb-4">📝</div>
              <h3 className="text-xl font-bold mb-2">模拟考试</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                随机抽题进行模拟测试
              </p>
            </button>

            <button
              onClick={() => handleModeSelect('wrong')}
              className="p-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-xl transition-all border-2 border-transparent hover:border-red-500 relative"
            >
              <div className="text-4xl mb-4">❌</div>
              <h3 className="text-xl font-bold mb-2">错题练习</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                针对性练习答错的题目
              </p>
              {(wrongA > 0 || wrongB > 0 || wrongC > 0) && (
                <div className="absolute top-4 right-4 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">
                  {wrongA + wrongB + wrongC}
                </div>
              )}
            </button>
          </div>

          {/* Progress Stats */}
          {isLoaded && (statsA.total > 0 || statsB.total > 0 || statsC.total > 0) && (
            <div className="max-w-4xl mx-auto mb-12">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200">
                  📊 学习进度
                </h3>
                <button
                  onClick={() => {
                    if (confirm('确定要清空所有学习进度吗？')) {
                      clearAllProgress();
                    }
                  }}
                  className="text-xs text-red-500 hover:text-red-700"
                >
                  清空进度
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {['A', 'B', 'C'].map((cls) => {
                  const stats = cls === 'A' ? statsA : cls === 'B' ? statsB : statsC;
                  const wrong = cls === 'A' ? wrongA : cls === 'B' ? wrongB : wrongC;
                  if (stats.total === 0) return null;
                  return (
                    <div key={cls} className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-bold">{cls}类</span>
                        <span className="text-sm text-gray-500">{stats.total}题</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-green-600">✓ {stats.correct}</span>
                        <span className="text-red-600">✗ {stats.wrong}</span>
                        <span className="text-blue-600">{stats.accuracy}%</span>
                      </div>
                      {wrong > 0 && (
                        <div className="mt-2 text-xs text-red-500">
                          有 {wrong} 道错题待练习
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tips */}
          <div className="max-w-2xl mx-auto p-6 bg-white/50 dark:bg-gray-800/50 rounded-xl">
            <h4 className="font-semibold mb-3 text-gray-800 dark:text-gray-200">💡 使用提示</h4>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li>• A类：入门级，适合初学者，可操作25W以下设备</li>
              <li>• B类：中级，可操作500W以下设备</li>
              <li>• C类：高级，功率不受限（需符合国家标准）</li>
              <li>• 模拟考试中可使用键盘 A/B/C/D 快速作答</li>
              <li>• 错题会自动收录，可随时进入错题练习巩固</li>
              <li>• 学习进度自动保存，下次可继续学习</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // License Selection Screen (when mode selected before license)
  if (appState.type === 'selecting') {
    const modeText = {
      study: '选择学习类别',
      quiz: '选择考试类别',
      wrong: '选择错题练习类别',
    }[appState.mode];

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">{modeText}</h2>
            <button
              onClick={() => setAppState({ type: 'home' })}
              className="text-gray-600 hover:text-gray-800 mt-2"
            >
              ← 返回首页
            </button>
          </div>
          <LicenseSelector selected={null} onSelect={handleLicenseSelect} />
        </div>
      </div>
    );
  }

  // Study Mode
  if (appState.type === 'studying') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="container mx-auto px-4">
          <StudyMode licenseClass={appState.licenseClass} onExit={handleExit} />
        </div>
      </div>
    );
  }

  // Quiz Mode
  if (appState.type === 'quizzing') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="container mx-auto px-4">
          <QuizMode licenseClass={appState.licenseClass} onExit={handleExit} />
        </div>
      </div>
    );
  }

  // Wrong Questions Mode
  if (appState.type === 'wrongQuestions') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
        <div className="container mx-auto px-4">
          <WrongQuestionMode licenseClass={appState.licenseClass} onExit={handleExit} />
        </div>
      </div>
    );
  }

  return null;
}
