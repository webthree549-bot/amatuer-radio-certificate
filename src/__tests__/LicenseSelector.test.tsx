import { render, screen, fireEvent } from '@testing-library/react';
import { LicenseSelector } from '../components/LicenseSelector';
import { LicenseClass } from '../data/types';

describe('LicenseSelector', () => {
  const mockOnSelect = jest.fn();

  beforeEach(() => {
    mockOnSelect.mockClear();
  });

  it('renders all three license class options', () => {
    render(<LicenseSelector selected={null} onSelect={mockOnSelect} />);

    expect(screen.getByText('A类')).toBeInTheDocument();
    expect(screen.getByText('B类')).toBeInTheDocument();
    expect(screen.getByText('C类')).toBeInTheDocument();
  });

  it('displays correct labels for each class', () => {
    render(<LicenseSelector selected={null} onSelect={mockOnSelect} />);

    expect(screen.getByText('A类 - 入门级')).toBeInTheDocument();
    expect(screen.getByText('B类 - 中级')).toBeInTheDocument();
    expect(screen.getByText('C类 - 高级')).toBeInTheDocument();
  });

  it('calls onSelect when a class is clicked', () => {
    render(<LicenseSelector selected={null} onSelect={mockOnSelect} />);

    fireEvent.click(screen.getByText('A类'));
    expect(mockOnSelect).toHaveBeenCalledWith('A');

    fireEvent.click(screen.getByText('B类'));
    expect(mockOnSelect).toHaveBeenCalledWith('B');

    fireEvent.click(screen.getByText('C类'));
    expect(mockOnSelect).toHaveBeenCalledWith('C');
  });

  it('shows selected state for selected class', () => {
    const { rerender } = render(
      <LicenseSelector selected={null} onSelect={mockOnSelect} />
    );

    // Select A class
    rerender(<LicenseSelector selected="A" onSelect={mockOnSelect} />);

    // Check that A class button has selected styling
    const aButton = screen.getByText('A类').closest('button');
    expect(aButton).toHaveClass('border-blue-500');
  });

  it('displays level descriptions', () => {
    render(<LicenseSelector selected={null} onSelect={mockOnSelect} />);

    expect(screen.getByText('入门级 - 适合初学者')).toBeInTheDocument();
    expect(screen.getByText('中级 - 需要A类基础')).toBeInTheDocument();
    expect(screen.getByText('高级 - 需要B类基础')).toBeInTheDocument();
  });
});
