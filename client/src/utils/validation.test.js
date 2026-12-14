import { describe, it, expect } from 'vitest';
import { validateReading } from './validation.js';

describe('validateReading (frontend)', () => {
  it('accepts a valid reading', () => {
    expect(validateReading({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: '140' })).toEqual({});
  });
  it('asks for a glucose value when empty', () => {
    const e = validateReading({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: '' });
    expect(e.glucoseValue).toBe('Please enter a glucose value.');
  });
  it('rejects out-of-range and decimal values', () => {
    expect(validateReading({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: '39' }).glucoseValue).toMatch(/40 and 600/);
    expect(validateReading({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: '601' }).glucoseValue).toMatch(/40 and 600/);
    expect(validateReading({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: '120.5' }).glucoseValue).toMatch(/40 and 600/);
  });
  it('accepts boundary values 40 and 600', () => {
    expect(validateReading({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: '40' })).toEqual({});
    expect(validateReading({ readingDate: '2026-10-15', timeSlot: 'After lunch', glucoseValue: '600' })).toEqual({});
  });
  it('rejects future dates and invalid slots', () => {
    expect(validateReading({ readingDate: '2999-01-01', timeSlot: 'After lunch', glucoseValue: '100' }).readingDate).toBe('Date cannot be in the future.');
    expect(validateReading({ readingDate: '2026-10-15', timeSlot: 'Snack', glucoseValue: '100' }).timeSlot).toBeTruthy();
  });
});
