import { useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FiPlus, FiKey } from 'react-icons/fi';
import { api, errMsg } from '../api';
import { useAuth } from '../auth';

const ROLE_BADGE: Record<string, string> = {
  OWNER: 'brass', BRANCH_DIRECTOR: 'brass', MANAGER: 'info',
  RECEPTION: 'ok', CASHIER: 'warn', CLEANER: 'neutral',
};

export default function Staff() {
  const { t } = useTranslation();
  const { me } = useAuth();
  const [rows, setRows] = useState<any[]>([]);
  const [show, setShow] = useState(false);
  const canGrant = ['OWNER', 'BRANCH_DIRECTOR'].includes(me?.role ?? '');

  function load() {
    api.get('/users').then((r) => setRows(r.data));
  }
  useEffect(load, []);

  // Backend bilan bir xil qoida: kim kimni boshqara oladi
  const MANAGEABLE: Record<string, string[]> = {
    OWNER: ['BRANCH_DIRECTOR'],
    BRANCH_DIRECTOR: ['MANAGER', 'RECEPTION', 'CASHIER', 'CLEANER'],
    MANAGER: ['RECEPTION', 'CASHIER', 'CLEANER'],
  };
  const canManage = (u: any) =>
    u.id !== me?.id && (MANAGEABLE[me?.role ?? ''] ?? []).includes(u.role);

  async function toggleActive(u: any) {
    try {
      await api.patch(`/users/${u.id}`, { isActive: !u.isActive });
      load();
    } catch (e) { alert(errMsg(e)); }
  }

  async function grant(u: any) {
    try {
      await api.post(`/users/${u.id}/grants`, { permission: 'CASH_MANAGE' });
      alert('Kassa huquqi berildi');
    } catch (e) { alert(errMsg(e)); }
  }

  return (
    <>
      <div className="topbar">
        <h1>{t('staff')}</h1>
        <button className="btn brass" onClick={() => setShow(true)}>
          <FiPlus /> {me?.role === 'OWNER' ? 'Direktor tayinlash' : "Xodim qo'shish"}
        </button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="tbl">
          <thead>
            <tr><th>Ism</th><th>{t('phone')}</th><th>Rol</th><th>Oylik maosh</th><th>{t('status')}</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={u.id}>
                <td style={{ fontWeight: 600 }}>
                  {u.fullName}
                  {u.branch?.name && (
                    <div style={{ color: 'var(--muted)', fontSize: 11.5 }}>{u.branch.name}</div>
                  )}
                </td>
                <td>{u.phone}</td>
                <td><span className={`badge ${ROLE_BADGE[u.role]}`}>{u.role}</span></td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {Number(u.salary) > 0 ? (
                    <b>{Number(u.salary).toLocaleString('uz-UZ')} so'm</b>
                  ) : (
                    <span style={{ color: 'var(--muted)' }}>belgilanmagan</span>
                  )}{' '}
                  {canManage(u) && (
                    <button
                      className="btn ghost sm"
                      title="Oylik maoshni belgilash"
                      onClick={async () => {
                        const v = prompt(
                          `${u.fullName} uchun oylik maosh (so'm):`,
                          String(Number(u.salary) || ''),
                        );
                        if (v === null) return;
                        try {
                          await api.patch(`/users/${u.id}`, { salary: Number(v) || 0 });
                          load();
                        } catch (e) { alert(errMsg(e)); }
                      }}
                    >
                      ✎
                    </button>
                  )}
                </td>
                <td>{u.isActive ? <span className="badge ok">Faol</span> : <span className="badge danger">Bloklangan</span>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {canManage(u) && (
                    <button className="btn ghost sm" onClick={() => toggleActive(u)}>
                      {u.isActive ? 'Bloklash' : 'Faollashtirish'}
                    </button>
                  )}{' '}
                  {canGrant && u.role === 'MANAGER' && (
                    <button className="btn ghost sm" onClick={() => grant(u)} title="Kassa huquqi berish">
                      <FiKey /> Kassa
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {show && <NewStaffModal me={me} onDone={() => { setShow(false); load(); }} onClose={() => setShow(false)} />}
    </>
  );
}

function NewStaffModal({ me, onDone, onClose }: any) {
  // OWNER faqat filial direktorlarini yaratadi — qolganlarini filial o'zi
  const rolesByActor: Record<string, string[]> = {
    OWNER: ['BRANCH_DIRECTOR'],
    BRANCH_DIRECTOR: ['MANAGER', 'RECEPTION', 'CASHIER', 'CLEANER'],
    MANAGER: ['RECEPTION', 'CASHIER', 'CLEANER'],
  };
  const roles = rolesByActor[me?.role] ?? [];
  const [branches, setBranches] = useState<any[]>([]);
  const [f, setF] = useState({ fullName: '', phone: '+998', password: '', role: roles[0] ?? '', branchId: '' });
  const [err, setErr] = useState('');

  useEffect(() => {
    if (me?.role === 'OWNER') api.get('/branches').then((r) => setBranches(r.data));
  }, [me]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      await api.post('/users', { ...f, branchId: f.branchId || undefined });
      onDone();
    } catch (e) { setErr(errMsg(e)); }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>Yangi xodim</h2>
        <form onSubmit={submit}>
          <div className="row">
            <label className="fld">F.I.O<input className="input" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} required /></label>
            <label className="fld">Telefon<input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required /></label>
          </div>
          <div className="row">
            <label className="fld">Parol<input className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={6} /></label>
            <label className="fld">Rol
              <select className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
                {roles.map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
          </div>
          {me?.role === 'OWNER' && (
            <div className="row single">
              <label className="fld">Filial
                <select className="input" value={f.branchId} onChange={(e) => setF({ ...f, branchId: e.target.value })} required>
                  <option value="">—</option>
                  {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
            </div>
          )}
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
