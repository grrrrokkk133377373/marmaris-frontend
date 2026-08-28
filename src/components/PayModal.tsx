import { useState, type FormEvent } from 'react';
import { api, errMsg } from '../api';

/** Bron uchun to'lov qabul qilish oynasi (reception/kassir/direktorlar) */
export default function PayModal({
  booking,
  remaining,
  onClose,
  onDone,
}: {
  booking: any;
  remaining: number;
  onClose: () => void;
  onDone: () => void;
}) {
  const [f, setF] = useState({
    amount: Math.max(remaining, 0),
    currency: 'UZS',
    exchangeRate: 12600,
    method: 'CASH',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await api.post('/cash/payments', {
        bookingId: booking.id,
        amount: f.amount,
        currency: f.currency,
        exchangeRate: f.currency === 'USD' ? f.exchangeRate : undefined,
        method: f.method,
        idempotencyKey: crypto.randomUUID(),
      });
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
        <h2>To'lov qabul qilish</h2>
        <p style={{ marginBottom: 14, color: 'var(--ink-soft)' }}>
          {booking.room.number}-xona · {booking.mainGuest.lastName}{' '}
          {booking.mainGuest.firstName} · qoldiq:{' '}
          <b>{remaining.toLocaleString('uz-UZ')} so'm</b>
        </p>
        <form onSubmit={submit}>
          <div className="row">
            <label className="fld">
              Summa
              <input
                className="input"
                type="number"
                min={0.01}
                step="0.01"
                value={f.amount}
                onChange={(e) => setF({ ...f, amount: +e.target.value })}
                required
              />
            </label>
            <label className="fld">
              Valyuta
              <select
                className="input"
                value={f.currency}
                onChange={(e) => setF({ ...f, currency: e.target.value })}
              >
                <option>UZS</option>
                <option>USD</option>
              </select>
            </label>
          </div>
          <div className="row">
            <label className="fld">
              Usul
              <select
                className="input"
                value={f.method}
                onChange={(e) => setF({ ...f, method: e.target.value })}
              >
                <option value="CASH">Naqd</option>
                <option value="CARD">Karta</option>
                <option value="CLICK">Click</option>
                <option value="PAYME">Payme</option>
              </select>
            </label>
            {f.currency === 'USD' && (
              <label className="fld">
                Kurs (1$ = so'm)
                <input
                  className="input"
                  type="number"
                  value={f.exchangeRate}
                  onChange={(e) => setF({ ...f, exchangeRate: +e.target.value })}
                  required
                />
              </label>
            )}
          </div>
          {err && <div className="error-text">{err}</div>}
          <div className="foot">
            <button type="button" className="btn ghost" onClick={onClose}>
              Yopish
            </button>
            <button className="btn brass" disabled={busy}>
              Qabul qilish
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
