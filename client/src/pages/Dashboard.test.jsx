import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AuthProvider } from '../context/AuthContext.jsx';
import Dashboard from './Dashboard.jsx';

vi.mock('../services/api.js', () => ({
  authApi: {
    me: async () => ({ data: { user: { id: 1, name: 'Demo User', email: 'demo@sweety.com' } } }),
    logout: async () => ({}),
  },
  readingsApi: { list: async () => ({ data: { readings: [], pagination: { total: 0 } } }) },
  reportsApi: {
    monthToDate: async () => ({ data: { totalReadings: 0, highest: null, lowest: null, average: null } }),
  },
  apiErrorMessage: (e, fallback) => fallback || e?.message || 'Error',
}));

describe('Dashboard "Add now" slot preselection (regression)', () => {
  it('opens the Add Reading modal with the clicked empty slot selected', async () => {
    render(
      <AuthProvider>
        <Dashboard />
      </AuthProvider>
    );

    // Wait for today's slots to render (data loaded via mocked APIs).
    const addNowButtons = await screen.findAllByRole('button', { name: 'Add now' });
    expect(addNowButtons).toHaveLength(4);

    // Slots render in order: Morning, After breakfast, After lunch, After dinner.
    // Regression: clicking "Add now" on "After dinner" must preselect that slot,
    // not default to "Morning (fasting)".
    fireEvent.click(addNowButtons[3]);

    const slotSelect = await screen.findByLabelText('Time slot');
    expect(slotSelect).toBeInTheDocument();
    expect(slotSelect.value).toBe('After dinner');

    // And the plain "Add Reading" header button defaults to Morning (fasting).
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(screen.getByRole('button', { name: /Add Reading/ }));
    expect((await screen.findByLabelText('Time slot')).value).toBe('Morning (fasting)');
  });
});
