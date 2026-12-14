import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { TIME_SLOTS, todayStr } from '../utils/timeSlots.js';
import { validateReading } from '../utils/validation.js';
import { readingsApi, apiErrorMessage } from '../services/api.js';

export default function ReadingFormModal({ open, reading, initialSlot, onClose, onSaved }) {
  const isEdit = Boolean(reading);
  const [form, setForm] = useState({ readingDate: todayStr(), timeSlot: TIME_SLOTS[0], glucoseValue: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(reading ? {
        readingDate: reading.readingDate,
        timeSlot: reading.timeSlot,
        glucoseValue: String(reading.glucoseValue),
      } : { readingDate: todayStr(), timeSlot: TIME_SLOTS.includes(initialSlot) ? initialSlot : TIME_SLOTS[0], glucoseValue: '' });
      setErrors({}); setServerError('');
    }
  }, [open, reading, initialSlot]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const clientErrors = validateReading(form);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;
    setSaving(true); setServerError('');
    try {
      const payload = { readingDate: form.readingDate, timeSlot: form.timeSlot, glucoseValue: Number(form.glucoseValue) };
      if (isEdit) await readingsApi.update(reading.id, payload);
      else await readingsApi.create(payload);
      onSaved(isEdit ? 'Reading updated successfully.' : 'Reading added successfully.');
      onClose();
    } catch (err) {
      setErrors(err.response?.data?.errors || {});
      setServerError(apiErrorMessage(err));
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit reading' : 'Add reading'}>
      <form onSubmit={handleSubmit} noValidate className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0f2a3d]">{isEdit ? 'Edit Reading' : 'Add Reading'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-slate-100"><X size={18} /></button>
        </div>
        {serverError && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{serverError}</p>}
        <label className="mb-1 block text-sm font-medium" htmlFor="reading-date">Date</label>
        <input id="reading-date" type="date" max={todayStr()} className="input mb-1" value={form.readingDate}
          onChange={(e) => setForm({ ...form, readingDate: e.target.value })} />
        {errors.readingDate && <p className="error-text">{errors.readingDate}</p>}
        <label className="mb-1 mt-4 block text-sm font-medium" htmlFor="time-slot">Time slot</label>
        <select id="time-slot" className="input mb-1" value={form.timeSlot} onChange={(e) => setForm({ ...form, timeSlot: e.target.value })}>
          {TIME_SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {errors.timeSlot && <p className="error-text">{errors.timeSlot}</p>}
        <label className="mb-1 mt-4 block text-sm font-medium" htmlFor="glucose-value">Glucose value (mg/dL)</label>
        <input id="glucose-value" type="number" min="40" max="600" step="1" inputMode="numeric" placeholder="e.g. 95" className="input mb-1"
          value={form.glucoseValue} onChange={(e) => setForm({ ...form, glucoseValue: e.target.value })} />
        {errors.glucoseValue && <p className="error-text">{errors.glucoseValue}</p>}
        <div className="mt-6 flex gap-3">
          <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving…' : 'Save'}</button>
          <button type="button" onClick={onClose} disabled={saving} className="btn-secondary flex-1">Cancel</button>
        </div>
      </form>
    </div>
  );
}
