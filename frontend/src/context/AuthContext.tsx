import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { loginApi, registerApi, type LoginInput, type RegisterInput } from '@/api/auth';
import type { Role } from '@/types';

const STORAGE_KEY = 'barberagil_token';

type JwtPayload = {
  sub?: string;
  tenantId?: string;
  role?: Role;
  clienteId?: string | null;
  email?: string | null;
};

export type LoginOptions = {
  /** Se informado, o token precisa ser deste tenant e role (ex.: cliente agendando nesta loja). */
  expectedTenantId?: string;
  expectedRole?: Role;
};

function decodeJwt(token: string): JwtPayload | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

type AuthContextValue = {
  token: string | null;
  role: Role | null;
  usuarioId: string | null;
  clienteId: string | null;
  tenantId: string | null;
  /** E-mail do usuário logado (JWT), quando disponível. */
  userEmail: string | null;
  login: (dto: LoginInput, opts?: LoginOptions) => Promise<void>;
  register: (dto: RegisterInput) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() =>
    typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null,
  );

  const payload = useMemo(() => (token ? decodeJwt(token) : null), [token]);

  const role = useMemo(() => payload?.role ?? null, [payload]);

  const usuarioId = useMemo(() => {
    if (!payload?.sub) return null;
    return payload.sub;
  }, [payload]);

  const clienteId = useMemo(() => {
    if (!payload?.clienteId) return null;
    return payload.clienteId;
  }, [payload]);

  const tenantId = useMemo(() => payload?.tenantId ?? null, [payload]);

  const userEmail = useMemo(() => {
    const e = payload?.email;
    if (!e || typeof e !== 'string') return null;
    const t = e.trim();
    return t.length ? t : null;
  }, [payload]);

  const persist = useCallback((t: string | null) => {
    setToken(t);
    if (t) localStorage.setItem(STORAGE_KEY, t);
    else localStorage.removeItem(STORAGE_KEY);
  }, []);

  const login = useCallback(async (dto: LoginInput, opts?: LoginOptions) => {
    const { access_token } = await loginApi(dto);
    if (opts?.expectedTenantId) {
      const p = decodeJwt(access_token);
      if (p?.tenantId !== opts.expectedTenantId || p?.role !== opts.expectedRole) {
        throw new Error(
          'Esta conta não é de cliente desta barbearia. Use o e-mail cadastrado nesta loja ou escolha “Primeira vez”.',
        );
      }
    }
    persist(access_token);
  }, [persist]);

  const register = useCallback(async (dto: RegisterInput) => {
    const { access_token } = await registerApi(dto);
    persist(access_token);
  }, [persist]);

  const logout = useCallback(() => persist(null), [persist]);

  const value = useMemo(
    () => ({
      token,
      role,
      usuarioId,
      clienteId,
      tenantId,
      userEmail,
      login,
      register,
      logout,
    }),
    [token, role, usuarioId, clienteId, tenantId, userEmail, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth fora de AuthProvider');
  return ctx;
}
