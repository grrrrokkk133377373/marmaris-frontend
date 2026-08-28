import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FiBell, FiHelpCircle, FiMenu, FiX } from 'react-icons/fi';
import HelpModal from './components/HelpModal';
import {
  FiGrid,
  FiCalendar,
  FiBookOpen,
  FiUsers,
  FiHome,
  FiDollarSign,
  FiBarChart2,
  FiUserCheck,
  FiDroplet,
  FiLogOut,
  FiKey,
  FiMapPin,
  FiSettings,
  FiShield,
  FiTrendingUp,
} from 'react-icons/fi';
import { api, errMsg } from './api';
import { useAuth } from './auth';

const LANGS = ['uz', 'ru', 'en'] as const;

export default function Layout() {
  const { me, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const [notifs, setNotifs] = useState<any[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  // Birinchi kirishda qo'llanma avtomatik ochiladi
  const [showHelp, setShowHelp] = useState(
    () => !localStorage.getItem('helpShown'),
  );
  // Mobil: sidebar ochiq/yopiq
  const [navOpen, setNavOpen] = useState(false);

  // Har 30 soniyada o'qilmagan xabarlarni tekshiramiz
  useEffect(() => {
    if (!me) return;
    const poll = () =>
      api.get('/notifications', { params: { unread: 'true' } }).then((r) => setNotifs(r.data));
    poll();
    const h = setInterval(poll, 30_000);
    return () => clearInterval(h);
  }, [me]);

  async function openNotifs() {
    setShowNotifs((s) => !s);
    if (!showNotifs && notifs.length) {
      // Ochilganda o'qilgan deb belgilaymiz
      await Promise.all(notifs.map((n) => api.patch(`/notifications/${n.id}/read`)));
    }
  }

  if (!me) return null;

  const role = me.role;
  // Bosh direktor operatsion sahifalarni ko'rmaydi — faqat analitika/boshqaruv
  const canBook = ['BRANCH_DIRECTOR', 'MANAGER', 'RECEPTION'].includes(role);
  const canRooms = role !== 'OWNER';
  const canCash =
    ['BRANCH_DIRECTOR', 'CASHIER'].includes(role) ||
    (role === 'MANAGER' && me.grants.includes('CASH_MANAGE'));
  const canReports = ['OWNER', 'BRANCH_DIRECTOR', 'MANAGER'].includes(role);
  const canStaff = ['OWNER', 'BRANCH_DIRECTOR', 'MANAGER'].includes(role);
  const canCleaning = ['BRANCH_DIRECTOR', 'MANAGER', 'CLEANER'].includes(role);

  return (
    <div className="shell">
      {/* Mobil menyu tugmasi */}
      <button className="nav-toggle" onClick={() => setNavOpen((s) => !s)} aria-label="Menyu">
        {navOpen ? <FiX /> : <FiMenu />}
      </button>
      {navOpen && <div className="nav-backdrop" onClick={() => setNavOpen(false)} />}
      <aside className={'sidebar' + (navOpen ? ' open' : '')}>
        <div className="brand">
          Marmaris
          <small>{me.branch?.name ?? 'Barcha filiallar'}</small>
        </div>
        <nav onClick={() => setNavOpen(false)}>
          <NavLink to="/" end>
            <FiGrid /> {t('dashboard')}
          </NavLink>
          {canBook && (
            <NavLink to="/chessboard">
              <FiCalendar /> {t('chessboard')}
            </NavLink>
          )}
          {canBook && (
            <NavLink to="/bookings">
              <FiBookOpen /> {t('bookings')}
            </NavLink>
          )}
          {canBook && (
            <NavLink to="/guests">
              <FiUsers /> {t('guests')}
            </NavLink>
          )}
          {canRooms && (
            <NavLink to="/rooms">
              <FiHome /> {t('rooms')}
            </NavLink>
          )}
          {canCash && (
            <NavLink to="/cash">
              <FiDollarSign /> {t('cash')}
            </NavLink>
          )}
          {canReports && (
            <NavLink to="/reports">
              <FiBarChart2 /> {t('reports')}
            </NavLink>
          )}
          {canStaff && (
            <NavLink to="/staff">
              <FiUserCheck /> {t('staff')}
            </NavLink>
          )}
          {canCleaning && (
            <NavLink to="/cleaning">
              <FiDroplet /> {t('cleaning')}
            </NavLink>
          )}
          {role === 'OWNER' && (
            <NavLink to="/branches">
              <FiMapPin /> {t('branches')}
            </NavLink>
          )}
          {role === 'BRANCH_DIRECTOR' && (
            <NavLink to="/settings">
              <FiSettings /> Sozlamalar
            </NavLink>
          )}
          {['OWNER', 'BRANCH_DIRECTOR'].includes(role) && (
            <NavLink to="/analytics">
              <FiTrendingUp /> Analitika
            </NavLink>
          )}
          {['OWNER', 'BRANCH_DIRECTOR'].includes(role) && (
            <NavLink to="/audit">
              <FiShield /> Audit
            </NavLink>
          )}
        </nav>
        <div className="foot">
          <button
            onClick={openNotifs}
            style={{
              position: 'relative',
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: notifs.length ? 'rgba(176,125,43,0.22)' : 'transparent',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 8,
              color: notifs.length ? '#f0c987' : 'var(--muted)',
              padding: '7px 10px',
              marginBottom: 10,
              fontWeight: 700,
              fontSize: 12.5,
            }}
          >
            <FiBell />
            Xabarlar
            {notifs.length > 0 && (
              <span
                style={{
                  marginLeft: 'auto',
                  background: 'var(--danger)',
                  color: '#fff',
                  borderRadius: 99,
                  padding: '1px 8px',
                  fontSize: 11,
                }}
              >
                {notifs.length}
              </span>
            )}
          </button>
          {showNotifs && (
            <div className="notif-pop">
              <div style={{ fontWeight: 800, marginBottom: 8 }}>Xabarlar</div>
              {notifs.length === 0 && (
                <div style={{ color: 'var(--muted)', fontSize: 13 }}>Yangi xabar yo'q</div>
              )}
              {notifs.map((n) => (
                <div
                  key={n.id}
                  style={{ borderTop: '1px solid var(--line)', padding: '8px 0', fontSize: 12.5 }}
                >
                  <div style={{ fontWeight: 700 }}>{n.title}</div>
                  <div style={{ color: 'var(--ink-soft)' }}>{n.body}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 11, marginTop: 2 }}>
                    {new Date(n.createdAt).toLocaleString('uz-UZ', { dateStyle: 'short', timeStyle: 'short' })}
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="who">{me.fullName}</div>
          <div className="role">{me.role}</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10, alignItems: 'center' }}>
            {LANGS.map((l) => (
              <button
                key={l}
                onClick={() => {
                  i18n.changeLanguage(l);
                  localStorage.setItem('lang', l);
                }}
                style={{
                  background: i18n.language === l ? 'var(--brass)' : 'transparent',
                  color: i18n.language === l ? '#fff' : 'var(--muted)',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 6,
                  padding: '3px 8px',
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                }}
              >
                {l}
              </button>
            ))}
            <button
              onClick={() => setShowHelp(true)}
              title="Qo'llanma — sahifalar nima qiladi"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted)',
                fontSize: 15,
              }}
            >
              <FiHelpCircle />
            </button>
            <button
              onClick={async () => {
                const oldPassword = prompt('Joriy parol:');
                if (!oldPassword) return;
                const newPassword = prompt('Yangi parol (kamida 6 belgi):');
                if (!newPassword) return;
                try {
                  await api.post('/auth/change-password', { oldPassword, newPassword });
                  alert('Parol o‘zgartirildi');
                } catch (e) {
                  alert(errMsg(e));
                }
              }}
              title="Parolni o'zgartirish"
              style={{
                marginLeft: 'auto',
                background: 'transparent',
                border: 'none',
                color: 'var(--muted)',
                fontSize: 15,
              }}
            >
              <FiKey />
            </button>
            <button
              onClick={logout}
              title={t('logout')}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--muted)',
                fontSize: 16,
              }}
            >
              <FiLogOut />
            </button>
          </div>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
      {showHelp && (
        <HelpModal
          role={me.role}
          onClose={() => {
            localStorage.setItem('helpShown', '1');
            setShowHelp(false);
          }}
        />
      )}
    </div>
  );
}
