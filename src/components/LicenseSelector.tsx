'use client';

import { LicenseClass, LICENSE_CLASS_LABELS } from '../data/types';

interface LicenseSelectorProps {
  selected: LicenseClass | null;
  onSelect: (licenseClass: LicenseClass) => void;
}

export function LicenseSelector({ selected, onSelect }: LicenseSelectorProps) {
  const classes: LicenseClass[] = ['A', 'B', 'C'];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {classes.map((cls) => (
        <button
          key={cls}
          onClick={() => onSelect(cls)}
          className={`p-6 rounded-xl border-2 text-left transition-all ${
            selected === cls
              ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
              : 'border-gray-200 hover:border-blue-300 dark:border-gray-700 dark:hover:border-blue-700'
          }`}
        >
          <div className="text-3xl font-bold mb-2">{cls}类</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">
            {LICENSE_CLASS_LABELS[cls]}
          </div>
          <div className="mt-4 text-xs text-gray-500">
            {cls === 'A' && '入门级 - 适合初学者'}
            {cls === 'B' && '中级 - 需要A类基础'}
            {cls === 'C' && '高级 - 需要B类基础'}
          </div>
        </button>
      ))}
    </div>
  );
}
