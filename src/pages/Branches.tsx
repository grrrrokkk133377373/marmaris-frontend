import { useEffect, useState, type FormEvent } from 'react';
import { FiPlus, FiSettings } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { api, errMsg } from '../api';

export default function Branches() {
  const [rows, setRows] = useState<any[]>([]);
  const [show, setShow] = useState(false);
  const [edit, setEdit] = useState<any | null>(null);

  function load() {
    api.get('/branches').then((r) => setRows(r.data));
  }
  useEffect(load, []);

  async function toggle(b: any) {
    try {
      await api.patch(`/branches/${b.id}/${b.isActive ? 'deactivate' : 'activate'}`);
      load();
    } catch (e) { alert(errMsg(e)); }
  }

  return (
    <>
      <div className="topbar">
        <h1>Filiallar</h1>
        <button className="btn brass" onClick={() => setShow(true)}>
          <FiPlus /> Yangi filial
        </button>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="tbl">
          <thead>
            <tr><th>Nomi</th><th>Manzil</th><th>Xonalar</th><th>Xodimlar</th><th>Holat</th><th></th></tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <td style={{ fontWeight: 700 }}>{b.name}</td>
                <td style={{ color: 'var(--muted)' }}>{b.address ?? '—'}</td>
                <td>{b._count.rooms}</td>
                <td>{b._count.users}</td>
                <td>{b.isActive ? <span className="badge ok">Faol</span> : <span className="badge danger">Yopiq</span>}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button className="btn ghost sm" onClick={() => setEdit(b)}>Tahrirlash</button>{' '}
                  <Link to={`/settings?branchId=${b.id}`} className="btn ghost sm" style={{ textDecoration: 'none' }}>
                    <FiSettings /> Sozlamalar
                  </Link>{' '}
                  <button className="btn ghost sm" onClick={() => toggle(b)}>
                    {b.isActive ? 'Yopish' : 'Ochish'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card" style={{ marginTop: 14, color: 'var(--ink-soft)', fontSize: 13 }}>
        Filial direktori tayinlash: <b>Xodimlar</b> sahifasida yangi xodim qo'shib, rolini
        BRANCH_DIRECTOR qilib, filialini tanlang.
      </div>

      {(show || edit) && (
        <BranchModal
          branch={edit}
          onClose={() => { setShow(false); setEdit(null); }}
          onDone={() => { setShow(false); setEdit(null); load(); }}
        />
      )}
    </>
  );
}

function BranchModal({ branch, onClose, onDone }: any) {
  const [f, setF] = useState({
    name: branch?.name ?? '',
    address: branch?.address ?? '',
    phone: branch?.phone ?? '',
  });
  const [err, setErr] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    try {
      if (branch) await api.patch(`/branches/${branch.id}`, f);
      else await api.post('/branches', f);
      onDone();
    } catch (e) { setErr(errMsg(e)); }
  }

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{branch ? 'Filialni tahrirlash' : 'Yangi filial'}</h2>
        <form onSubmit={submit}>
          <div className="row single">
            <label className="fld">Nomi<input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>
          </div>
          <div className="row">
            <label className="fld">Manzil<input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
            <label className="fld">Telefon<input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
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
