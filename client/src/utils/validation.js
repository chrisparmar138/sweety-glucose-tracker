import { TIME_SLOTS, todayStr } from './timeSlots.js';

export function validateReading({ readingDate, timeSlot, glucoseValue }) {
  const errors = {};
  if (!readingDate) errors.readingDate = 'Please select a date.';
  else if (readingDate > todayStr()) errors.readingDate = 'Date cannot be in the future.';
  if (!timeSlot || !TIME_SLOTS.includes(timeSlot)) errors.timeSlot = 'Please select a valid time slot.';
  if (glucoseValue === '' || glucoseValue === null || glucoseValue === undefined) {
    errors.glucoseValue = 'Please enter a glucose value.';
  } else if (!/^\d+$/.test(String(glucoseValue).trim()) || Number(glucoseValue) < 40 || Number(glucoseValue) > 600) {
    errors.glucoseValue = 'Value must be between 40 and 600 mg/dL.';
  }
  return errors;
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}
