import React, { useEffect, useState } from 'react';
import { authFetch } from '../utils/api';

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-white border border-slate-300 border-l-4 border-l-royal-600 p-5 shadow-industrial">
      <div className="stencil text-slate-600">{label}</div>
      <div className="font-display font-extrabold text-5xl leading-none text-navy-900 mt-2">{value}</div>
      <div className="text-sm text-slate-600 mt-2">{sub}</div>
    </div>
  );
}

function BarList({ title, items, empty }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="bg-white border border-slate-300 p-5 shadow-industrial">
      <h3 className="font-display font-bold uppercase tracking-wide text-lg text-navy-900 mb-4 pb-2 border-b-2 border-navy-900">{title}</h3>
      {items.length === 0 ? (
        <p className="text-sm text-slate-600">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.name} className="text-sm">
              <div className="flex justify-between mb-1 gap-3">
                <span className="font-semibold text-slate-800 truncate">{i.name}</span>
                <span className="font-mono text-slate-700 shrink-0">{i.count}</span>
              </div>
              <div className="h-2.5 bg-slate-200 overflow-hidden">
                <div className="h-full bg-royal-600" style={{ width: `${(i.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function VisitorsPanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    authFetch('/api/admin/visits')
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (d.error) setError(d.error);
        else setData(d);
      })
      .catch(() => alive && setError('Could not load visitor statistics.'));
    return () => {
      alive = false;
    };
  }, []);

  if (error) {
    return (
      <p role="alert" className="bg-red-50 border border-red-300 border-l-4 border-l-red-600 text-red-800 text-sm p-4">
        {error}
      </p>
    );
  }
  if (!data) return <p className="stencil text-slate-600 py-8">Loading visitor statistics...</p>;

  const maxVisitors = Math.max(1, ...data.daily.map((d) => d.visitors));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Visitors today" value={data.today.visitors} sub={`${data.today.views} visits`} />
        <StatCard label="Last 7 days" value={data.last7.visitors} sub={`${data.last7.views} visits`} />
        <StatCard label="Last 30 days" value={data.last30.visitors} sub={`${data.last30.views} visits`} />
      </div>

      <div className="bg-white border border-slate-300 p-5 shadow-industrial">
        <h3 className="font-display font-bold uppercase tracking-wide text-lg text-navy-900 mb-4 pb-2 border-b-2 border-navy-900">
          Visitors per day (last 30 days)
        </h3>
        <div className="flex items-end gap-[3px] h-40 border-b border-slate-400" role="img" aria-label="Bar chart of visitors per day">
          {data.daily.map((d) => (
            <div key={d.day} className="flex-1 flex flex-col justify-end h-full group relative">
              <div
                className="w-full bg-royal-600 group-hover:bg-navy-900 transition-colors"
                style={{ height: `${Math.max(d.visitors ? 4 : 1, (d.visitors / maxVisitors) * 100)}%` }}
              />
              <div className="hidden group-hover:block absolute -top-9 left-1/2 -translate-x-1/2 bg-navy-900 text-white font-mono text-[11px] px-2 py-1 whitespace-nowrap z-10">
                {d.day}: {d.visitors}
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between stencil text-slate-600 mt-2">
          <span>{data.daily[0].day}</span>
          <span>{data.daily[data.daily.length - 1].day}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <BarList title="Where visitors came from" items={data.referrers} empty="No visits recorded yet." />
        <BarList title="Phone or computer" items={data.devices} empty="No visits recorded yet." />
      </div>

      <p className="text-sm text-slate-600 leading-relaxed">
        Counted once per browser session. A returning visitor on a different day counts again. No cookies are used and
        no IP addresses are stored. Bots and your own admin visits are not counted.
      </p>
    </div>
  );
}
