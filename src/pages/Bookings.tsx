import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FiLogIn, FiLogOut, FiX, FiPlus, FiPrinter, FiClock, FiRepeat, FiDollarSign } from 'react-icons/fi';
import { api, errMsg } from '../api';
import BookingModal from '../components/BookingModal';
import PayModal from '../components/PayModal';
import Pager from '../components/Pager';
import { useAuth } from '../auth';

const STATUS_BADGE: Record<string, string> = {
  BOOKED: 'info',
  LIVING: 'ok',
  CHECKED_OUT: 'neutral',
  CANCELLED: 'danger',
  NO_SHOW: 'warn',
};

const STATUS_UZ: Record<string, string> = {
  BOOKED: 'Kutilmoqda',
  LIVING: 'Yashamoqda',
  CHECKED_OUT: 'Chiqib ketgan',
  CANCELLED: 'Bekor qilingan',
  NO_SHOW: 'Kelmagan',
};

const fmt = (n: string | number) => Number(n).toLocaleString('uz-UZ');

/** Odam o'qiydigan sana: "Bugun 14:00", "Ertaga 12:00", "28.08 14:00" */
function fdt(s: string) {
  const d = new Date(s);
  const time = d.toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((d.getTime() - today.getTime()) / 86400000);
  if (diff === 0) return `Bugun ${time}`;
  if (diff === 1) return `Ertaga ${time}`;
  if (diff === -1) return `Kecha ${time}`;
  return `${d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit' })} ${time}`;
}

/** To'langan summa so'mda: USD to'lovlar kurs bilan hisoblanadi */
function paidSum(payments: any[]): number {
  return payments.reduce((s, p) => {
    const sign = p.type === 'REFUND' ? -1 : 1;
    const inUzs =
      p.currency === 'USD' ? Number(p.amount) * Number(p.exchangeRate ?? 0) : Number(p.amount);
    return s + sign * inUzs;
  }, 0);
}

/** Oddiy kvitansiya — chop etish oynasi ochiladi (fiskal chek emas) */
function printReceipt(b: any) {
  const paid = paidSum(b.payments);
  const services = (b.services ?? [])
    .map((s: any) => `<tr><td>${s.name} × ${s.qty}</td><td style="text-align:right">${fmt(Number(s.price) * s.qty)}</td></tr>`)
    .join('');
  const w = window.open('', '_blank', 'width=380,height=600');
  if (!w) return;
  w.document.write(`<html><head><title>Kvitansiya</title><style>
    body{font-family:monospace;font-size:13px;padding:18px;max-width:320px}
    h2{text-align:center;margin:0}p.c{text-align:center;margin:4px 0 14px;color:#555}
    table{width:100%;border-collapse:collapse}td{padding:3px 0}
    .line{border-top:1px dashed #000;margin:8px 0}
    .tot td{font-weight:bold;font-size:15px}
  </style></head><body>
    <h2>MARMARIS</h2><p class="c">Mehmonxona kvitansiyasi</p>
    <table>
      <tr><td>Mehmon</td><td style="text-align:right">${b.mainGuest.lastName} ${b.mainGuest.firstName}</td></tr>
      <tr><td>Xona</td><td style="text-align:right">${b.room.number}</td></tr>
      <tr><td>Kirish</td><td style="text-align:right">${fdt(b.plannedCheckIn)}</td></tr>
      <tr><td>Chiqish</td><td style="text-align:right">${fdt(b.plannedCheckOut)}</td></tr>
      ${services}
      ${Number(b.discount) > 0 ? `<tr><td>Chegirma</td><td style="text-align:right">-${fmt(b.discount)}</td></tr>` : ''}
    </table>
    <div class="line"></div>
    <table>
      <tr class="tot"><td>JAMI</td><td style="text-align:right">${fmt(b.totalPrice)} so'm</td></tr>
      <tr><td>To'langan</td><td style="text-align:right">${fmt(paid)} so'm</td></tr>
      <tr><td>Qoldiq</td><td style="text-align:right">${fmt(Number(b.totalPrice) - paid)} so'm</td></tr>
    </table>
    <div class="line"></div>
    <p class="c">${new Date().toLocaleString('uz-UZ')}<br/>Tashrifingiz uchun rahmat!</p>
    <script>window.print()</script>
  </body></html>`);
  w.document.close();
}

export default function Bookings() {
  const { t } = useTranslation();
  const [rows, setRows] = useState<any[]>([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showNew, setShowNew] = useState(false);
  const [action, setAction] = useState<{ type: 'extend' | 'changeRoom'; booking: any } | null>(null);
  const [pay, setPay] = useState<any | null>(null);
  const { me } = useAuth();
  // Reception ham to'lov qabul qiladi; manager — grant bilan
  const canPay =
    ['OWNER', 'BRANCH_DIRECTOR', 'CASHIER', 'RECEPTION'].includes(me?.role ?? '') ||
    (me?.role === 'MANAGER' && me.grants.includes('CASH_MANAGE'));

  const load = useCallback(() => {
    api
      .get('/bookings', {
        params: { ...(status ? { status } : {}), ...(q ? { q } : {}), page, limit: 15 },
      })
      .then((r) => {
        setRows(r.data.items);
        setPages(r.data.pages);
        setTotal(r.data.total);
      });
  }, [status, q, page]);
  useEffect(() => {
    const h = setTimeout(load, q ? 300 : 0);
    return () => clearTimeout(h);
  }, [load, q]);
  useEffect(() => setPage(1), [status, q]);

  async function act(id: string, action: string, body?: object) {
    try {
      await api.post(`/bookings/${id}/${action}`, body ?? {});
      load();
    } catch (e) {
      alert(errMsg(e));
    }
  }

  return (
    <>
      <div className="topbar">
        <h1>{t('bookings')}</h1>
        <div className="actions">
          <input
            className="input"
            style={{ width: 230 }}
            placeholder="Mehmon ismi yoki telefoni..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)} style={{ width: 170 }}>
            <option value="">Barcha holatlar</option>
            {Object.keys(STATUS_BADGE).map((s) => (
              <option key={s} value={s}>{STATUS_UZ[s]}</option>
            ))}
          </select>
          <button className="btn brass" onClick={() => setShowNew(true)}>
            <FiPlus /> {t('newBooking')}
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('room')}</th>
              <th>{t('guest')}</th>
              <th>Kelish vaqti</th>
              <th>Ketish vaqti</th>
              <th>{t('total')}</th>
              <th>{t('paid')} / Qarz</th>
              <th>{t('status')}</th>
              <th>Amallar</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              const paid = paidSum(b.payments);
              return (
                <tr key={b.id}>
                  <td style={{ fontWeight: 700 }}>{b.room.number}</td>
                  <td>
                    {b.mainGuest.lastName} {b.mainGuest.firstName}
                    <div style={{ color: 'var(--muted)', fontSize: 12 }}>{b.mainGuest.phone}</div>
                  </td>
                  <td>{fdt(b.plannedCheckIn)}</td>
                  <td>{fdt(b.plannedCheckOut)}</td>
                  <td style={{ fontWeight: 700 }}>{fmt(b.totalPrice)}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {fmt(String(paid))}
                    {Number(b.totalPrice) - paid > 0 &&
                      ['BOOKED', 'LIVING', 'CHECKED_OUT'].includes(b.status) && (
                        <div>
                          <span className="badge danger" style={{ fontSize: 11 }}>
                            qarz {fmt(Number(b.totalPrice) - paid)}
                          </span>
                        </div>
                      )}
                  </td>
                  <td>
                    <span className={`badge ${STATUS_BADGE[b.status]}`}>{STATUS_UZ[b.status]}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {/* Asosiy amallar matn bilan — tushunarli */}
                    {b.status === 'BOOKED' && (
                      <button className="btn sm" onClick={() => act(b.id, 'check-in')} title="Mehmon keldi — xonaga joylashtirish">
                        <FiLogIn /> Kirish
                      </button>
                    )}
                    {b.status === 'LIVING' && (
                      <button className="btn sm" onClick={() => act(b.id, 'check-out')} title="Mehmon ketyapti — xonadan chiqarish">
                        <FiLogOut /> Chiqish
                      </button>
                    )}{' '}
                    {canPay && ['BOOKED', 'LIVING', 'CHECKED_OUT'].includes(b.status) && Number(b.totalPrice) - paid > 0 && (
                      <>
                        <button className="btn sm" style={{ background: 'var(--ok)' }} onClick={() => setPay(b)} title="To'lov qabul qilish">
                          <FiDollarSign /> To'lov
                        </button>{' '}
                      </>
                    )}
                    {['BOOKED', 'LIVING'].includes(b.status) && (
                      <>
                        <button className="btn ghost sm" onClick={() => setAction({ type: 'extend', booking: b })} title="Yashash muddatini uzaytirish">
                          <FiClock />
                        </button>{' '}
                        <button className="btn ghost sm" onClick={() => setAction({ type: 'changeRoom', booking: b })} title="Boshqa xonaga ko'chirish">
                          <FiRepeat />
                        </button>{' '}
                      </>
                    )}
                    {['BOOKED', 'LIVING', 'CHECKED_OUT'].includes(b.status) && (
                      <button className="btn ghost sm" onClick={() => printReceipt(b)} title="Kvitansiya chop etish">
                        <FiPrinter />
                      </button>
                    )}{' '}
                    {b.status === 'BOOKED' && (
                      <button
                        className="btn ghost sm"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => {
                          const reason = prompt('Bekor qilish sababi:');
                          if (reason) act(b.id, 'cancel', { reason });
                        }}
                        title="Bronni bekor qilish"
                      >
                        <FiX />
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty">Bronlar topilmadi</div>}
        <Pager page={page} pages={pages} total={total} onChange={setPage} />
      </div>

      {showNew && (
        <BookingModal
          onClose={() => setShowNew(false)}
          onSaved={() => {
            setShowNew(false);
            load();
          }}
        />
      )}
      {action && (
        <ActionModal
          action={action}
          onClose={() => setAction(null)}
          onDone={() => { setAction(null); load(); }}
        />
      )}
      {pay && (
        <PayModal
          booking={pay}
          remaining={Number(pay.totalPrice) - paidSum(pay.payments)}
          onClose={() => setPay(null)}
          onDone={() => { setPay(null); load(); }}
        />
      )}
    </>
  );
}

/** Uzaytirish yoki xona almashtirish oynasi */
function ActionModal({ action, onClose, onDone }: {
  action: { type: 'extend' | 'changeRoom'; booking: any };
  onClose: () => void;
  onDone: () => void;
}) {
  const { booking, type } = action;
  const [rooms, setRooms] = useState<any[]>([]);
  const [newCheckOut, setNewCheckOut] = useState(
    new Date(booking.plannedCheckOut).toISOString().slice(0, 16),
  );
  const [newRoomId, setNewRoomId] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (type === 'changeRoom') api.get('/rooms').then((r) => setRooms(r.data));
  }, [type]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      if (type === 'extend') {
        await api.patch(`/bookings/${booking.id}/extend`, {
          newCheckOut: new Date(newCheckOut).toISOString(),
        });
      } else {
        await api.patch(`/bookings/${booking.id}/change-room`, { newRoomId });
      }
      onDone();
    } catch (e) { setErr(errMsg(e)); } finally { setBusy(false); }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{type === 'extend' ? 'Bronni uzaytirish' : 'Xona almashtirish'}</h2>
        <p style={{ marginBottom: 14, color: 'var(--ink-soft)' }}>
          {booking.room.number}-xona · {booking.mainGuest.lastName} {booking.mainGuest.firstName}
        </p>
        <form onSubmit={submit}>
          {type === 'extend' ? (
            <label className="fld">
              Yangi chiqish vaqti
              <input className="input" type="datetime-local" value={newCheckOut}
                onChange={(e) => setNewCheckOut(e.target.value)} required />
            </label>
          ) : (
            <label className="fld">
              Yangi xona
              <select className="input" value={newRoomId} onChange={(e) => setNewRoomId(e.target.value)} required>
                <option value="">—</option>
                {rooms.filter((r) => r.id !== booking.roomId).map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.number} · {r.roomType.name} ({r.status})
                  </option>
                ))}
              </select>
            </label>
          )}
          {err && <div className="error-text" style={{ marginTop: 10 }}>{err}</div>}
          <div className="foot">
            <button type="button" className="btn ghost" onClick={onClose}>Yopish</button>
            <button className="btn brass" disabled={busy}>Saqlash</button>
          </div>
        </form>
      </div>
    </div>
  );
}
