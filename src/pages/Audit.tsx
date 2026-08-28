import { useEffect, useState } from 'react';
import { FiShield } from 'react-icons/fi';
import { api } from '../api';
import Pager from '../components/Pager';

const ACTION_UZ: Record<string, string> = {
  'booking.create': 'Bron yaratildi',
  'booking.checkIn': 'Check-in',
  'booking.checkOut': 'Check-out',
  'booking.cancel': 'Bron bekor qilindi',
  'booking.noShow': 'No-show',
  'booking.extend': 'Bron uzaytirildi',
  'booking.roomChange': 'Xona almashtirildi',
  'payment.create': "To'lov",
  'expense.create': 'Xarajat',
  'shift.open': 'Smena ochildi',
  'shift.close': 'Smena yopildi',
  'grant.give': 'Ruxsat berildi',
  'grant.revoke': 'Ruxsat olindi',
  'guest.blacklist': "Qora ro'yxatga olindi",
  'guest.unblacklist': "Qora ro'yxatdan chiqarildi",
  'user.create': 'Xodim yaratildi',
  'user.update': "Xodim o'zgartirildi",
  'roomType.create': 'Xona turi yaratildi',
  'roomType.update': "Narx/tur o'zgartirildi",
  'room.create': 'Xona yaratildi',
  'room.statusChange': "Xona holati o'zgardi",
  'branch.create': 'Filial ochildi',
  'branch.update': "Filial o'zgartirildi",
  'settings.update': "Sozlamalar o'zgartirildi",
  'cleaning.done': 'Xona tozalandi',
};

export default function Audit() {
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [action, setAction] = useState('');

  useEffect(() => {
    api
      .get('/audit', { params: { page, ...(action ? { action } : {}) } })
      .then((r) => {
        setRows(r.data.items);
        setPages(r.data.pages);
        setTotal(r.data.total);
      });
  }, [page, action]);
  useEffect(() => setPage(1), [action]);

  return (
    <>
      <div className="topbar">
        <h1>
          <FiShield style={{ verticalAlign: -3 }} /> Audit jurnali
        </h1>
        <select className="input" style={{ width: 220 }} value={action} onChange={(e) => setAction(e.target.value)}>
          <option value="">Barcha amallar</option>
          {Object.entries(ACTION_UZ).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="tbl">
          <thead>
            <tr><th>Vaqt</th><th>Kim</th><th>Amal</th><th>Tafsilot</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {new Date(r.createdAt).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' })}
                </td>
                <td>
                  {r.user?.fullName ?? '—'}
                  <div style={{ color: 'var(--muted)', fontSize: 11 }}>{r.user?.role}</div>
                </td>
                <td><span className="badge brass">{ACTION_UZ[r.action] ?? r.action}</span></td>
                <td style={{ fontSize: 12, color: 'var(--ink-soft)', maxWidth: 420, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {r.newValue ? JSON.stringify(r.newValue) : ''}
                  {r.oldValue ? ' ⟵ ' + JSON.stringify(r.oldValue) : ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty">Yozuvlar yo'q</div>}
        <Pager page={page} pages={pages} total={total} onChange={setPage} />
      </div>
    </>
  );
}
