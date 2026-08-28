import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth';
import Layout from './Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Chessboard from './pages/Chessboard';
import Bookings from './pages/Bookings';
import Guests from './pages/Guests';
import Rooms from './pages/Rooms';
import Cash from './pages/Cash';
import Reports from './pages/Reports';
import Staff from './pages/Staff';
import Cleaning from './pages/Cleaning';
import Branches from './pages/Branches';
import Settings from './pages/Settings';
import Audit from './pages/Audit';
import Analytics from './pages/Analytics';

export default function App() {
  const { me, loading } = useAuth();
  if (loading) return null;
  if (!me)
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/chessboard" element={<Chessboard />} />
        <Route path="/bookings" element={<Bookings />} />
        <Route path="/guests" element={<Guests />} />
        <Route path="/rooms" element={<Rooms />} />
        <Route path="/cash" element={<Cash />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/staff" element={<Staff />} />
        <Route path="/cleaning" element={<Cleaning />} />
        <Route path="/branches" element={<Branches />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/audit" element={<Audit />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  );
}
