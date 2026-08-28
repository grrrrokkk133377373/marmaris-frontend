import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FiSearch, FiSlash, FiCheckCircle, FiCamera, FiFileText } from 'react-icons/fi';
import { API_URL, api, errMsg } from '../api';
import { useAuth } from '../auth';
import Pager from '../components/Pager';

export default function Guests() {
  const { t } = useTranslation();
  const { me } = useAuth();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const canBlacklist = ['OWNER', 'BRANCH_DIRECTOR', 'MANAGER'].includes(me?.role ?? '');
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploadGuestId, setUploadGuestId] = useState<string | null>(null);

  async function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !uploadGuestId) return;
    const fd = new FormData();
    fd.append('file', f);
    try {
      await api.post(`/guests/${uploadGuestId}/doc-scan`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      load();
    } catch (err) {
      alert(errMsg(err));
    }
  }

  function load() {
    api.get('/guests', { params: { q, page, limit: 15 } }).then((r) => {
      setRows(r.data.items);
      setPages(r.data.pages);
      setTotal(r.data.total);
    });
  }
  useEffect(() => {
    const h = setTimeout(load, 250);
    return () => clearTimeout(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, page]);
  useEffect(() => setPage(1), [q]);

  async function toggleBlacklist(g: any) {
    try {
      if (g.isBlacklisted) {
        await api.delete(`/guests/${g.id}/blacklist`);
      } else {
        const reason = prompt('Qora ro‘yxatga olish sababi:');
        if (!reason) return;
        await api.post(`/guests/${g.id}/blacklist`, { reason });
      }
      load();
    } catch (e) {
      alert(errMsg(e));
    }
  }

  return (
    <>
      <div className="topbar">
        <h1>{t('guests')}</h1>
        <div className="actions" style={{ position: 'relative' }}>
          <FiSearch style={{ position: 'absolute', left: 11, top: 11, color: 'var(--muted)' }} />
          <input
            className="input"
            style={{ paddingLeft: 32, width: 280 }}
            placeholder="Ism, telefon yoki hujjat..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('guest')}</th>
              <th>{t('phone')}</th>
              <th>Hujjat</th>
              <th>Skan</th>
              <th>Avto</th>
              <th>{t('status')}</th>
              {canBlacklist && <th></th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((g) => (
              <tr key={g.id}>
                <td style={{ fontWeight: 600 }}>
                  {g.lastName} {g.firstName} {g.middleName ?? ''}
                </td>
                <td>{g.phone}</td>
                <td>{g.docNumber}</td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  {g.docScanUrl && (
                    <a
                      href={API_URL + g.docScanUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Skanni ko'rish"
                      style={{ color: 'var(--brass-dark)', marginRight: 8 }}
                    >
                      <FiFileText style={{ verticalAlign: -2 }} />
                    </a>
                  )}
                  <button
                    className="btn ghost sm"
                    title="Hujjat skanini yuklash"
                    onClick={() => {
                      setUploadGuestId(g.id);
                      fileRef.current?.click();
                    }}
                  >
                    <FiCamera />
                  </button>
                </td>
                <td style={{ color: 'var(--muted)' }}>
                  {g.carPlate ? `${g.carPlate} · ${g.carModel ?? ''} ${g.carColor ?? ''}` : '—'}
                </td>
                <td>
                  {g.isBlacklisted ? (
                    <span className="badge danger" title={g.blacklistReason}>
                      <FiSlash /> Qora ro'yxat
                    </span>
                  ) : (
                    <span className="badge ok">
                      <FiCheckCircle /> OK
                    </span>
                  )}
                </td>
                {canBlacklist && (
                  <td>
                    <button className="btn ghost sm" onClick={() => toggleBlacklist(g)}>
                      {g.isBlacklisted ? 'Chiqarish' : 'Qora ro‘yxat'}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty">Mehmonlar topilmadi</div>}
        <Pager page={page} pages={pages} total={total} onChange={setPage} />
      </div>
      <input
        ref={fileRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,.pdf"
        style={{ display: 'none' }}
        onChange={onFilePicked}
      />
    </>
  );
}
