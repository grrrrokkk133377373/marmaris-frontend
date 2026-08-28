import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { api } from './api';

export interface Me {
  id: string;
  fullName: string;
  phone: string;
  role: string;
  branch: { id: string; name: string } | null;
  grants: string[];
}

interface AuthCtx {
  me: Me | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<void>;
  logout: () => void;
}

const Ctx = createContext<AuthCtx>(null as never);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('token')) {
      setLoading(false);
      return;
    }
    api
      .get<Me>('/auth/me')
      .then((r) => setMe(r.data))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (phone: string, password: string) => {
    const r = await api.post('/auth/login', { phone, password });
    localStorage.setItem('token', r.data.accessToken);
    const meR = await api.get<Me>('/auth/me');
    setMe(meR.data);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('token');
    setMe(null);
    location.href = '/login';
  }, []);

  return <Ctx.Provider value={{ me, loading, login, logout }}>{children}</Ctx.Provider>;
}
