import { useEffect, useState, type FormEvent } from 'react';
import { api, errMsg } from '../api';

const fmt = (n: number | string) => Number(n).toLocaleString('uz-UZ');
const fdt = (s: string) =>
  new Date(s).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

/** Shaxmatkada bron ustiga bosilganda: uzaytirish + o'sha yerda to'lov qabul qilish */
export default function ExtendPayModal({
  bookingId,
  onClose,
  onDone,
}: {
  bookingId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const [b, setB] = useState<any | null>(null);
  const [newCheckOut, setNewCheckOut] = useState('');
  const [payNow, setPayNow] = useState(false);
  const [pay, setPay] = useState({ amount: 0, currency: 'UZS', exchangeRate: 12600, method: 'CASH' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get(`/bookings/${bookingId}`).then((r) => {
      const data = r.data;
      setB(data);
      // Standart taklif: joriy chiqishdan +1 kun
      const d = new Date(data.plannedCheckOut);
      d.setDate(d.getDate() + 1);
      setNewCheckOut(
        `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      );
    });
  }, [bookingId]);

  if (!b) return null;

  // To'langan (USD kurs bilan) va qarz
  const paid = b.payments.reduce((s: number, p: any) => {
    const sign = p.type === 'REFUND' ? -1 : 1;
    const inUzs = p.currency === 'USD' ? Number(p.amount) * Number(p.exchangeRate ?? 0) : Number(p.amount);
    return s + sign * inUzs;
  }, 0);
  const debt = Number(b.totalPrice) - paid;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      let extended = false;
      if (new Date(newCheckOut).getTime() !== new Date(b.plannedCheckOut).getTime()) {
        await api.patch(`/bookings/${bookingId}/extend`, {
          newCheckOut: new Date(newCheckOut).toISOString(),
        });
        extended = true;
      }
      if (payNow && pay.amount > 0) {
        try {
          await api.post('/cash/payments', {
            bookingId,
            amount: pay.amount,
            currency: pay.currency,
            exchangeRate: pay.currency === 'USD' ? pay.exchangeRate : undefined,
            method: pay.method,
            idempotencyKey: crypto.randomUUID(),
          });
        } catch (payErr) {
          alert(
            (extended ? 'Uzaytirildi, lekin ' : '') + "to'lov o'tmadi: " + errMsg(payErr),
          );
        }
      }
      onDone();
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Bronni uzaytirish</h2>
        <p style={{ marginBottom: 6, color: 'var(--ink-soft)' }}>
          <b>{b.room.number}</b>-xona · {b.mainGuest.lastName} {b.mainGuest.firstName} ·{' '}
          {b.mainGuest.phone}
        </p>
        <p style={{ marginBottom: 14, fontSize: 13 }}>
          Hozirgi chiqish: <b>{fdt(b.plannedCheckOut)}</b> · Jami:{' '}
          <b>{fmt(b.totalPrice)}</b> so'm · To'langan: <b>{fmt(paid)}</b> ·{' '}
          {debt > 0 ? (
            <span className="badge danger">Qarz: {fmt(debt)} so'm</span>
          ) : (
            <span className="badge ok">To'liq to'langan</span>
          )}
        </p>

        <form onSubmit={submit}>
          <label className="fld">
            Yangi chiqish vaqti (qaysi sanagacha uzaytiriladi)
            <input
              className="input"
              type="datetime-local"
              value={newCheckOut}
              onChange={(e) => setNewCheckOut(e.target.value)}
              required
            />
          </label>

          <div style={{ borderTop: '1px solid var(--line)', marginTop: 14, paddingTop: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={payNow}
                onChange={(e) => {
                  setPayNow(e.target.checked);
                  if (e.target.checked && debt > 0) setPay((p) => ({ ...p, amount: debt }));
                }}
              />
              To'lov qabul qilish
            </label>
            {payNow && (
              <>
                <div className="row" style={{ marginTop: 10 }}>
                  <label className="fld">
                    Summa
                    <input className="input" type="number" min={0} step="0.01"
                      value={pay.amount}
                      onChange={(e) => setPay({ ...pay, amount: +e.target.value })} />
                  </label>
                  <label className="fld">
                    Valyuta
                    <select className="input" value={pay.currency}
                      onChange={(e) => setPay({ ...pay, currency: e.target.value })}>
                      <option>UZS</option>
                      <option>USD</option>
                    </select>
                  </label>
                </div>
                <div className="row">
                  <label className="fld">
                    Usul
                    <select className="input" value={pay.method}
                      onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                      <option value="CASH">Naqd</option>
                      <option value="CARD">Karta</option>
                      <option value="CLICK">Click</option>
                      <option value="PAYME">Payme</option>
                    </select>
                  </label>
                  {pay.currency === 'USD' && (
                    <label className="fld">
                      Kurs (1$ = so'm)
                      <input className="input" type="number" value={pay.exchangeRate}
                        onChange={(e) => setPay({ ...pay, exchangeRate: +e.target.value })} />
                    </label>
                  )}
                </div>
              </>
            )}
          </div>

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
