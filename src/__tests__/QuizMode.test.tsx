import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QuizMode } from '../components/QuizMode';
import * as questionsModule from '../data/questions';

jest.mock('../data/questions', () => ({
  getQuestionsByClass: jest.fn(),
  getCategoryStats: jest.fn(),
}));

describe('QuizMode', () => {
  const mockOnExit = jest.fn();
  const mockQuestions = [
    {
      id: 'A-001',
      licenseClass: 'A',
      category: 'regulations',
      question: 'Quiz question 1?',
      options: { A: 'A', B: 'B', C: 'C', D: 'D' },
      correctAnswers: ['A'],
    },
    {
      id: 'A-002',
      licenseClass: 'A',
      category: 'safety',
      question: 'Quiz question 2?',
      options: { A: 'A', B: 'B', C: 'C', D: 'D' },
      correctAnswers: ['C'],
    },
  ];

  beforeEach(() => {
    mockOnExit.mockClear();
    (questionsModule.getQuestionsByClass as jest.Mock).mockReturnValue(mockQuestions);
    (questionsModule.getCategoryStats as jest.Mock).mockReturnValue({
      regulations: 1,
      safety: 1,
    });
  });

  it('renders setup screen with mode selection', () => {
    render(<QuizMode licenseClass="A" onExit={mockOnExit} />);

    expect(screen.getByText('A类模拟考试')).toBeInTheDocument();
    expect(screen.getByText('真实考试模式')).toBeInTheDocument();
    expect(screen.getByText('自由练习模式')).toBeInTheDocument();
  });

  it('switches to practice mode settings', () => {
    render(<QuizMode licenseClass="A" onExit={mockOnExit} />);

    fireEvent.click(screen.getByText('自由练习模式'));

    expect(screen.getByText('选择题目数量')).toBeInTheDocument();
    expect(screen.getByText('选择分类（可选）')).toBeInTheDocument();
  });

  it('shows exam distribution for real exam mode', () => {
    render(<QuizMode licenseClass="A" onExit={mockOnExit} />);

    expect(screen.getByText(/A类考试题型分布/)).toBeInTheDocument();
    expect(screen.getByText('30题')).toBeInTheDocument();
  });

  it('starts quiz and shows first question', async () => {
    render(<QuizMode licenseClass="A" onExit={mockOnExit} />);

    fireEvent.click(screen.getByText('开始考试'));

    await waitFor(() => {
      expect(screen.getByText(/第 1 题/)).toBeInTheDocument();
    });
  });

  it('allows selecting and submitting answers', async () => {
    render(<QuizMode licenseClass="A" onExit={mockOnExit} />);

    fireEvent.click(screen.getByText('开始考试'));

    await waitFor(() => {
      const optionA = screen.getByText('A.').closest('button');
      fireEvent.click(optionA!);
    });

    const submitBtn = screen.getByText(/提交答案/);
    expect(submitBtn).toBeEnabled();

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/第 2 题/)).toBeInTheDocument();
    });
  });

  it('shows final results after completing quiz', async () => {
    render(<QuizMode licenseClass="A" onExit={mockOnExit} />);

    fireEvent.click(screen.getByText('开始考试'));

    // Answer both questions
    for (let i = 0; i < 2; i++) {
      await waitFor(() => {
        const option = screen.getByText('A.').closest('button');
        fireEvent.click(option!);
      });

      fireEvent.click(screen.getByText(/提交答案/));
    }

    await waitFor(() => {
      expect(screen.getByText('考试结果')).toBeInTheDocument();
      expect(screen.getByText(/正确率/)).toBeInTheDocument();
    });
  });

  it('calls onExit from results screen', async () => {
    render(<QuizMode licenseClass="A" onExit={mockOnExit} />);

    fireEvent.click(screen.getByText('开始考试'));

    // Complete quiz quickly
    for (let i = 0; i < 2; i++) {
      await waitFor(() => {
        const option = screen.getByText('A.').closest('button');
        fireEvent.click(option!);
      });
      fireEvent.click(screen.getByText(/提交答案/));
    }

    await waitFor(() => {
      // Use getAllByText since there are two "返回首页" buttons (header and results)
      expect(screen.getAllByText('返回首页').length).toBeGreaterThanOrEqual(1);
    });

    // Click the one in the results (the second one with bg-gray-200 class)
    const buttons = screen.getAllByText('返回首页');
    fireEvent.click(buttons[buttons.length - 1]);
    expect(mockOnExit).toHaveBeenCalled();
  });
});
