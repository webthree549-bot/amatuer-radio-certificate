# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## Project Overview

业余无线电学习考试平台 - Amateur Radio License Learning and Exam Platform

A web application for studying and practicing amateur radio license exams (A类, B类, C类).

## Commands

```bash
# Development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint

# Verify question extraction
python3 scripts/verify-questions.py
```

## Architecture

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS 4
- **Structure**: `src/app/` directory with App Router pattern

## Project Structure

```
src/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Home page with mode selection
│   └── globals.css         # Global styles
├── components/
│   ├── LicenseSelector.tsx # License class selector (A/B/C)
│   ├── StudyMode.tsx       # Learning mode with explanations and answer order toggle
│   └── QuizMode.tsx        # Quiz mode with real exam distribution
├── data/
│   ├── types.ts            # Question, QuizResult, LicenseClass types + helpers
│   ├── exam-config.ts      # Real exam configurations (question counts, passing scores)
│   ├── questions.ts        # Combined question database (2,714 questions)
│   ├── classA-questions.ts # A类题库 - 598 questions
│   ├── classB-questions.ts # B类题库 - 997 questions
│   └── classC-questions.ts # C类题库 - 1,119 questions
scripts/
├── extract-pdf-questions.py  # PDF extraction tool
├── verify-questions.py       # Question bank verification tool
└── import-questions.js       # Generic import tool
```

## Data Types

Key types in `src/data/types.ts`:
- `Question` - id, licenseClass, category, question, options (A/B/C/D), **correctAnswers** (array for multi-answer), explanation
- `LicenseClass` - 'A' | 'B' | 'C'
- `QuizResult` - tracks user answers (array) and correctness

Helper functions in types.ts:
- `isMultipleChoice(question)` - check if question has multiple correct answers
- `checkAnswer(selected, correct)` - verify if selected answers match correct answers
- `formatAnswers(answers)` - format answer array as string (e.g., "AC", "ABCD")

Categories: regulations (法律法规), safety (安全操作), propagation (电波传播), antennas (天线技术), circuits (电路基础), emissions (发射与调制), receivers (接收技术), equipment (设备使用), procedures (操作程序)

## Question Database

The app includes **3,108 real exam questions** (2,566 single-answer + 542 multi-answer):
- **A类**: 683 questions (547 single + 136 multi)
- **B类**: 1,143 questions (947 single + 196 multi)
- **C类**: 1,282 questions (1,072 single + 210 multi)

Note: A/B/C classes share some questions (~2,500 unique total). Question IDs use [I]MC format (e.g., MC1-0001).

### Exam Configurations (src/data/exam-config.ts)

Real exam settings for each license class:
- **A类**: 30 questions, 40 min, 25 correct to pass (83%), category distribution defined
- **B类**: 50 questions, 60 min, 40 correct to pass (80%), category distribution defined
- **C类**: 80 questions, 90 min, 60 correct to pass (75%), category distribution defined

Use `getExamConfig(licenseClass)` and `isPassing(score, licenseClass)` functions.

### Updating Questions from PDFs

If you need to re-extract questions from the PDF files in `test-base/`:

```bash
# Install pdfplumber first
pip3 install pdfplumber --user --break-system-packages

# Extract each class
python3 scripts/extract-pdf-questions.py test-base/A类题库.pdf --class A --ts-output src/data/classA-questions.ts
python3 scripts/extract-pdf-questions.py test-base/B类题库.pdf --class B --ts-output src/data/classB-questions.ts
python3 scripts/extract-pdf-questions.py test-base/C类题库.pdf --class C --ts-output src/data/classC-questions.ts

# Verify extraction
python3 scripts/verify-questions.py
```

## Features

### Study Mode (StudyMode.tsx)
- Browse questions by category
- **Answer Order Toggle**: Checkbox to randomize option order for memory training
- **Explanations**: Shows explanation for each question (auto-generated if not in data)
- Toggle multiple options, submit to see correct/incorrect
- Shows ✓ for correct options, ✗ for wrong selected options

### Quiz Mode (QuizMode.tsx)
Two modes:

**Real Exam Mode**
- Uses exam-config.ts distribution
- Generates questions according to official category distribution
- Shows pass/fail result with exact passing threshold

**Practice Mode**
- Customizable question count (5/10/15/20/30/50)
- Optional category filter
- Same UI as real exam

Both modes:
- Toggle multiple options (A/B/C/D)
- Press Enter to submit
- Score review shows "(多选)" label for multi-answer questions
- Question-by-question review with correct answers

### Multi-Answer Support
- Single and multiple choice questions have identical UI (no visual distinction)
- User must select ALL correct answers (no partial credit)
- Only the result screen distinguishes multi-answer questions

## Keyboard Shortcuts

| Key | Function |
|-----|----------|
| A/B/C/D | Toggle option selection |
| Enter | Submit answer |

## Notes

- Uses Next.js App Router
- Tailwind CSS v4 configured
- Dark mode support via `dark:` classes
- Multi-answer questions require ALL correct answers selected to score
