'use client';

import { useState, useEffect, useCallback } from 'react';
import { LicenseClass } from '../data/types';

interface StudyProgress {
  questionId: string;
  licenseClass: LicenseClass;
  category: string;
  isCorrect: boolean;
  timestamp: number;
}

interface WrongQuestion {
  questionId: string;
  licenseClass: LicenseClass;
  category: string;
  wrongCount: number;
  lastWrongAt: number;
}

interface ProgressData {
  studyHistory: StudyProgress[];
  wrongQuestions: WrongQuestion[];
  lastStudyIndex: Record<string, number>; // key: "A-category" or "A-all"
}

const STORAGE_KEY = 'amateur-radio-progress';
const MAX_HISTORY = 1000; // 最多保存1000条学习记录
const MAX_WRONG = 500; // 最多保存500道错题

function getInitialData(): ProgressData {
  return {
    studyHistory: [],
    wrongQuestions: [],
    lastStudyIndex: {},
  };
}

function loadProgress(): ProgressData {
  if (typeof window === 'undefined') return getInitialData();

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load progress:', e);
  }
  return getInitialData();
}

function saveProgress(data: ProgressData) {
  if (typeof window === 'undefined') return;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save progress:', e);
  }
}

export function useProgress() {
  const [data, setData] = useState<ProgressData>(getInitialData);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setData(loadProgress());
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      saveProgress(data);
    }
  }, [data, isLoaded]);

  const recordStudy = useCallback((progress: Omit<StudyProgress, 'timestamp'>) => {
    setData(prev => {
      const newHistory = [...prev.studyHistory, { ...progress, timestamp: Date.now() }];
      // Keep only recent history
      if (newHistory.length > MAX_HISTORY) {
        newHistory.splice(0, newHistory.length - MAX_HISTORY);
      }
      return { ...prev, studyHistory: newHistory };
    });
  }, []);

  const recordWrongQuestion = useCallback((questionId: string, licenseClass: LicenseClass, category: string) => {
    setData(prev => {
      const existing = prev.wrongQuestions.find(w => w.questionId === questionId);
      let newWrongQuestions: WrongQuestion[];

      if (existing) {
        newWrongQuestions = prev.wrongQuestions.map(w =>
          w.questionId === questionId
            ? { ...w, wrongCount: w.wrongCount + 1, lastWrongAt: Date.now() }
            : w
        );
      } else {
        newWrongQuestions = [
          ...prev.wrongQuestions,
          { questionId, licenseClass, category, wrongCount: 1, lastWrongAt: Date.now() }
        ];
        // Keep only recent wrong questions
        if (newWrongQuestions.length > MAX_WRONG) {
          newWrongQuestions.sort((a, b) => b.lastWrongAt - a.lastWrongAt);
          newWrongQuestions = newWrongQuestions.slice(0, MAX_WRONG);
        }
      }

      return { ...prev, wrongQuestions: newWrongQuestions };
    });
  }, []);

  const removeWrongQuestion = useCallback((questionId: string) => {
    setData(prev => ({
      ...prev,
      wrongQuestions: prev.wrongQuestions.filter(w => w.questionId !== questionId)
    }));
  }, []);

  const saveStudyIndex = useCallback((key: string, index: number) => {
    setData(prev => ({
      ...prev,
      lastStudyIndex: { ...prev.lastStudyIndex, [key]: index }
    }));
  }, []);

  const getStudyIndex = useCallback((key: string): number => {
    return data.lastStudyIndex[key] || 0;
  }, [data.lastStudyIndex]);

  const getWrongQuestionsByClass = useCallback((licenseClass: LicenseClass): WrongQuestion[] => {
    return data.wrongQuestions.filter(w => w.licenseClass === licenseClass);
  }, [data.wrongQuestions]);

  const getStudyStats = useCallback((licenseClass: LicenseClass) => {
    const history = data.studyHistory.filter(h => h.licenseClass === licenseClass);
    const total = history.length;
    const correct = history.filter(h => h.isCorrect).length;
    const wrong = total - correct;
    const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

    return { total, correct, wrong, accuracy };
  }, [data.studyHistory]);

  const clearAllProgress = useCallback(() => {
    setData(getInitialData());
  }, []);

  return {
    isLoaded,
    recordStudy,
    recordWrongQuestion,
    removeWrongQuestion,
    saveStudyIndex,
    getStudyIndex,
    getWrongQuestionsByClass,
    getStudyStats,
    clearAllProgress,
    wrongQuestions: data.wrongQuestions,
  };
}
