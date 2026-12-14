import { useCallback, useEffect, useState } from 'react';
import { reportsApi, apiErrorMessage } from '../services/api.js';
import { todayStr, formatDate } from '../utils/timeSlots.js';
import ReadingsTable from '../components/ReadingsTable.jsx';

const TABS = [
  { id: 'daily', label: 'Daily Report' },
  { id: 'monthToDate', label: 'Month-to-Date' },
  { id: 'monthly', label: 'Previous Monthly' },
];

function Summary({ data }) {
  if (!data || data.totalReadings === 0) return <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center text-sm text-slate-500">No readings available for the selected period.</p>;
  const items = [
    ['Highest glucose', `${data.highest} mg/dL`],
    ['Lowest glucose', `${data.lowest} mg/dL`],
    ['Average glucose', `${Number(data.average).toFixed(1)} mg/dL`],
    ['Total readings', data.totalReadings],
  ];
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map(([label, value]) => (
          <div key={label} className="card p-4"><p className="text-sm font-medium text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-[#0f2a3d]">{value}</p></div>
        ))}
      </div>
      <p className="mt-3 text-sm text-slate-500">Period: {formatDate(data.startDate)} to {formatDate(data.endDate)}</p>
    </>
  );
}

export default function Reports() {
  const [date, setDate] = useState(todayStr());
  const [tab, setTab] = useState('daily');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const fetcher = tab === 'daily' ? reportsApi.daily : tab === 'monthToDate' ? reportsApi.monthToDate : reportsApi.monthly;
      const res = await fetcher(date);
      setData(res.data);
    } catch (err) { setError(apiErrorMessage(err, 'Could not load the report.')); setData(null); }
    finally { setLoading(false); }
  }, [date, tab]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-[#0f2a3d]">Reports</h1>
      <p className="mt-1 text-sm text-slate-500">Review summaries computed from your readings with PostgreSQL aggregates.</p>

      <div className="card mt-5 p-4">
        <label className="mb-1 block text-sm font-medium" htmlFor="report-date">Select date</label>
        <input id="report-date" type="date" className="input w-52" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Report type">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === t.id ? 'bg-teal-700 text-white' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
      <div className="mt-5">
        {loading ? <p className="rounded-xl border bg-white px-4 py-10 text-center text-sm text-slate-500">Loading report…</p> : (
          <>
            <Summary data={data} />
            {tab === 'daily' && data?.readings?.length > 0 && (
              <div className="mt-5"><h2 className="mb-3 font-bold text-[#0f2a3d]">Readings on {formatDate(data.date)}</h2>
                <ReadingsTable readings={data.readings} showDate={false} showActions={false} /></div>
            )}
          </>
        )}
      </div>
      <p className="mt-4 text-xs text-slate-400">Tip: edit or delete readings from Dashboard or My Readings, then return here — reports refresh automatically.</p>
    </div>
  );
}
