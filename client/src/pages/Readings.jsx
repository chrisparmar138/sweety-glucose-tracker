import { useCallback, useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { readingsApi, apiErrorMessage } from '../services/api.js';
import ReadingFormModal from '../components/ReadingFormModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import ReadingsTable from '../components/ReadingsTable.jsx';
import Toast from '../components/Toast.jsx';
import { formatDate } from '../utils/timeSlots.js';

const LIMIT = 10;

export default function Readings() {
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [dateFilter, setDateFilter] = useState('');
  const [sort, setSort] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = { page, limit: LIMIT, sort };
      if (dateFilter) params.date = dateFilter;
      const res = await readingsApi.list(params);
      setReadings(res.data.readings);
      setPagination(res.data.pagination);
    } catch (err) { setError(apiErrorMessage(err, 'Could not load readings.')); }
    finally { setLoading(false); }
  }, [page, dateFilter, sort]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  async function confirmDelete() {
    setBusy(true);
    try {
      await readingsApi.remove(deleting.id);
      setToast('Reading deleted successfully.');
      setDeleting(null);
      await load();
    } catch (err) { setError(apiErrorMessage(err)); } finally { setBusy(false); }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="text-2xl font-bold text-[#0f2a3d]">My Readings</h1>
          <p className="mt-1 text-sm text-slate-500">{pagination.total} reading{pagination.total === 1 ? '' : 's'} recorded</p></div>
        <button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus size={17} /> Add Reading</button>
      </div>

      <div className="card mt-5 flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="filter-date">Filter by date</label>
          <input id="filter-date" type="date" className="input w-48" value={dateFilter} onChange={(e) => { setDateFilter(e.target.value); setPage(1); }} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="sort">Order</label>
          <select id="sort" className="input w-52" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
            <option value="desc">Newest first</option>
            <option value="asc">Oldest first</option>
          </select>
        </div>
        {dateFilter && <button className="btn-secondary" onClick={() => { setDateFilter(''); setPage(1); }}><Search size={15} /> Clear filter{dateFilter ? ` (${formatDate(dateFilter)})` : ''}</button>}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <div className="mt-5">
        {loading ? <p className="rounded-xl border bg-white px-4 py-10 text-center text-sm text-slate-500">Loading readings…</p>
          : readings.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">No readings available for the selected period.</p>
          : <ReadingsTable readings={readings} onEdit={(r) => { setEditing(r); setFormOpen(true); }} onDelete={setDeleting} />}
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <button className="btn-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="text-sm">Page {pagination.page} of {pagination.totalPages}</span>
          <button className="btn-secondary" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}

      <ReadingFormModal open={formOpen} reading={editing} onClose={() => setFormOpen(false)} onSaved={async (msg) => { setToast(msg); await load(); }} />
      <ConfirmModal open={Boolean(deleting)} message={deleting ? `Delete ${deleting.glucoseValue} mg/dL (${deleting.timeSlot}) on ${formatDate(deleting.readingDate)}?` : ''} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} busy={busy} />
      <Toast message={toast} />
    </div>
  );
}
