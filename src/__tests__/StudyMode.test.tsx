import { render, screen, fireEvent } from '@testing-library/react';
import { StudyMode } from '../components/StudyMode';
import * as questionsModule from '../data/questions';

// Mock the questions module
jest.mock('../data/questions', () => ({
  getQuestionsByClass: jest.fn(),
  getCategoryStats: jest.fn(),
}));

describe('StudyMode', () => {
  const mockOnExit = jest.fn();
  const mockQuestions = [
    {
      id: 'A-001',
      licenseClass: 'A',
      category: 'regulations',
      question: 'Test question 1?',
      options: { A: 'Option A', B: 'Option B', C: 'Option C', D: 'Option D' },
      correctAnswers: ['A'],
      explanation: 'This is the explanation',
    },
    {
      id: 'A-002',
      licenseClass: 'A',
      category: 'safety',
      question: 'Test question 2?',
      options: { A: 'Option A', B: 'Option B', C: 'Option C', D: 'Option D' },
      correctAnswers: ['A', 'C'],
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

  it('renders study mode with questions', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    expect(screen.getByText('A类学习模式')).toBeInTheDocument();
    expect(screen.getByText('题目 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('Test question 1?')).toBeInTheDocument();
  });

  it('displays category buttons', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    // Use getAllByText since "法律法规" appears in both button and question meta
    expect(screen.getAllByText(/法律法规/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/安全操作/).length).toBeGreaterThanOrEqual(1);
  });

  it('allows selecting options', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    const optionA = screen.getByText('Option A').closest('button');
    fireEvent.click(optionA!);

    expect(screen.getByText('提交答案')).toBeEnabled();
  });

  it('submits answer and shows result', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    // Select option A
    const optionA = screen.getByText('Option A').closest('button');
    fireEvent.click(optionA!);

    // Submit
    fireEvent.click(screen.getByText('提交答案'));

    // Check result display
    expect(screen.getByText(/回答正确/)).toBeInTheDocument();
    expect(screen.getByText(/解析/)).toBeInTheDocument();
  });

  it('shows incorrect result for wrong answer', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    // Select wrong option B
    const optionB = screen.getByText('Option B').closest('button');
    fireEvent.click(optionB!);

    // Submit
    fireEvent.click(screen.getByText('提交答案'));

    expect(screen.getByText(/回答错误/)).toBeInTheDocument();
  });

  it('toggles randomize options', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    const checkbox = screen.getByLabelText('随机选项顺序');
    expect(checkbox).not.toBeChecked();

    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
  });

  it('navigates to next question', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    fireEvent.click(screen.getByText('下一题'));
    expect(screen.getByText('题目 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('Test question 2?')).toBeInTheDocument();
  });

  it('calls onExit when exit button clicked', () => {
    render(<StudyMode licenseClass="A" onExit={mockOnExit} />);

    fireEvent.click(screen.getByText('退出'));
    expect(mockOnExit).toHaveBeenCalled();
  });
});
