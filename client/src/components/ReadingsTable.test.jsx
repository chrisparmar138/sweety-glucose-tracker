import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import ReadingsTable from './ReadingsTable.jsx';

const readings = [{ id: 1, readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: 140 }];

describe('ReadingsTable', () => {
  it('renders a reading with edit/delete actions', () => {
    render(<ReadingsTable readings={readings} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('After lunch')).toBeInTheDocument();
    expect(screen.getByText('140 mg/dL')).toBeInTheDocument();
    expect(screen.getByLabelText('Edit reading')).toBeInTheDocument();
    expect(screen.getByLabelText('Delete reading')).toBeInTheDocument();
  });
  it('shows an empty state when there are no readings', () => {
    render(<ReadingsTable readings={[]} onEdit={vi.fn()} onDelete={vi.fn()} />);
    expect(screen.getByText('No readings available.')).toBeInTheDocument();
  });
});
