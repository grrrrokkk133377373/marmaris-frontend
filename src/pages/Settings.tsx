import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FiSave } from 'react-icons/fi';
import { api, errMsg } from '../api';
import { useAuth } from '../auth';

export default function Settings() {
  const { me } = useAuth();
  const [params] = useSearchParams();
  // OWNER ?branchId bilan keladi, direktor o'z filialini ko'radi
  const branchId = params.get('branchId') ?? me?.branch?.id;
  const [f, setF] = useState({
    checkInTime: '14:00',
    checkOutTime: '12:00',
    managerDiscountLimit: 0,
    usdRateMode: 'MANUAL',
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!branchId) return;
    api.get(`/branches/${branchId}/settings`).then((r) =>
      setF({
        checkInTime: r.data.checkInTime,
        checkOutTime: r.data.checkOutTime,
        managerDiscountLimit: Number(r.data.managerDiscountLimit),
        usdRateMode: r.data.usdRateMode,
      }),
    );
  }, [branchId]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr(''); setMsg('');
    try {
      await api.patch(`/branches/${branchId}/settings`, {
        ...f,
        managerDiscountLimit: Number(f.managerDiscountLimit),
      });
      setMsg('Saqlandi');
    } catch (e) { setErr(errMsg(e)); }
  }

  if (!branchId) return <div className="card empty">Filial aniqlanmadi</div>;

  return (
    <>
      <div className="topbar"><h1>Filial sozlamalari</h1></div>
      <div className="card" style={{ maxWidth: 560 }}>
        <form onSubmit={submit} style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <label className="fld">
              Standart check-in vaqti
              <input className="input" type="time" value={f.checkInTime}
                onChange={(e) => setF({ ...f, checkInTime: e.target.value })} />
            </label>
            <label className="fld">
              Standart check-out vaqti
              <input className="input" type="time" value={f.checkOutTime}
                onChange={(e) => setF({ ...f, checkOutTime: e.target.value })} />
            </label>
          </div>
          <label className="fld">
            Manager chegirma limiti (so'm)
            <input className="input" type="number" min={0} value={f.managerDiscountLimit}
              onChange={(e) => setF({ ...f, managerDiscountLimit: +e.target.value })} />
          </label>
          <label className="fld">
            USD kursi kiritish usuli
            <select className="input" value={f.usdRateMode}
              onChange={(e) => setF({ ...f, usdRateMode: e.target.value })}>
              <option value="MANUAL">Qo'lda (kassir/manager kiritadi)</option>
              <option value="AUTO">Avtomatik (MB kursi)</option>
            </select>
          </label>
          {msg && <div style={{ color: 'var(--ok)', fontWeight: 700 }}>{msg}</div>}
          {err && <div className="error-text">{err}</div>}
          <button className="btn brass" style={{ justifySelf: 'start' }}>
            <FiSave /> Saqlash
          </button>
        </form>
      </div>
      <div className="card" style={{ maxWidth: 560, marginTop: 14, fontSize: 13, color: 'var(--ink-soft)' }}>
        Kech check-out: mehmon check-out vaqtidan 30 daqiqadan ko'p kechiksa, har boshlangan
        soat uchun soatlik tarif avtomatik qo'shiladi.
      </div>
    </>
  );
}
