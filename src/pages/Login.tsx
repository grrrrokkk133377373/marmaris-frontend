import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { FiPhone, FiLock } from 'react-icons/fi';
import { useAuth } from '../auth';
import { errMsg } from '../api';

export default function Login() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const [phone, setPhone] = useState('+998');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await login(phone, password);
      location.href = '/';
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <h1>Marmaris</h1>
        <div className="tag">Mexmonxona boshqaruv tizimi</div>
        <form onSubmit={submit}>
          <label className="fld">
            <span>
              <FiPhone style={{ verticalAlign: -2 }} /> {t('phone')}
            </span>
            <input
              className="input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoFocus
            />
          </label>
          <label className="fld">
            <span>
              <FiLock style={{ verticalAlign: -2 }} /> {t('password')}
            </span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {err && <div className="error-text">{err}</div>}
          <button className="btn brass" disabled={busy} style={{ justifyContent: 'center' }}>
            {t('login')}
          </button>
        </form>
      </div>
    </div>
  );
}
