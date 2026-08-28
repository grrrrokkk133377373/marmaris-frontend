import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiDownload } from 'react-icons/fi';
import { format, startOfMonth } from 'date-fns';
import { BarChart } from '@mui/x-charts/BarChart';
import { api, API_URL } from '../api';
import { useAuth } from '../auth';

const fmt = (n: string | number) => Number(n).toLocaleString('uz-UZ');

const PERIOD_UZ: Record<string, string> = {
  day: 'kunlik', week: 'haftalik', month: 'oylik', year: 'yillik',
};
const ROW_UZ: Record<string, string> = {
  day: 'kun', week: 'hafta', month: 'oy', year: 'yil',
};

/** Davr qatorini aniq yozish: kun "28.08.2026", hafta "25.08 haftasi", oy "08.2026", yil "2026" */
function bucketLabel(iso: string, period: string) {
  const d = new Date(iso);
  if (period === 'year') return String(d.getFullYear());
  if (period === 'month') return format(d, 'MM.yyyy');
  if (period === 'week') return format(d, 'dd.MM') + ' haftasi';
  return format(d, 'dd.MM.yyyy');
}

const METHOD_UZ: Record<string, string> = {
  CASH: 'Naqd', CARD: 'Karta', CLICK: 'Click', PAYME: 'Payme',
};
const CHANNEL_UZ2: Record<string, string> = {
  WALK_IN: "Ko'chadan", TELEGRAM: 'Telegram', INSTAGRAM: 'Instagram',
  WEBSITE: 'Sayt', YANDEX_MAP: 'Yandex', BOOKING_COM: 'Booking',
};

/** Karta bosilganda ochiladigan tafsilot oynasi */
function DetailModal({
  detail,
  onClose,
}: {
  detail: { kind: 'payments' | 'clients'; title: string; from: string; to: string };
  onClose: () => void;
}) {
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const path = detail.kind === 'payments' ? '/reports/payments-detail' : '/reports/clients-detail';
    api
      .get(path, { params: { from: detail.from, to: detail.to } })
      .then((r) => setRows(r.data))
      .finally(() => setLoading(false));
  }, [detail]);

  const totalUzs = detail.kind === 'payments'
    ? rows.reduce((s, p) => {
        const sign = p.type === 'REFUND' ? -1 : 1;
        const inUzs = p.currency === 'USD' ? Number(p.amount) * Number(p.exchangeRate ?? 0) : Number(p.amount);
        return s + sign * inUzs;
      }, 0)
    : 0;

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" style={{ width: 'min(720px, 95vw)' }} onClick={(e) => e.stopPropagation()}>
        <h2>{detail.title}</h2>
        {loading ? (
          <div className="empty">Yuklanmoqda...</div>
        ) : detail.kind === 'payments' ? (
          <>
            <p style={{ margin: '6px 0 12px', color: 'var(--ink-soft)' }}>
              {rows.length} ta to'lov · jami <b>{totalUzs.toLocaleString('uz-UZ')} so'm</b>
            </p>
            <table className="tbl" style={{ fontSize: 13 }}>
              <thead>
                <tr><th>Vaqt</th><th>Kimdan</th><th>Xona</th><th>Usul</th><th>Kim oldi</th><th>Summa</th></tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {new Date(p.at).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td style={{ fontWeight: 600 }}>{p.guest ?? 'Bronsiz to\'lov'}</td>
                    <td>{p.room ?? '—'}</td>
                    <td><span className="badge brass">{METHOD_UZ[p.method] ?? p.method}</span></td>
                    <td style={{ color: 'var(--muted)' }}>{p.receivedBy}</td>
                    <td style={{ fontWeight: 700, whiteSpace: 'nowrap', color: p.type === 'REFUND' ? 'var(--danger)' : undefined }}>
                      {p.type === 'REFUND' ? '−' : ''}
                      {Number(p.amount).toLocaleString('uz-UZ')}{' '}
                      {p.currency === 'USD' ? `$ (kurs ${Number(p.exchangeRate).toLocaleString('uz-UZ')})` : "so'm"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <div className="empty">Bu davrda to'lovlar yo'q</div>}
          </>
        ) : (
          <>
            <p style={{ margin: '6px 0 12px', color: 'var(--ink-soft)' }}>{rows.length} ta bron</p>
            <table className="tbl" style={{ fontSize: 13 }}>
              <thead>
                <tr><th>Mijoz</th><th>Telefon</th><th>Xona</th><th>Qayerdan</th><th>Kelish</th><th>Summa</th></tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.guest}</td>
                    <td>{c.phone}</td>
                    <td>{c.room}</td>
                    <td><span className="badge brass">{CHANNEL_UZ2[c.channel] ?? c.channel}</span></td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {new Date(c.checkIn).toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit' })}
                    </td>
                    <td style={{ fontWeight: 700 }}>{Number(c.totalPrice).toLocaleString('uz-UZ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <div className="empty">Bu davrda mijozlar yo'q</div>}
          </>
        )}
        <div className="foot">
          <button className="btn ghost" onClick={onClose}>Yopish</button>
        </div>
      </div>
    </div>
  );
}

export default function Reports() {
  const { t } = useTranslation();
  useAuth(); // sessiya konteksti
  const [period, setPeriod] = useState('day');
  const [from, setFrom] = useState(format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [to, setTo] = useState(format(new Date(Date.now() + 86400000), 'yyyy-MM-dd'));
  const [rev, setRev] = useState<any | null>(null);
  const [channels, setChannels] = useState<any | null>(null);
  const [occ, setOcc] = useState<any | null>(null);
  // Owner uchun aniq ko'rsatkichlar: bugungi va shu oylik (tanlangan davrdan mustaqil)
  const [todaySum, setTodaySum] = useState(0);
  const [monthSum, setMonthSum] = useState({ income: 0, expense: 0 });
  // Karta bosilganda tafsilot oynasi
  const [detail, setDetail] = useState<{ kind: 'payments' | 'clients'; title: string; from: string; to: string } | null>(null);

  useEffect(() => {
    const p = { period, from, to };
    api.get('/reports/revenue', { params: p }).then((r) => setRev(r.data));
    api.get('/reports/channels', { params: { from, to } }).then((r) => setChannels(r.data));
    api.get('/reports/occupancy', { params: { from, to } }).then((r) => setOcc(r.data));
  }, [period, from, to]);

  useEffect(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const tomorrow = format(new Date(Date.now() + 86400000), 'yyyy-MM-dd');
    const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd');
    const sumUzs = (rows: any[]) =>
      rows.filter((i: any) => i.currency === 'UZS').reduce((s: number, i: any) => s + Number(i.total), 0);
    api.get('/reports/revenue', { params: { period: 'day', from: today, to: tomorrow } })
      .then((r) => setTodaySum(sumUzs(r.data.income)));
    api.get('/reports/revenue', { params: { period: 'day', from: monthStart, to: tomorrow } })
      .then((r) => setMonthSum({ income: sumUzs(r.data.income), expense: sumUzs(r.data.expenses) }));
  }, []);

  function download(path: string) {
    const token = localStorage.getItem('token');
    fetch(`${API_URL}/api/reports/export/${path}?period=${period}&from=${from}&to=${to}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.blob())
      .then((blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${path}-${from}-${to}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
      });
  }

  const totalIncomeUzs = rev?.income
    ?.filter((i: any) => i.currency === 'UZS')
    .reduce((s: number, i: any) => s + Number(i.total), 0) ?? 0;
  const totalExpenseUzs = rev?.expenses
    ?.filter((i: any) => i.currency === 'UZS')
    .reduce((s: number, i: any) => s + Number(i.total), 0) ?? 0;

  // Chart uchun: bucket bo'yicha kirim/chiqim/foyda (UZS)
  const chartData = (() => {
    if (!rev) return [] as any[];
    const map = new Map<string, any>();
    for (const i of rev.income ?? []) {
      if (i.currency !== 'UZS') continue;
      const k = String(i.bucket);
      map.set(k, { ...(map.get(k) ?? { bucket: k }), income: Number(i.total) });
    }
    for (const e of rev.expenses ?? []) {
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
  })();

  return (
    <>
      <div className="topbar">
        <h1>{t('reports')}</h1>
        <div className="actions">
          <select className="input" value={period} onChange={(e) => setPeriod(e.target.value)} style={{ width: 110 }}>
            <option value="day">{t('period_day')}</option>
            <option value="week">{t('period_week')}</option>
            <option value="month">{t('period_month')}</option>
            <option value="year">{t('period_year')}</option>
          </select>
          <input className="input" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input className="input" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          <button className="btn ghost" onClick={() => download('emehmon')} title="Chet ellik mehmonlar ro'yxati (E-mehmon uchun)">
            <FiDownload /> E-mehmon
          </button>
        </div>
      </div>

      <div className="grid cols-4">
        <div
          className="card stat clickable"
          onClick={() =>
            setDetail({
              kind: 'payments',
              title: `Bugungi tushum — ${format(new Date(), 'dd.MM.yyyy')}`,
              from: format(new Date(), 'yyyy-MM-dd'),
              to: format(new Date(Date.now() + 86400000), 'yyyy-MM-dd'),
            })
          }
        >
          <span className="label">Bugungi tushum ⌵</span>
          <span className="value" style={{ color: 'var(--ok)' }}>{fmt(todaySum)}</span>
          <span className="sub">so'm · bosing — qayerdan kelgani chiqadi</span>
        </div>
        <div
          className="card stat clickable"
          onClick={() =>
            setDetail({
              kind: 'payments',
              title: `Shu oy tushumi — ${format(new Date(), 'MM.yyyy')}`,
              from: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
              to: format(new Date(Date.now() + 86400000), 'yyyy-MM-dd'),
            })
          }
        >
          <span className="label">Shu oy tushumi ⌵</span>
          <span className="value" style={{ color: 'var(--ok)' }}>{fmt(monthSum.income)}</span>
          <span className="sub">chiqim: {fmt(monthSum.expense)} · foyda: {fmt(monthSum.income - monthSum.expense)}</span>
        </div>
        <div className="card stat">
          <span className="label">Tanlangan davr ({from} — {to})</span>
          <span className="value">{fmt(totalIncomeUzs - totalExpenseUzs)}</span>
          <span className="sub">foyda · kirim {fmt(totalIncomeUzs)} − chiqim {fmt(totalExpenseUzs)}</span>
        </div>
        <div
          className="card stat clickable"
          onClick={() =>
            setDetail({ kind: 'clients', title: `Mijozlar — ${from} dan ${to} gacha`, from, to })
          }
        >
          <span className="label">Mijozlar (davrda) ⌵</span>
          <span className="value" style={{ color: 'var(--info)' }}>
            {channels?.channels?.reduce((s: number, c: any) => s + c.bookings, 0) ?? 0}
          </span>
          <span className="sub">bron · bandlik {occ?.occupancyPercent ?? 0}%</span>
        </div>
      </div>

      {detail && <DetailModal detail={detail} onClose={() => setDetail(null)} />}

      <div className="grid cols-2" style={{ marginTop: 14 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <h2>Kirim-chiqim — {PERIOD_UZ[period]} kesimda</h2>
            <button className="btn ghost sm" onClick={() => download('revenue')}>
              <FiDownload /> {t('excel')}
            </button>
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 10 }}>
            Har bir qator — bitta {ROW_UZ[period]}. Davr: {from} — {to}
          </div>
          <table className="tbl">
            <thead>
              <tr>
                <th>{ROW_UZ[period][0].toUpperCase() + ROW_UZ[period].slice(1)}</th>
                <th>Valyuta</th><th>Kirim</th><th>Chiqim</th>
              </tr>
            </thead>
            <tbody>
              {rev?.income?.map((i: any, idx: number) => {
                const exp = rev.expenses.find(
                  (e: any) => String(e.bucket) === String(i.bucket) && e.currency === i.currency,
                );
                return (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{bucketLabel(String(i.bucket), period)}</td>
                    <td>{i.currency}</td>
                    <td style={{ fontWeight: 700, color: 'var(--ok)' }}>{fmt(i.total)}</td>
                    <td style={{ color: 'var(--danger)' }}>{exp ? fmt(exp.total) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rev?.income?.length && <div className="empty">Bu davrda ma'lumot yo'q</div>}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <h2>Mijozlar qayerdan kelgan</h2>
            <button className="btn ghost sm" onClick={() => download('channels')}>
              <FiDownload /> {t('excel')}
            </button>
          </div>
          <div style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 10 }}>
            Davr: {from} — {to}
          </div>
          <table className="tbl">
            <thead>
              <tr><th>Kanal</th><th>Bronlar</th><th>Daromad</th></tr>
            </thead>
            <tbody>
              {channels?.channels?.map((c: any) => (
                <tr key={c.channel}>
                  <td><span className="badge brass">{c.channel}</span></td>
                  <td>{c.bookings}</td>
                  <td style={{ fontWeight: 700 }}>{fmt(c.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!channels?.channels?.length && <div className="empty">Ma'lumot yo'q</div>}
        </div>
      </div>

      {/* Kirim-chiqim grafigi — jadvaldagi raqamlarning ko'rgazmali ko'rinishi */}
      <div className="card" style={{ marginTop: 14 }}>
        <h2 style={{ marginBottom: 2 }}>Kirim-chiqim grafigi</h2>
        <div style={{ color: 'var(--muted)', fontSize: 12.5, marginBottom: 14 }}>
          UZS · {PERIOD_UZ[period]} kesim · {from} — {to}
        </div>
        {chartData.length > 0 ? (
          <BarChart
            height={280}
            sx={{
              '& .MuiChartsAxis-tickLabel': { fill: '#8494a7 !important', fontSize: 12 },
              '& .MuiChartsAxis-line, & .MuiChartsAxis-tick': { stroke: '#e3ddd2 !important' },
              '& .MuiChartsGrid-line': { stroke: '#ece7dc !important', strokeDasharray: '4 6' },
              '& .MuiChartsLegend-label': { fontFamily: 'Manrope, sans-serif', fontSize: 13 },
            }}
            xAxis={[{ scaleType: 'band', data: chartData.map((r) => r.name), categoryGapRatio: 0.35, barGapRatio: 0.15 }]}
            yAxis={[{
              min: 0,
              valueFormatter: (v: number) =>
                v >= 1e6 ? v / 1e6 + ' mln' : v >= 1e3 ? v / 1e3 + ' ming' : String(v),
            }]}
            series={[
              {
                data: chartData.map((r) => r.Kirim), label: 'Kirim', color: '#2f8f5b',
                valueFormatter: (v: number | null) => (v == null ? '' : fmt(v) + " so'm"),
              },
              {
                data: chartData.map((r) => r.Chiqim), label: 'Chiqim', color: '#b3403d',
                valueFormatter: (v: number | null) => (v == null ? '' : fmt(v) + " so'm"),
              },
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
