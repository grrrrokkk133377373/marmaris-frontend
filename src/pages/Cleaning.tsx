import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiCheck, FiDroplet } from 'react-icons/fi';
import { api, errMsg } from '../api';

export default function Cleaning() {
  const { t } = useTranslation();
  const [pending, setPending] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);

  function load() {
    api.get('/cleaning/tasks', { params: { status: 'PENDING' } }).then((r) => setPending(r.data));
    api.get('/cleaning/history').then((r) => setHistory(r.data)).catch(() => {});
  }
  useEffect(load, []);

  async function done(id: string) {
    try {
      await api.post(`/cleaning/tasks/${id}/done`);
      load();
    } catch (e) { alert(errMsg(e)); }
  }

  return (
    <>
      <div className="topbar">
        <h1>
          <FiDroplet style={{ verticalAlign: -3, color: 'var(--warn)' }} /> {t('cleaning')}
        </h1>
      </div>

      <div className="grid cols-3">
        {pending.map((task) => (
          <div className="card" key={task.id} style={{ borderLeft: '4px solid var(--warn)' }}>
            <h2 style={{ fontSize: 28 }}>{task.room.number}</h2>
            <div style={{ color: 'var(--muted)', margin: '4px 0 14px' }}>
              {task.room.floor}-qavat · {new Date(task.createdAt).toLocaleTimeString('uz-UZ', { hour: '2-digit', minute: '2-digit' })} dan beri
            </div>
            <button className="btn brass" style={{ width: '100%', justifyContent: 'center' }} onClick={() => done(task.id)}>
              <FiCheck /> Tozaladim
            </button>
          </div>
        ))}
      </div>
      {pending.length === 0 && <div className="card empty">Tozalash kutayotgan xonalar yo'q 🎉</div>}

      {history.length > 0 && (
        <div className="card" style={{ padding: 0, marginTop: 14 }}>
          <table className="tbl">
            <thead>
              <tr><th>{t('room')}</th><th>Tozalangan vaqt</th><th>Kim</th></tr>
            </thead>
            <tbody>
              {history.slice(0, 30).map((h) => (
                <tr key={h.id}>
                  <td style={{ fontWeight: 700 }}>{h.room.number}</td>
                  <td>{new Date(h.cleanedAt).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' })}</td>
                  <td>{h.cleanedBy?.fullName}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
