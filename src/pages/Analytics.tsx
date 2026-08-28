import { useEffect, useMemo, useState } from 'react';
import { format, startOfMonth, subDays, subMonths, subYears } from 'date-fns';
import { BarChart } from '@mui/x-charts/BarChart';
import { api } from '../api';
import { useAuth } from '../auth';

// Validator'dan o'tgan palitra (chroma/CVD/kontrast tekshirilgan)
const C = {
  income: '#2f8f5b',
  expense: '#b3403d',
  bookings: '#3f6ea6',
  checkins: '#b07d2b',
};

const fmt = (n: number) => n.toLocaleString('uz-UZ');

const PERIODS = [
  { key: 'day', label: 'Kunlik', from: () => subDays(new Date(), 30) },
  { key: 'week', label: 'Haftalik', from: () => subMonths(new Date(), 3) },
  { key: 'month', label: 'Oylik', from: () => subYears(new Date(), 1) },
  { key: 'year', label: 'Yillik', from: () => subYears(new Date(), 5) },
] as const;

function bucketLabel(iso: string, period: string) {
  const d = new Date(iso);
  if (period === 'year') return String(d.getFullYear());
  if (period === 'month') return format(d, 'MM.yyyy');
  if (period === 'week') return format(d, 'dd.MM');
  return format(d, 'dd.MM');
}

const sum = (v: number | null) => (v == null ? '' : v.toLocaleString('uz-UZ') + " so'm");

// MUI chart o'qlari/yozuvlari uchun umumiy uslub
const chartSx = {
  '& .MuiChartsAxis-tickLabel': { fill: '#8494a7 !important', fontSize: 12 },
  '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': { stroke: '#e3ddd2 !important' },
  '& .MuiChartsGrid-line': { stroke: '#ece7dc !important', strokeDasharray: '4 6' },
  '& .MuiChartsLegend-label': { fontFamily: 'Manrope, sans-serif', fontSize: 13 },
} as const;

export default function Analytics() {
  const { me } = useAuth();
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('day');
  const [from, setFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(subDays(new Date(), -1), 'yyyy-MM-dd'));
  const [branchId, setBranchId] = useState('');
  const [branches, setBranches] = useState<any[]>([]);
  const [rev, setRev] = useState<any | null>(null);
  const [flow, setFlow] = useState<any | null>(null);

  const isOwner = me?.role === 'OWNER';

  useEffect(() => {
    if (isOwner) api.get('/branches').then((r) => setBranches(r.data));
  }, [isOwner]);

  useEffect(() => {
    const params = { period, from, to, ...(branchId ? { branchId } : {}) };
    api.get('/reports/revenue', { params }).then((r) => setRev(r.data));
    api.get('/reports/guest-flow', { params }).then((r) => setFlow(r.data));
  }, [period, from, to, branchId]);

  function pickPeriod(p: (typeof PERIODS)[number]) {
    setPeriod(p.key);
    setFrom(format(p.from(), 'yyyy-MM-dd'));
    setTo(format(subDays(new Date(), -1), 'yyyy-MM-dd'));
  }

  // Tushum: bucket bo'yicha kirim (UZS) va chiqim birlashtirilgan
  const revData = useMemo(() => {
    if (!rev) return [];
    const map = new Map<string, any>();
    for (const i of rev.income) {
      if (i.currency !== 'UZS') continue;
      const k = String(i.bucket);
      map.set(k, { ...(map.get(k) ?? { bucket: k }), income: Number(i.total) });
    }
    for (const e of rev.expenses) {
      if (e.currency !== 'UZS') continue;
      const k = String(e.bucket);
      map.set(k, { ...(map.get(k) ?? { bucket: k }), expense: Number(e.total) });
    }
    return [...map.values()]
      .sort((a, b) => a.bucket.localeCompare(b.bucket))
      .map((r) => ({
        name: bucketLabel(r.bucket, period),
        Kirim: r.income ?? 0,
        Chiqim: r.expense ?? 0,
        Foyda: (r.income ?? 0) - (r.expense ?? 0),
      }));
  }, [rev, period]);

  // Mijoz oqimi: bronlar va check-inlar
  const flowData = useMemo(() => {
    if (!flow) return [];
    const map = new Map<string, any>();
    for (const b of flow.bookings) {
      const k = String(b.bucket);
      map.set(k, { ...(map.get(k) ?? { bucket: k }), Bronlar: b.count });
    }
    for (const c of flow.checkIns) {
      const k = String(c.bucket);
      map.set(k, { ...(map.get(k) ?? { bucket: k }), 'Check-inlar': c.count });
    }
    return [...map.values()]
      .sort((a, b) => a.bucket.localeCompare(b.bucket))
      .map((r) => ({
        name: bucketLabel(r.bucket, period),
        Bronlar: r.Bronlar ?? 0,
        'Check-inlar': r['Check-inlar'] ?? 0,
      }));
  }, [flow, period]);

  const totalIncome = revData.reduce((s, r) => s + r.Kirim, 0);
  const totalExpense = revData.reduce((s, r) => s + r.Chiqim, 0);
  const totalBookings = flowData.reduce((s, r) => s + r.Bronlar, 0);

  return (
    <>
      <div className="topbar">
        <h1>
          Analitika
          <span
            className="badge brass"
            style={{ marginLeft: 12, verticalAlign: 4, fontSize: 12 }}
          >
            {isOwner
              ? branchId
                ? branches.find((b) => b.id === branchId)?.name
                : 'Barcha filiallar'
              : me?.branch?.name}
          </span>
        </h1>
        <div className="actions">
          <div className="seg">
            {PERIODS.map((p) => (
              <button
                key={p.key}
                className={period === p.key ? 'on' : ''}
                onClick={() => pickPeriod(p)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          {isOwner && (
            <select className="input" value={branchId} onChange={(e) => setBranchId(e.target.value)} style={{ width: 170 }}>
              <option value="">Barcha filiallar</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="grid cols-3">
        <div className="card stat">
          <span className="label">Kirim (davr)</span>
          <span className="value" style={{ color: C.income }}>{fmt(totalIncome)}</span>
          <span className="sub">so'm</span>
        </div>
        <div className="card stat">
          <span className="label">Chiqim (davr)</span>
          <span className="value" style={{ color: C.expense }}>{fmt(totalExpense)}</span>
          <span className="sub">so'm</span>
        </div>
        <div className="card stat">
          <span className="label">Bronlar (davr)</span>
          <span className="value" style={{ color: C.bookings }}>{fmt(totalBookings)}</span>
        </div>
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2 style={{ marginBottom: 2 }}>To'lovlar dinamikasi</h2>
        <div style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 14 }}>
          UZS · {PERIODS.find((p) => p.key === period)?.label.toLowerCase()} kesim · {from} — {to}
        </div>
        {revData.length > 0 ? (
          <BarChart
            height={320}
            sx={chartSx}
            xAxis={[{ scaleType: 'band', data: revData.map((r) => r.name), categoryGapRatio: 0.35, barGapRatio: 0.15 }]}
            yAxis={[{
              min: 0,
              valueFormatter: (v: number) =>
                v >= 1e6 ? v / 1e6 + ' mln' : v >= 1e3 ? v / 1e3 + ' ming' : String(v),
            }]}
            series={[
              { data: revData.map((r) => r.Kirim), label: 'Kirim', color: C.income, valueFormatter: sum },
              { data: revData.map((r) => r.Chiqim), label: 'Chiqim', color: C.expense, valueFormatter: sum },
            ]}
            borderRadius={6}
            grid={{ horizontal: true }}
            margin={{ left: 10, right: 10 }}
          />
        ) : (
          <div className="empty">Bu davrda ma'lumot yo'q</div>
        )}
      </div>

      <div className="card" style={{ marginTop: 14 }}>
        <h2 style={{ marginBottom: 2 }}>Mijoz oqimi</h2>
        <div style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 14 }}>
          Yangi bronlar va kelgan mehmonlar · {from} — {to}
        </div>
        {flowData.length > 0 ? (
          <BarChart
            height={280}
            sx={chartSx}
            yAxis={[{ min: 0 }]}
            xAxis={[{ scaleType: 'band', data: flowData.map((r) => r.name), categoryGapRatio: 0.4, barGapRatio: 0.2 }]}
            series={[
              { data: flowData.map((r) => r.Bronlar), label: 'Bronlar', color: C.bookings },
              { data: flowData.map((r) => r['Check-inlar']), label: 'Check-inlar', color: C.checkins },
            ]}
            borderRadius={6}
            grid={{ horizontal: true }}
            margin={{ left: 10, right: 10 }}
          />
        ) : (
          <div className="empty">Bu davrda ma'lumot yo'q</div>
        )}
      </div>
    </>
  );
}
