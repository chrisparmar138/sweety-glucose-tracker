import { Pencil, Trash2 } from 'lucide-react';
import { formatDate } from '../utils/timeSlots.js';

export default function ReadingsTable({ readings, onEdit, onDelete, showDate = true, showActions = true }) {
  if (!readings.length) return <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">No readings available.</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead><tr className="border-b bg-slate-50 text-slate-600">
          {showDate && <th className="px-4 py-3 font-semibold">Date</th>}
          <th className="px-4 py-3 font-semibold">Time slot</th>
          <th className="px-4 py-3 font-semibold">Glucose value</th>
          {showActions && <th className="px-4 py-3 font-semibold">Actions</th>}
        </tr></thead>
        <tbody>{readings.map((r) => (
          <tr key={r.id} className="border-b last:border-0 hover:bg-slate-50">
            {showDate && <td className="px-4 py-3">{formatDate(r.readingDate)}</td>}
            <td className="px-4 py-3">{r.timeSlot}</td>
            <td className="px-4 py-3 font-semibold">{r.glucoseValue} mg/dL</td>
            {showActions && <td className="px-4 py-3">
              <span className="flex gap-1">
                <button onClick={() => onEdit(r)} aria-label="Edit reading" className="rounded-lg p-2 text-teal-700 hover:bg-teal-50"><Pencil size={16} /></button>
                <button onClick={() => onDelete(r)} aria-label="Delete reading" className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
              </span>
            </td>}
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
