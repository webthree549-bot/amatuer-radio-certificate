import { render, screen, fireEvent } from '@testing-library/react';
import Home from '../app/page';

// Mock child components
jest.mock('../components/LicenseSelector', () => ({
  LicenseSelector: ({ onSelect, selected }: { onSelect: (c: string) => void; selected: string | null }) => (
    <div data-testid="license-selector">
      <button onClick={() => onSelect('A')}>Select A</button>
      <button onClick={() => onSelect('B')}>Select B</button>
      <button onClick={() => onSelect('C')}>Select C</button>
      <span>Selected: {selected || 'none'}</span>
    </div>
  ),
}));

jest.mock('../components/StudyMode', () => ({
  StudyMode: ({ onExit }: { onExit: () => void }) => (
    <div data-testid="study-mode">
      <span>Study Mode</span>
      <button onClick={onExit}>Exit Study</button>
    </div>
  ),
}));

jest.mock('../components/QuizMode', () => ({
  QuizMode: ({ onExit }: { onExit: () => void }) => (
    <div data-testid="quiz-mode">
      <span>Quiz Mode</span>
      <button onClick={onExit}>Exit Quiz</button>
    </div>
  ),
}));

describe('Home Page', () => {
  it('renders home screen with title', () => {
    render(<Home />);
    expect(screen.getByText('业余无线电学习考试平台')).toBeInTheDocument();
  });

  it('shows license selector', () => {
    render(<Home />);
    expect(screen.getByTestId('license-selector')).toBeInTheDocument();
  });

  it('shows study and quiz mode buttons', () => {
    render(<Home />);
    expect(screen.getByText('学习模式')).toBeInTheDocument();
    expect(screen.getByText('模拟考试')).toBeInTheDocument();
  });

  it('shows tips section', () => {
    render(<Home />);
    expect(screen.getByText(/使用提示/)).toBeInTheDocument();
  });

  it('enters study mode when study button clicked', () => {
    render(<Home />);

    // First select a license class
    fireEvent.click(screen.getByText('Select A'));

    // Then click study mode
    fireEvent.click(screen.getByText('学习模式'));

    expect(screen.getByTestId('study-mode')).toBeInTheDocument();
  });

  it('enters quiz mode when quiz button clicked', () => {
    render(<Home />);

    // First select a license class
    fireEvent.click(screen.getByText('Select B'));

    // Then click quiz mode
    fireEvent.click(screen.getByText('模拟考试'));

    expect(screen.getByTestId('quiz-mode')).toBeInTheDocument();
  });

  it('returns to home from study mode', () => {
    render(<Home />);

    fireEvent.click(screen.getByText('Select A'));
    fireEvent.click(screen.getByText('学习模式'));

    expect(screen.getByTestId('study-mode')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Exit Study'));

    expect(screen.getByText('业余无线电学习考试平台')).toBeInTheDocument();
  });

  it('returns to home from quiz mode', () => {
    render(<Home />);

    fireEvent.click(screen.getByText('Select C'));
    fireEvent.click(screen.getByText('模拟考试'));

    expect(screen.getByTestId('quiz-mode')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Exit Quiz'));

    expect(screen.getByText('业余无线电学习考试平台')).toBeInTheDocument();
  });
});
