import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiLogIn, FiLogOut, FiDroplet, FiDollarSign } from 'react-icons/fi';
import { api } from '../api';

interface Dash {
  role: string;
  arrivalsToday?: any[];
  departuresToday?: any[];
  rooms?: Record<string, number>;
  openShift?: { cashier: { fullName: string }; openedAt: string } | null;
  todayIncome?: { currency: string; total: string }[];
  pendingCleaning?: number;
  pendingCleaningTasks?: number;
}

const fmt = (n: string | number) => Number(n).toLocaleString('uz-UZ');

export default function Dashboard() {
  const { t } = useTranslation();
  const [d, setD] = useState<Dash | null>(null);

  useEffect(() => {
    api.get<Dash>('/dashboard').then((r) => setD(r.data));
  }, []);

  if (!d) return null;

  // Bosh direktor: filiallar sharhi — operatsion detallarsiz
  if (d.role === 'OWNER' && (d as any).overview) {
    const ov = (d as any).overview as any[];
    const totIncome = ov.reduce((s, b) => s + Number(b.todayIncomeUzs), 0);
    const totExpense = ov.reduce((s, b) => s + Number(b.todayExpenseUzs), 0);
    const totRooms = ov.reduce((s, b) => s + b.totalRooms, 0);
    const totLiving = ov.reduce((s, b) => s + b.living, 0);
    return (
      <>
        <div className="topbar">
          <h1>Filiallar sharhi</h1>
        </div>
        <div className="grid cols-4">
          <div className="card stat">
            <span className="label">Bugungi tushum (jami)</span>
            <span className="value" style={{ color: 'var(--ok)' }}>{fmt(totIncome)}</span>
            <span className="sub">so'm · barcha filiallar</span>
          </div>
          <div className="card stat">
            <span className="label">Bugungi chiqim (jami)</span>
            <span className="value" style={{ color: 'var(--danger)' }}>{fmt(totExpense)}</span>
            <span className="sub">foyda: {fmt(totIncome - totExpense)} so'm</span>
          </div>
          <div className="card stat">
            <span className="label">Xonalar (jami)</span>
            <span className="value">{totRooms}</span>
            <span className="sub">{ov.length} ta filial</span>
          </div>
          <div className="card stat">
            <span className="label">Hozir yashayotganlar</span>
            <span className="value" style={{ color: 'var(--info)' }}>{totLiving}</span>
            <span className="sub">faol bronlar</span>
          </div>
        </div>

        <div className="grid cols-2" style={{ marginTop: 14 }}>
          {ov.map((b) => (
            <div className="card" key={b.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <h2>{b.name}</h2>
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>{b.address}</span>
              </div>
              <div style={{ display: 'flex', gap: 18, margin: '12px 0', flexWrap: 'wrap' }}>
                <div className="stat">
                  <span className="label">Tushum (bugun)</span>
                  <span className="value" style={{ fontSize: 21, color: 'var(--ok)' }}>
                    {fmt(b.todayIncomeUzs)}
                  </span>
                  <span className="sub">
                    {Number(b.todayIncomeUsd) > 0 ? `+ $${fmt(b.todayIncomeUsd)}` : "so'm"}
                  </span>
                </div>
                <div className="stat">
                  <span className="label">Chiqim (bugun)</span>
                  <span className="value" style={{ fontSize: 21, color: 'var(--danger)' }}>
                    {fmt(b.todayExpenseUzs)}
                  </span>
                </div>
                <div className="stat">
                  <span className="label">Bandlik</span>
                  <span className="value" style={{ fontSize: 21 }}>
                    {b.totalRooms ? Math.round((b.statuses.OCCUPIED / b.totalRooms) * 100) : 0}%
                  </span>
                  <span className="sub">{b.living} mehmon yashayapti</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                {b.types.map((tp: any) => (
                  <span key={tp.name} className="badge brass">
                    {tp.name}: {tp.count} xona
                  </span>
                ))}
                {b.totalRooms === 0 && <span className="badge neutral">Xonalar hali yo'q</span>}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
                <span className="dot AVAILABLE" /> bo'sh {b.statuses.AVAILABLE} ·{' '}
                <span className="dot OCCUPIED" /> band {b.statuses.OCCUPIED} ·{' '}
                <span className="dot DIRTY" /> iflos {b.statuses.DIRTY} ·{' '}
                <span className="dot MAINTENANCE" /> remontda {b.statuses.MAINTENANCE}
              </div>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (d.role === 'CLEANER') {
    return (
      <>
        <div className="topbar">
          <h1>{t('dashboard')}</h1>
        </div>
        <div className="card stat">
          <span className="label">{t('pendingCleaning')}</span>
          <span className="value">{d.pendingCleaningTasks}</span>
        </div>
      </>
    );
  }

  const uzs = d.todayIncome?.find((i) => i.currency === 'UZS')?.total ?? '0';
  const usd = d.todayIncome?.find((i) => i.currency === 'USD')?.total ?? '0';
  const expUzs = (d as any).todayExpense?.find((i: any) => i.currency === 'UZS')?.total ?? '0';

  return (
    <>
      <div className="topbar">
        <h1>{t('dashboard')}</h1>
        {d.openShift ? (
          <span className="badge ok">
            <FiDollarSign /> Smena ochiq — {d.openShift.cashier.fullName}
          </span>
        ) : (
          <span className="badge neutral">Smena yopiq</span>
        )}
      </div>

      <div className="grid cols-4">
        <div className="card stat">
          <span className="label">{t('todayIncome')}</span>
          <span className="value" style={{ color: 'var(--ok)' }}>{fmt(uzs)}</span>
          <span className="sub">so'm {Number(usd) > 0 ? `+ $${fmt(usd)}` : ''}</span>
        </div>
        <div className="card stat">
          <span className="label">Bugungi chiqim</span>
          <span className="value" style={{ color: 'var(--danger)' }}>{fmt(expUzs)}</span>
          <span className="sub">so'm · foyda: {fmt(Number(uzs) - Number(expUzs))}</span>
        </div>
        <div className="card stat">
          <span className="label">{t('available')}</span>
          <span className="value" style={{ color: 'var(--ok)' }}>
            {d.rooms?.AVAILABLE ?? 0}
          </span>
          <span className="sub">
            {t('occupied')}: {d.rooms?.OCCUPIED ?? 0} · {t('dirty')}: {d.rooms?.DIRTY ?? 0}
          </span>
        </div>
        <div className="card stat">
          <span className="label">{t('arrivalsToday')}</span>
          <span className="value">{d.arrivalsToday?.length ?? 0}</span>
        </div>
        <div className="card stat">
          <span className="label">{t('pendingCleaning')}</span>
          <span className="value" style={{ color: d.pendingCleaning ? 'var(--warn)' : undefined }}>
            {d.pendingCleaning ?? 0}
          </span>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 14 }}>
        <div className="card">
          <h2 style={{ marginBottom: 12 }}>
            <FiLogIn style={{ verticalAlign: -2, color: 'var(--ok)' }} /> {t('arrivalsToday')}
          </h2>
          {d.arrivalsToday?.length ? (
            <table className="tbl">
              <tbody>
                {d.arrivalsToday.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 700 }}>{b.room.number}</td>
                    <td>
                      {b.mainGuest.lastName} {b.mainGuest.firstName}
                    </td>
                    <td style={{ color: 'var(--muted)' }}>{b.mainGuest.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty">Bugun kelishi kutilayotganlar yo'q</div>
          )}
        </div>
        <div className="card">
          <h2 style={{ marginBottom: 12 }}>
            <FiLogOut style={{ verticalAlign: -2, color: 'var(--warn)' }} /> {t('departuresToday')}
          </h2>
          {d.departuresToday?.length ? (
            <table className="tbl">
              <tbody>
                {d.departuresToday.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 700 }}>{b.room.number}</td>
                    <td>
                      {b.mainGuest.lastName} {b.mainGuest.firstName}
                    </td>
                    <td style={{ color: 'var(--muted)' }}>{b.mainGuest.phone}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="empty">Bugun chiqishi kutilayotganlar yo'q</div>
          )}
        </div>
      </div>
      {(d.pendingCleaning ?? 0) > 0 && (
        <div className="card" style={{ marginTop: 14, borderLeft: '4px solid var(--warn)' }}>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>
            <FiDroplet style={{ verticalAlign: -2, color: 'var(--warn)' }} />{' '}
            Tozalanishi kerak xonalar ({d.pendingCleaning})
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(d as any).pendingCleaningRooms?.map((r: any) => (
              <span key={r.taskId} className="badge warn" style={{ fontSize: 14, padding: '6px 13px' }}>
                {r.number}
                <small style={{ fontWeight: 500, marginLeft: 5, opacity: 0.75 }}>
                  {new Date(r.since).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })} dan
                </small>
              </span>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
