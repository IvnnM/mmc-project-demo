import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { clearAllData, getSession, setSession as persistSession } from '../data/db';
import { restoreInitialData } from '../data/seed';
import type { Role, Session } from '../types/entities';
import { clearAllDrafts } from '../utils/drafts';
import { authenticate, createSession, withRole } from './authService';
import { canWrite as roleCanWrite } from './roles';

interface AuthContextValue {
  session: Session | null;
  role: Role | null;
  isAuthenticated: boolean;
  canWrite: boolean;
  login: (email: string, password: string) => boolean;
  logout: () => void;
  switchRole: (role: Role) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session | null>(() => getSession());

  const login = useCallback((email: string, password: string) => {
    if (!authenticate(email, password)) return false;

    const nextSession = createSession('SuperAdmin');
    persistSession(nextSession);
    setSessionState(nextSession);
    return true;
  }, []);

  const logout = useCallback(() => {
    clearAllData();
    clearAllDrafts();
    restoreInitialData();
    setSessionState(null);
  }, []);

  const switchRole = useCallback((role: Role) => {
    setSessionState((previous) => {
      if (!previous) return previous;
      const nextSession = withRole(previous, role);
      persistSession(nextSession);
      return nextSession;
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      role: session?.role ?? null,
      isAuthenticated: session !== null,
      canWrite: roleCanWrite(session?.role),
      login,
      logout,
      switchRole,
    }),
    [session, login, logout, switchRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
