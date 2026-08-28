import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { api, errMsg } from '../api';

const CHANNELS = ['WALK_IN', 'TELEGRAM', 'INSTAGRAM', 'WEBSITE', 'YANDEX_MAP', 'BOOKING_COM'];

export default function BookingModal({
  initialRoomId,
  initialDate,
  onClose,
  onSaved,
}: {
  initialRoomId?: string;
  initialDate?: Date;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const [rooms, setRooms] = useState<any[]>([]);
  const [guests, setGuests] = useState<any[]>([]);
  const fdt = (s: string) =>
    new Date(s).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const d0 = initialDate ?? new Date();
  const [form, setForm] = useState({
    roomId: initialRoomId ?? '',
    mainGuestId: '',
    channel: 'WALK_IN',
    type: 'DAILY',
    plannedCheckIn: format(d0, "yyyy-MM-dd'T'14:00"),
    plannedCheckOut: format(new Date(d0.getTime() + 86400000), "yyyy-MM-dd'T'12:00"),
    discount: 0,
  });

  // Bron bilan birga oldindan to'lov (avans) qabul qilish
  const [payNow, setPayNow] = useState(false);
  const [pay, setPay] = useState({ amount: 0, currency: 'UZS', exchangeRate: 12600, method: 'CASH' });

  // Jonli narx hisobi: tanlangan xona + sanalar + turi + chegirma
  const selectedRoom = rooms.find((r) => r.id === form.roomId);
  const price = (() => {
    if (!selectedRoom) return null;
    const ms = new Date(form.plannedCheckOut).getTime() - new Date(form.plannedCheckIn).getTime();
    if (isNaN(ms) || ms <= 0) return null;
    const rt = selectedRoom.roomType;
    if (form.type === 'DAILY') {
      const nights = Math.max(Math.ceil(ms / 86400000), 1);
      return { units: nights, unitName: 'kecha', unitPrice: Number(rt.dailyPrice), base: nights * Number(rt.dailyPrice) };
    }
    const hours = Math.max(Math.ceil(ms / 3600000), rt.minHours ?? 1);
    return { units: hours, unitName: 'soat', unitPrice: Number(rt.hourlyPrice), base: hours * Number(rt.hourlyPrice) };
  })();
  const total = price ? Math.max(price.base - (Number(form.discount) || 0), 0) : 0;
  // Avans so'mda (USD bo'lsa kurs bilan) — qolgan qarz
  const paidUzs = payNow
    ? pay.currency === 'USD'
      ? pay.amount * pay.exchangeRate
      : pay.amount
    : 0;
  const debt = Math.max(total - paidUzs, 0);
  const nfmt = (n: number) => n.toLocaleString('uz-UZ');

  // Yangi mehmon tez qo'shish
  const [newGuest, setNewGuest] = useState({
    lastName: '', firstName: '', docNumber: '', phone: '+998',
  });
  const [showNewGuest, setShowNewGuest] = useState(false);

  // Tanlangan davr o'zgarsa — xonalar bandligi qayta hisoblanadi
  useEffect(() => {
    const from = new Date(form.plannedCheckIn);
    const to = new Date(form.plannedCheckOut);
    if (isNaN(from.getTime()) || isNaN(to.getTime()) || to <= from) return;
    api
      .get('/rooms/availability', {
        params: { from: from.toISOString(), to: to.toISOString() },
      })
      .then((r) => {
        setRooms(r.data);
        // Tanlangan xona band bo'lib qolsa — tanlovni bekor qilamiz
        const sel = r.data.find((x: any) => x.id === form.roomId);
        if (sel && !sel.available) setForm((f) => ({ ...f, roomId: '' }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.plannedCheckIn, form.plannedCheckOut]);
  useEffect(() => {
    const h = setTimeout(
      () => api.get('/guests', { params: { q } }).then((r) => setGuests(r.data)),
      250,
    );
    return () => clearTimeout(h);
  }, [q]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      let guestId = form.mainGuestId;
      if (showNewGuest) {
        const g = await api.post('/guests', newGuest);
        guestId = g.data.id;
      }
      if (!guestId) throw new Error('Mehmon tanlanmagan');
      const created = await api.post('/bookings', {
        ...form,
        mainGuestId: guestId,
        discount: Number(form.discount) || 0,
        plannedCheckIn: new Date(form.plannedCheckIn).toISOString(),
        plannedCheckOut: new Date(form.plannedCheckOut).toISOString(),
      });
      // Bron yaratildi — endi avans (agar kiritilgan bo'lsa)
      if (payNow && pay.amount > 0) {
        try {
          await api.post('/cash/payments', {
            bookingId: created.data.id,
            amount: pay.amount,
            currency: pay.currency,
            exchangeRate: pay.currency === 'USD' ? pay.exchangeRate : undefined,
            method: pay.method,
            idempotencyKey: crypto.randomUUID(),
          });
        } catch (payErr) {
          // Bron saqlangan, faqat to'lov o'tmadi — sababini aytamiz
          alert('Bron yaratildi, lekin to‘lov o‘tmadi: ' + errMsg(payErr));
        }
      }
      onSaved();
    } catch (e) {
      setErr(errMsg(e) || String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{t('newBooking')}</h2>
        <form onSubmit={submit}>
          <div className="row">
            <label className="fld">
              {t('checkIn')}
              <input
                className="input"
                type="datetime-local"
                value={form.plannedCheckIn}
                onChange={(e) => setForm({ ...form, plannedCheckIn: e.target.value })}
                required
              />
            </label>
            <label className="fld">
              {t('checkOut')}
              <input
                className="input"
                type="datetime-local"
                value={form.plannedCheckOut}
                onChange={(e) => setForm({ ...form, plannedCheckOut: e.target.value })}
                required
              />
            </label>
          </div>

          {/* Xonalar jadvali: bo'shlari tanlanadi, bandlari qachon bo'shashi bilan */}
          <div className="fld" style={{ marginBottom: 12 }}>
            <span style={{ fontWeight: 600, color: 'var(--ink-soft)', fontSize: 12.5 }}>
              {t('room')} — tanlangan davr uchun
            </span>
            <div style={{ border: '1px solid var(--line)', borderRadius: 8, maxHeight: 190, overflowY: 'auto', marginTop: 5 }}>
              <table className="tbl" style={{ fontSize: 12.5 }}>
                <tbody>
                  {rooms.map((r) => (
                    <tr
                      key={r.id}
                      onClick={() => r.available && setForm({ ...form, roomId: r.id })}
                      style={{
                        cursor: r.available ? 'pointer' : 'not-allowed',
                        background:
                          form.roomId === r.id
                            ? 'var(--brass-soft)'
                            : r.available
                              ? undefined
                              : '#f3f0ea',
                        opacity: r.available ? 1 : 0.65,
                      }}
                    >
                      <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
                        <input
                          type="radio"
                          checked={form.roomId === r.id}
                          disabled={!r.available}
                          readOnly
                          style={{ marginRight: 7, verticalAlign: -2 }}
                        />
                        {r.number}
                      </td>
                      <td>{r.roomType.name}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>
                        {r.available ? (
                          <span className="badge ok">Bo'sh</span>
                        ) : r.status === 'MAINTENANCE' ? (
                          <span className="badge neutral">Remontda</span>
                        ) : (
                          <span className="badge warn">Band</span>
                        )}
                      </td>
                      <td style={{ color: 'var(--ink-soft)', whiteSpace: 'nowrap' }}>
                        {!r.available && r.busyUntil
                          ? `bo'shaydi: ${fdt(r.busyUntil)} (${r.busyGuest})`
                          : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rooms.length === 0 && (
                <div className="empty" style={{ padding: 14 }}>Sanalarni tanlang</div>
              )}
            </div>
          </div>

          <div className="row">
            <label className="fld">
              {t('channel')}
              <select
                className="input"
                value={form.channel}
                onChange={(e) => setForm({ ...form, channel: e.target.value })}
              >
                {CHANNELS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="fld">
              Turi
              <select
                className="input"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
              >
                <option value="DAILY">Kunlik</option>
                <option value="HOURLY">Soatlik</option>
              </select>
            </label>
            <label className="fld">
              Chegirma (so'm)
              <input
                className="input"
                type="number"
                min={0}
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })}
              />
            </label>
          </div>

          {!showNewGuest ? (
            <div className="row single">
              <label className="fld">
                {t('guest')}
                <input
                  className="input"
                  placeholder="Qidirish: ism / telefon / hujjat"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <select
                  className="input"
                  value={form.mainGuestId}
                  onChange={(e) => setForm({ ...form, mainGuestId: e.target.value })}
                  size={4}
                >
                  {guests.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.lastName} {g.firstName} · {g.phone}
                      {g.isBlacklisted ? ' ⛔ QORA RO‘YXAT' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn ghost sm"
                  onClick={() => setShowNewGuest(true)}
                >
                  + Yangi mehmon
                </button>
              </label>
            </div>
          ) : (
            <>
              <div className="row">
                <label className="fld">
                  Familiya
                  <input
                    className="input"
                    value={newGuest.lastName}
                    onChange={(e) => setNewGuest({ ...newGuest, lastName: e.target.value })}
                    required
                  />
                </label>
                <label className="fld">
                  Ism
                  <input
                    className="input"
                    value={newGuest.firstName}
                    onChange={(e) => setNewGuest({ ...newGuest, firstName: e.target.value })}
                    required
                  />
                </label>
              </div>
              <div className="row">
                <label className="fld">
                  Hujjat raqami
                  <input
                    className="input"
                    value={newGuest.docNumber}
                    onChange={(e) => setNewGuest({ ...newGuest, docNumber: e.target.value })}
                    required
                  />
                </label>
                <label className="fld">
                  {t('phone')}
                  <input
                    className="input"
                    value={newGuest.phone}
                    onChange={(e) => setNewGuest({ ...newGuest, phone: e.target.value })}
                    required
                  />
                </label>
              </div>
              <button type="button" className="btn ghost sm" onClick={() => setShowNewGuest(false)}>
                ← Mavjud mehmonni tanlash
              </button>
            </>
          )}

          {/* Jonli narx: qancha to'lash kerakligi darhol ko'rinadi */}
          {price && (
            <div
              style={{
                background: 'var(--brass-soft)', borderRadius: 10,
                padding: '11px 14px', marginTop: 4, marginBottom: 4,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6,
              }}
            >
              <span style={{ fontSize: 13, color: 'var(--brass-dark)' }}>
                {price.units} {price.unitName} × {nfmt(price.unitPrice)}
                {Number(form.discount) > 0 ? ` − ${nfmt(Number(form.discount))} chegirma` : ''}
              </span>
              <span style={{ fontWeight: 800, fontSize: 17 }}>
                To'lov: {nfmt(total)} so'm
              </span>
            </div>
          )}

          {/* Oldindan to'lov */}
          <div style={{ borderTop: '1px solid var(--line)', marginTop: 14, paddingTop: 12 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={payNow}
                onChange={(e) => {
                  setPayNow(e.target.checked);
                  // Belgilanganda jami summa avtomatik taklif qilinadi
                  if (e.target.checked && total > 0) setPay((p) => ({ ...p, amount: total }));
                }}
              />
              Hozir to'lov qabul qilish (avans)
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
                {/* Yetarlicha to'lanmasa — qolgani QARZ bo'lib yoziladi */}
                {price && (
                  debt > 0 ? (
                    <div className="badge danger" style={{ marginTop: 4 }}>
                      Qarz bo'lib qoladi: {nfmt(debt)} so'm
                    </div>
                  ) : (
                    <div className="badge ok" style={{ marginTop: 4 }}>
                      To'liq to'lanadi
                    </div>
                  )
                )}
              </>
            )}
            {!payNow && price && total > 0 && (
              <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 6 }}>
                To'lov olinmasa, {nfmt(total)} so'm qarz sifatida yoziladi — keyin Bronlar
                sahifasidagi "To'lov" tugmasi bilan olinadi.
              </div>
            )}
          </div>

          {err && <div className="error-text" style={{ marginTop: 10 }}>{err}</div>}
          <div className="foot">
            <button type="button" className="btn ghost" onClick={onClose}>
              {t('close')}
            </button>
            <button className="btn brass" disabled={busy}>
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
