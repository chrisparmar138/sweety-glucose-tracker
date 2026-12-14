import { TIME_SLOTS, isValidDateString, todayStr } from '../utils/dateUtils.js';

export function validateReadingInput(body = {}) {
  const errors = {};
  const { readingDate, date, timeSlot, glucoseValue } = body;
  const dateValue = readingDate ?? date;
  const glucose = glucoseValue;

  if (!dateValue || !String(dateValue).trim()) {
    errors.readingDate = 'Please select a date.';
  } else if (!isValidDateString(String(dateValue))) {
    errors.readingDate = 'Date must be a valid date (YYYY-MM-DD).';
  } else if (String(dateValue) > todayStr()) {
    errors.readingDate = 'Date cannot be in the future.';
  }

  if (!timeSlot || !TIME_SLOTS.includes(timeSlot)) {
    errors.timeSlot = 'Please select a valid time slot.';
  }

  if (glucose === undefined || glucose === null || glucose === '') {
    errors.glucoseValue = 'Please enter a glucose value.';
  } else if (typeof glucose === 'number' && !Number.isInteger(glucose)) {
    errors.glucoseValue = 'Value must be between 40 and 600 mg/dL.';
  } else if (typeof glucose === 'string' && !/^-?\d+$/.test(glucose.trim())) {
    errors.glucoseValue = 'Value must be between 40 and 600 mg/dL.';
  } else {
    const n = Number(glucose);
    if (!Number.isInteger(n) || n < 40 || n > 600) {
      errors.glucoseValue = 'Value must be between 40 and 600 mg/dL.';
    }
  }

  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}
