import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { authApi, userApi } from '../api';
import { session } from '../api/session';
import { queryClient } from '../config/query';
import { ApiError } from '../api/http';
import type { User } from '../types/domain';

interface AuthContextValue {
  user: User | null;
  login: (data: { email: string; password: string }) => Promise<User>;
  logout: () => void;
  updateUser: (user: User) => void;
}
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const logout = useCallback(() => {
    session.clear();
    setUser(null);
    queryClient.clear();
  }, []);
  useEffect(
    () =>
      session.subscribe(() => {
        setUser(null);
        queryClient.clear();
      }),
    [],
  );
  useEffect(() => {
    if (!user) return;
    const timeout = window.setTimeout(
      logout,
      Math.min(session.expiresAt() - Date.now(), 2147483647),
    );
    let disposed = false;
    const verify = async () => {
      if (!session.token()) return;
      try {
        const fresh = await userApi.me();
        if (!disposed && session.token()) {
          if (fresh.status !== 'ACTIVE') logout();
          else
            setUser((current) =>
              current && JSON.stringify(current) === JSON.stringify(fresh) ? current : fresh,
            );
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) logout();
      }
    };
    window.addEventListener('focus', verify);
    const interval = window.setInterval(verify, 60000);
    return () => {
      disposed = true;
      window.clearTimeout(timeout);
      window.clearInterval(interval);
      window.removeEventListener('focus', verify);
    };
  }, [user, logout]);
  const login = async (data: { email: string; password: string }) => {
    const response = await authApi.login(data);
    if (response.user.status !== 'ACTIVE') throw new ApiError(403, 'Ce compte n’est pas actif.');
    queryClient.clear();
    session.set(response.accessToken, response.expiresIn);
    try {
      const profile = await userApi.me();
      if (profile.status !== 'ACTIVE') throw new ApiError(403, 'Ce compte n’est pas actif.');
      setUser(profile);
      return profile;
    } catch (error) {
      logout();
      throw error;
    }
  };
  return (
    <AuthContext.Provider value={{ user, login, logout, updateUser: setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider manquant.');
  return value;
}
