import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FiUnlock, FiLock, FiPlus, FiMinus } from 'react-icons/fi';
import { api, errMsg } from '../api';
import Pager from '../components/Pager';

const fmt = (n: string | number) => Number(n).toLocaleString('uz-UZ');
const PAGE_SIZE = 10;

export default function Cash() {
  const { t } = useTranslation();
  const [shift, setShift] = useState<any | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [shiftPage, setShiftPage] = useState(1);
  const [expPage, setExpPage] = useState(1);
  const [modal, setModal] = useState<'' | 'open' | 'close' | 'payment' | 'expense'>('');

  function load() {
    api.get('/cash/shifts/current').then((r) => setShift(r.data));
    api.get('/cash/shifts').then((r) => setHistory(r.data));
    api.get('/cash/expenses').then((r) => setExpenses(r.data));
    api.get('/cash/salaries').then((r) => setSalaries(r.data)).catch(() => {});
  }
  useEffect(load, []);

  return (
    <>
      <div className="topbar">
        <h1>{t('cash')}</h1>
        <div className="actions">
          {shift ? (
            <>
              <button className="btn" onClick={() => setModal('payment')}>
                <FiPlus /> {t('payment')}
              </button>
              <button className="btn ghost" onClick={() => setModal('expense')}>
                <FiMinus /> {t('expense')}
              </button>
              <button className="btn danger" onClick={() => setModal('close')}>
                <FiLock /> {t('closeShift')}
              </button>
            </>
          ) : (
            <button className="btn brass" onClick={() => setModal('open')}>
              <FiUnlock /> {t('openShift')}
            </button>
          )}
        </div>
      </div>

      {shift ? (
        <div className="grid cols-3">
          <div className="card stat">
            <span className="label">Boshlang'ich qoldiq</span>
            <span className="value">{fmt(shift.openingBalanceUzs)}</span>
            <span className="sub">so'm + ${fmt(shift.openingBalanceUsd)}</span>
          </div>
          <div className="card stat">
            <span className="label">Kutilayotgan naqd (hozir)</span>
            <span className="value">{fmt(shift.currentExpectedUzs)}</span>
            <span className="sub">so'm + ${fmt(shift.currentExpectedUsd)}</span>
          </div>
          <div className="card stat">
            <span className="label">Smena ochilgan</span>
            <span className="value" style={{ fontSize: 20 }}>
              {new Date(shift.openedAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>
      ) : (
        <div className="card empty">Ochiq smena yo'q — ishni boshlash uchun smena oching</div>
      )}

      <div className="card" style={{ padding: 0, marginTop: 14 }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>Kassir</th>
              <th>Ochilgan</th>
              <th>Yopilgan</th>
              <th>Kutilgan (UZS)</th>
              <th>Haqiqiy (UZS)</th>
              <th>Farq</th>
            </tr>
          </thead>
          <tbody>
            {history.slice((shiftPage - 1) * PAGE_SIZE, shiftPage * PAGE_SIZE).map((s) => (
              <tr key={s.id}>
                <td>{s.cashier.fullName}</td>
                <td>{new Date(s.openedAt).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' })}</td>
                <td>{s.closedAt ? new Date(s.closedAt).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' }) : <span className="badge ok">OCHIQ</span>}</td>
                <td>{s.expectedUzs ? fmt(s.expectedUzs) : '—'}</td>
                <td>{s.actualUzs ? fmt(s.actualUzs) : '—'}</td>
                <td>
                  {s.diffUzs !== null && s.diffUzs !== undefined ? (
                    <span className={`badge ${Number(s.diffUzs) === 0 ? 'ok' : 'danger'}`}>
                      {fmt(s.diffUzs)}
                    </span>
                  ) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager
          page={shiftPage}
          pages={Math.max(Math.ceil(history.length / PAGE_SIZE), 1)}
          total={history.length}
          onChange={setShiftPage}
        />
      </div>

      {/* Xodimlar maoshlari — shu oy balansi */}
      {salaries.length > 0 && (
        <div className="card" style={{ padding: 0, marginTop: 14 }}>
          <h2 style={{ padding: '14px 14px 2px' }}>Xodimlar maoshlari (shu oy)</h2>
          <div style={{ padding: '0 14px 8px', color: 'var(--muted)', fontSize: 12.5 }}>
            Maosh chiqimi berilganda shu yerda hisoblanadi. Kam berilgan — mehmonxona qarzi,
            ko'p berilgan — xodim qarzdor.
          </div>
          <table className="tbl">
            <thead>
              <tr><th>Xodim</th><th>Oylik maosh</th><th>Bu oy berildi</th><th>Balans</th></tr>
            </thead>
            <tbody>
              {salaries.map((s) => (
                <tr key={s.id}>
                  <td style={{ fontWeight: 600 }}>
                    {s.fullName}
                    <span style={{ color: 'var(--muted)', fontSize: 11, marginLeft: 6 }}>{s.role}</span>
                  </td>
                  <td>{s.salary > 0 ? fmt(s.salary) + " so'm" : <span style={{ color: 'var(--muted)' }}>belgilanmagan</span>}</td>
                  <td>{fmt(s.paidThisMonth)} so'm</td>
                  <td>
                    {s.balance > 0 ? (
                      <span className="badge warn">Mehmonxona qarzi: {fmt(s.balance)}</span>
                    ) : s.balance < 0 ? (
                      <span className="badge danger">Xodim qarzdor: {fmt(-s.balance)}</span>
                    ) : s.salary > 0 ? (
                      <span className="badge ok">To'liq berilgan</span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {expenses.length > 0 && (
        <div className="card" style={{ padding: 0, marginTop: 14 }}>
          <h2 style={{ padding: '14px 14px 0' }}>Xarajatlar tarixi</h2>
          <table className="tbl">
            <thead>
              <tr><th>Sana</th><th>Kategoriya</th><th>Izoh</th><th>Kim</th><th>Summa</th></tr>
            </thead>
            <tbody>
              {expenses.slice((expPage - 1) * PAGE_SIZE, expPage * PAGE_SIZE).map((e) => (
                <tr key={e.id}>
                  <td>{new Date(e.createdAt).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td><span className="badge warn">{e.category.name}</span></td>
                  <td>
                    {e.employee ? <b>{e.employee.fullName}</b> : null}
                    {e.employee && e.note ? ' — ' : ''}
                    {e.note}
                  </td>
                  <td style={{ color: 'var(--muted)' }}>{e.createdBy.fullName}</td>
                  <td style={{ fontWeight: 700 }}>{fmt(e.amount)} {e.currency === 'USD' ? '$' : "so'm"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager
            page={expPage}
            pages={Math.max(Math.ceil(expenses.length / PAGE_SIZE), 1)}
            total={expenses.length}
            onChange={setExpPage}
          />
        </div>
      )}

      {modal === 'open' && <OpenModal onDone={() => { setModal(''); load(); }} onClose={() => setModal('')} />}
      {modal === 'close' && <CloseModal onDone={() => { setModal(''); load(); }} onClose={() => setModal('')} />}
      {modal === 'payment' && <PaymentModal onDone={() => { setModal(''); load(); }} onClose={() => setModal('')} />}
      {modal === 'expense' && <ExpenseModal onDone={() => { setModal(''); load(); }} onClose={() => setModal('')} />}
    </>
  );
}

function OpenModal({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [f, setF] = useState({ openingBalanceUzs: 0, openingBalanceUsd: 0 });
  const [err, setErr] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    try { await api.post('/cash/shifts/open', f); onDone(); } catch (e) { setErr(errMsg(e)); }
  }
  return (
    <Modal title="Smena ochish" onClose={onClose} onSubmit={submit} err={err}>
      <div className="row">
        <label className="fld">Boshlang'ich UZS<input className="input" type="number" value={f.openingBalanceUzs} onChange={(e) => setF({ ...f, openingBalanceUzs: +e.target.value })} /></label>
        <label className="fld">Boshlang'ich USD<input className="input" type="number" value={f.openingBalanceUsd} onChange={(e) => setF({ ...f, openingBalanceUsd: +e.target.value })} /></label>
      </div>
    </Modal>
  );
}

function CloseModal({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [f, setF] = useState({ actualUzs: 0, actualUsd: 0 });
  const [err, setErr] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    try { await api.post('/cash/shifts/close', f); onDone(); } catch (e) { setErr(errMsg(e)); }
  }
  return (
    <Modal title="Smena yopish — kassadagi naqdni sanang" onClose={onClose} onSubmit={submit} err={err}>
      <div className="row">
        <label className="fld">Sanalgan UZS<input className="input" type="number" value={f.actualUzs} onChange={(e) => setF({ ...f, actualUzs: +e.target.value })} required /></label>
        <label className="fld">Sanalgan USD<input className="input" type="number" value={f.actualUsd} onChange={(e) => setF({ ...f, actualUsd: +e.target.value })} required /></label>
      </div>
    </Modal>
  );
}

function PaymentModal({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [bookings, setBookings] = useState<any[]>([]);
  const [f, setF] = useState({ bookingId: '', amount: 0, currency: 'UZS', exchangeRate: 12600, method: 'CASH' });
  const [err, setErr] = useState('');
  useEffect(() => {
    api.get('/bookings').then((r) =>
      setBookings(r.data.filter((b: any) => ['BOOKED', 'LIVING', 'CHECKED_OUT'].includes(b.status))),
    );
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/cash/payments', {
        ...f,
        bookingId: f.bookingId || undefined,
        exchangeRate: f.currency === 'USD' ? f.exchangeRate : undefined,
        idempotencyKey: crypto.randomUUID(),
      });
      onDone();
    } catch (e) { setErr(errMsg(e)); }
  }
  return (
    <Modal title="To'lov qabul qilish" onClose={onClose} onSubmit={submit} err={err}>
      <div className="row single">
        <label className="fld">Bron
          <select className="input" value={f.bookingId} onChange={(e) => setF({ ...f, bookingId: e.target.value })}>
            <option value="">Bronsiz to'lov</option>
            {bookings.map((b) => (
              <option key={b.id} value={b.id}>
                {b.room.number} · {b.mainGuest.lastName} {b.mainGuest.firstName} · {Number(b.totalPrice).toLocaleString()} so'm
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        <label className="fld">Summa<input className="input" type="number" min={0.01} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: +e.target.value })} required /></label>
        <label className="fld">Valyuta
          <select className="input" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>
            <option>UZS</option><option>USD</option>
          </select>
        </label>
      </div>
      <div className="row">
        <label className="fld">Usul
          <select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>
            <option value="CASH">Naqd</option><option value="CARD">Karta</option>
            <option value="CLICK">Click</option><option value="PAYME">Payme</option>
          </select>
        </label>
        {f.currency === 'USD' && (
          <label className="fld">Kurs (1$ = so'm)<input className="input" type="number" value={f.exchangeRate} onChange={(e) => setF({ ...f, exchangeRate: +e.target.value })} required /></label>
        )}
      </div>
    </Modal>
  );
}

function ExpenseModal({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [cats, setCats] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [salaries, setSalaries] = useState<any[]>([]);
  const [f, setF] = useState({ categoryId: '', amount: 0, note: '', employeeId: '' });
  const [err, setErr] = useState('');
  useEffect(() => {
    api.get('/cash/expense-categories').then((r) => setCats(r.data));
    api.get('/cash/salaries').then((r) => { setStaff(r.data); setSalaries(r.data); }).catch(() => {});
  }, []);

  const selectedCat = cats.find((c) => c.id === f.categoryId);
  const isSalary = selectedCat?.name?.toLowerCase().includes('maosh');
  const selEmp = salaries.find((s) => s.id === f.employeeId);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/cash/expenses', {
        ...f,
        employeeId: isSalary ? f.employeeId : undefined,
        note: f.note || (isSalary && selEmp ? `Maosh: ${selEmp.fullName}` : f.note),
      });
      onDone();
    } catch (e) { setErr(errMsg(e)); }
  }
  return (
    <Modal title="Xarajat qayd qilish" onClose={onClose} onSubmit={submit} err={err}>
      <div className="row">
        <label className="fld">Kategoriya
          <select className="input" value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })} required>
            <option value="">—</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="fld">Summa (UZS)<input className="input" type="number" min={0.01} value={f.amount} onChange={(e) => setF({ ...f, amount: +e.target.value })} required /></label>
      </div>
      {isSalary && (
        <>
          <div className="row single">
            <label className="fld">Qaysi xodimga
              <select
                className="input"
                value={f.employeeId}
                onChange={(e) => {
                  const emp = salaries.find((s) => s.id === e.target.value);
                  setF({
                    ...f,
                    employeeId: e.target.value,
                    // Qoldiq maosh avtomatik taklif qilinadi
                    amount: emp && emp.balance > 0 ? emp.balance : f.amount,
                  });
                }}
                required
              >
                <option value="">— xodimni tanlang —</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.role}) — maosh {Number(s.salary).toLocaleString('uz-UZ')}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {selEmp && (
            <div style={{ fontSize: 12.5, marginBottom: 8 }}>
              Bu oy berilgan: <b>{Number(selEmp.paidThisMonth).toLocaleString('uz-UZ')}</b> so'm.{' '}
              {f.amount > selEmp.balance && selEmp.salary > 0 ? (
                <span className="badge danger">
                  Ortiqcha — xodim {Number(f.amount - selEmp.balance).toLocaleString('uz-UZ')} so'm qarzdor bo'ladi
                </span>
              ) : f.amount < selEmp.balance ? (
                <span className="badge warn">
                  Kam — mehmonxona {Number(selEmp.balance - f.amount).toLocaleString('uz-UZ')} so'm qarz qoladi
                </span>
              ) : selEmp.salary > 0 ? (
                <span className="badge ok">Maosh to'liq yopiladi</span>
              ) : null}
            </div>
          )}
        </>
      )}
      <div className="row single">
        <label className="fld">Izoh
          <input className="input" value={f.note}
            placeholder={isSalary ? 'masalan: avgust oyligi' : ''}
            onChange={(e) => setF({ ...f, note: e.target.value })}
            required={!isSalary} />
        </label>
      </div>
    </Modal>
  );
}

function Modal({ title, children, onClose, onSubmit, err }: any) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <form onSubmit={onSubmit}>
          {children}
          {err && <div className="error-text">{err}</div>}
          <div className="foot">
            <button type="button" className="btn ghost" onClick={onClose}>Yopish</button>
            <button className="btn brass">Saqlash</button>
          </div>
        </form>
      </div>
    </div>
  );
}
