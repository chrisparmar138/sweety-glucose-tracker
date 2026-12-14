import { useCallback, useEffect, useState } from 'react';
import { Plus, TrendingUp, TrendingDown, Activity, Gauge, CalendarDays } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '../context/AuthContext.jsx';
import { readingsApi, reportsApi, apiErrorMessage } from '../services/api.js';
import { TIME_SLOTS, todayStr, formatDate } from '../utils/timeSlots.js';
import ReadingFormModal from '../components/ReadingFormModal.jsx';
import ConfirmModal from '../components/ConfirmModal.jsx';
import ReadingsTable from '../components/ReadingsTable.jsx';
import Toast from '../components/Toast.jsx';

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500"><Icon size={16} className="text-teal-700" /> {label}</div>
      <p className="mt-2 text-2xl font-bold text-[#0f2a3d]">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const today = todayStr();
  const [readings, setReadings] = useState([]);
  const [monthStats, setMonthStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [initialSlot, setInitialSlot] = useState(TIME_SLOTS[0]);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [listRes, reportRes] = await Promise.all([
        readingsApi.list({ limit: 100 }),
        reportsApi.monthToDate(today),
      ]);
      setReadings(listRes.data.readings);
      setMonthStats(reportRes.data);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load your readings.'));
    } finally { setLoading(false); }
  }, [today]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 3500); return () => clearTimeout(t); }, [toast]);

  const todayReadings = readings.filter((r) => r.readingDate.slice(0, 10) === today);
  const latest = readings[0];
  const chartData = [...readings].reverse().slice(-20).map((r) => ({
    date: r.readingDate.slice(5, 10), value: r.glucoseValue, slot: r.timeSlot,
  }));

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
        <div>
          <h1 className="text-2xl font-bold text-[#0f2a3d]">Welcome, {user?.name?.split(' ')[0]}</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500"><CalendarDays size={15} /> {formatDate(today)}</p>
        </div>
        <button className="btn-primary" onClick={() => { setEditing(null); setInitialSlot(TIME_SLOTS[0]); setFormOpen(true); }}><Plus size={17} /> Add Reading</button>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      {loading ? <p className="mt-8 text-slate-600">Loading your dashboard…</p> : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard icon={Activity} label="Latest reading" value={latest ? `${latest.glucoseValue} mg/dL` : '—'} hint={latest ? `${latest.timeSlot} · ${formatDate(latest.readingDate)}` : 'No readings yet'} />
            <StatCard icon={Gauge} label="Average glucose" value={monthStats?.average != null ? `${monthStats.average} mg/dL` : '—'} hint="This month to date" />
            <StatCard icon={TrendingUp} label="Highest reading" value={monthStats?.highest != null ? `${monthStats.highest} mg/dL` : '—'} hint="This month to date" />
            <StatCard icon={TrendingDown} label="Lowest reading" value={monthStats?.lowest != null ? `${monthStats.lowest} mg/dL` : '—'} hint="This month to date" />
          </div>

          <section className="card mt-6 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-[#0f2a3d]">Today&apos;s readings</h2>
              <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-semibold text-teal-800">{todayReadings.length}/4</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {TIME_SLOTS.map((slot) => {
                const found = todayReadings.find((r) => r.timeSlot === slot);
                return (
                  <div key={slot} className={`rounded-xl border p-4 ${found ? 'border-teal-200 bg-teal-50/50' : 'border-dashed border-slate-300 bg-slate-50'}`}>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{slot}</p>
                    {found ? <p className="mt-2 text-xl font-bold text-[#0f2a3d]">{found.glucoseValue} <span className="text-sm font-medium text-slate-500">mg/dL</span></p>
                      : <><p className="mt-2 text-slate-400">Not recorded</p><button className="mt-2 text-sm font-semibold text-teal-700 hover:underline" onClick={() => { setEditing(null); setInitialSlot(slot); setFormOpen(true); }}>Add now</button></>}
                  </div>
                );
              })}
            </div>
          </section>

          {chartData.length > 1 && (
            <section className="card mt-6 p-5">
              <h2 className="font-bold text-[#0f2a3d]">Glucose trend</h2>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis domain={['dataMin - 20', 'dataMax + 20']} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#0f766e" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          <section className="mt-6">
            <h2 className="mb-3 font-bold text-[#0f2a3d]">Recent readings</h2>
            <ReadingsTable readings={readings.slice(0, 8)} onEdit={(r) => { setEditing(r); setFormOpen(true); }} onDelete={setDeleting} />
          </section>
        </>
      )}

      <ReadingFormModal open={formOpen} reading={editing} initialSlot={initialSlot} onClose={() => setFormOpen(false)}
        onSaved={async (msg) => { setToast(msg); await load(); }} />
      <ConfirmModal open={Boolean(deleting)} message={deleting ? `Delete ${deleting.glucoseValue} mg/dL (${deleting.timeSlot}) on ${formatDate(deleting.readingDate)}?` : ''} onConfirm={confirmDelete} onCancel={() => setDeleting(null)} busy={busy} />
      <Toast message={toast} />
    </div>
  );
}
