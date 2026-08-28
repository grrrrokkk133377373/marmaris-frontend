import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FiPlus } from 'react-icons/fi';
import { api, errMsg } from '../api';
import { useAuth } from '../auth';

const fmt = (n: string) => Number(n).toLocaleString('uz-UZ');

export default function Rooms() {
  const { t } = useTranslation();
  const { me } = useAuth();
  const [rooms, setRooms] = useState<any[]>([]);
  const [types, setTypes] = useState<any[]>([]);
  const [showType, setShowType] = useState(false);
  const [showRoom, setShowRoom] = useState(false);
  const canManage = ['OWNER', 'BRANCH_DIRECTOR', 'MANAGER'].includes(me?.role ?? '');

  function load() {
    api.get('/rooms').then((r) => setRooms(r.data));
    api.get('/room-types').then((r) => setTypes(r.data));
  }
  useEffect(load, []);

  async function setStatus(id: string, status: string) {
    try {
      await api.patch(`/rooms/${id}/status`, { status });
      load();
    } catch (e) {
      alert(errMsg(e));
    }
  }

  return (
    <>
      <div className="topbar">
        <h1>{t('rooms')}</h1>
        {canManage && (
          <div className="actions">
            <button className="btn ghost" onClick={() => setShowType(true)}>
              <FiPlus /> Xona turi
            </button>
            <button className="btn brass" onClick={() => setShowRoom(true)}>
              <FiPlus /> Xona
            </button>
          </div>
        )}
      </div>

      <div className="grid cols-3">
        {types.map((tp) => (
          <div className="card" key={tp.id}>
            <h2>{tp.name}</h2>
            <div style={{ color: 'var(--muted)', fontSize: 13, margin: '6px 0 8px' }}>
              {tp.capacity} kishi · {tp._count.rooms} xona
            </div>
            <div style={{ fontWeight: 700 }}>{fmt(tp.dailyPrice)} so'm / kun</div>
            <div style={{ color: 'var(--ink-soft)', fontSize: 13 }}>
              {fmt(tp.hourlyPrice)} so'm / soat (min {tp.minHours} soat)
            </div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, marginTop: 14 }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('room')}</th>
              <th>Qavat</th>
              <th>Turi</th>
              <th>{t('status')}</th>
              {canManage && <th></th>}
            </tr>
          </thead>
          <tbody>
            {rooms.map((r) => (
              <tr key={r.id}>
                <td style={{ fontWeight: 700 }}>{r.number}</td>
                <td>{r.floor}</td>
                <td>{r.roomType.name}</td>
                <td>
                  <span className={`dot ${r.status}`} />
                  {t(r.status.toLowerCase())}
                </td>
                {canManage && (
                  <td>
                    <select
                      className="input"
                      style={{ width: 150, padding: '5px 8px' }}
                      value={r.status}
                      onChange={(e) => setStatus(r.id, e.target.value)}
                    >
                      {['AVAILABLE', 'OCCUPIED', 'DIRTY', 'MAINTENANCE'].map((s) => (
                        <option key={s} value={s}>
                          {t(s.toLowerCase())}
                        </option>
                      ))}
                    </select>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rooms.length === 0 && <div className="empty">Xonalar hali qo'shilmagan</div>}
      </div>

      {showType && <TypeModal onDone={() => { setShowType(false); load(); }} onClose={() => setShowType(false)} />}
      {showRoom && <RoomModal types={types} onDone={() => { setShowRoom(false); load(); }} onClose={() => setShowRoom(false)} />}
    </>
  );
}

function TypeModal({ onDone, onClose }: { onDone: () => void; onClose: () => void }) {
  const [f, setF] = useState({ name: '', capacity: 2, dailyPrice: 0, hourlyPrice: 0, minHours: 3 });
  const [err, setErr] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/room-types', f);
      onDone();
    } catch (e) {
      setErr(errMsg(e));
    }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Yangi xona turi</h2>
        <form onSubmit={submit}>
          <div className="row">
            <label className="fld">Nomi<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
            <label className="fld">Sig'im<input className="input" type="number" min={1} value={f.capacity} onChange={(e) => setF({ ...f, capacity: +e.target.value })} /></label>
          </div>
          <div className="row">
            <label className="fld">Kunlik narx<input className="input" type="number" min={0} value={f.dailyPrice} onChange={(e) => setF({ ...f, dailyPrice: +e.target.value })} required /></label>
            <label className="fld">Soatlik narx<input className="input" type="number" min={0} value={f.hourlyPrice} onChange={(e) => setF({ ...f, hourlyPrice: +e.target.value })} required /></label>
          </div>
          <div className="row single">
            <label className="fld">Minimal soat<input className="input" type="number" min={1} value={f.minHours} onChange={(e) => setF({ ...f, minHours: +e.target.value })} /></label>
          </div>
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

function RoomModal({ types, onDone, onClose }: { types: any[]; onDone: () => void; onClose: () => void }) {
  const [f, setF] = useState({ roomTypeId: '', number: '', floor: 1 });
  const [err, setErr] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/rooms', f);
      onDone();
    } catch (e) {
      setErr(errMsg(e));
    }
  }
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Yangi xona</h2>
        <form onSubmit={submit}>
          <div className="row">
            <label className="fld">Turi
              <select className="input" value={f.roomTypeId} onChange={(e) => setF({ ...f, roomTypeId: e.target.value })} required>
                <option value="">—</option>
                {types.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </label>
            <label className="fld">Raqami<input className="input" value={f.number} onChange={(e) => setF({ ...f, number: e.target.value })} required /></label>
          </div>
          <div className="row single">
            <label className="fld">Qavat<input className="input" type="number" value={f.floor} onChange={(e) => setF({ ...f, floor: +e.target.value })} /></label>
          </div>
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
