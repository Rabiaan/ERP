import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ApiError,
  apiRequest,
  errorMessage,
  setActiveRealm,
  setCsrfToken,
} from '../api/client';
import type { ModuleKey, PlatformMe, Realm, SessionData, SessionUser, WorkspaceMe } from '../api/types';
import { getActiveOverride } from './PlatformOverrideContext';

export type AuthStatus =
  | 'booting'
  | 'guest'
  | 'password-change'
  | 'mfa-required'
  | 'mfa-enroll'
  | 'authenticated';

export interface MfaChallenge {
  challenge_token: string;
  enrollment_required: boolean;
  otpauth_uri?: string;
}

export interface AccessInput {
  clientId: string;
  moduleKey: ModuleKey;
  mode: 'inspect' | 'support';
  reason: string;
}

interface AuthContextValue {
  status: AuthStatus;
  realm: Realm;
  user: SessionUser | null;
  platform: PlatformMe | null;
  workspace: WorkspaceMe | null;
  challenge: MfaChallenge | null;
  otpauthUri: string | null;
  error: string | null;
  clearError: () => void;
  login: (input: {
    realm: Realm;
    email: string;
    password: string;
    clientId?: string;
    moduleKey?: ModuleKey;
  }) => Promise<void>;
  verifyMfa: (code: string) => Promise<void>;
  changePassword: (current: string, next: string) => Promise<void>;
  enrollMfa: () => Promise<void>;
  confirmMfa: (code: string) => Promise<void>;
  logout: () => Promise<void>;
  reload: () => Promise<void>;
  enterAccess: (input: AccessInput) => Promise<void>;
  exitAccess: () => Promise<void>;
  can: (permission: string) => boolean;
  canAny: (permissions: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const TEMP_SESSION_KEY = 'lilac-temp-session';

export interface TempSession {
  email: string;
  fullName: string;
  permissions: string[];
  modules: ModuleKey[];
  activeModule: ModuleKey;
  realm: Realm;
}

export function activateTempSession(input: Partial<TempSession> = {}): void {
  if (!__ENABLE_DEV_UI__) return;
  const session: TempSession = {
    email: input.email ?? 'superadmin@lilac.test',
    fullName: input.fullName ?? 'Temporary Super Admin',
    permissions: input.permissions ?? ['*'],
    modules: input.modules ?? ['hr', 'retail', 'school', 'accounts'],
    activeModule: input.activeModule ?? 'accounts',
    realm: input.realm ?? 'tenant',
  };
  window.sessionStorage.setItem(TEMP_SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event('lilac:temp-session'));
}

export function clearTempSession(): void {
  window.sessionStorage.removeItem(TEMP_SESSION_KEY);
  window.dispatchEvent(new Event('lilac:temp-session'));
}

function readTempSession(): TempSession | null {
  if (!__ENABLE_DEV_UI__) return null;
  try {
    const raw = window.sessionStorage.getItem(TEMP_SESSION_KEY);
    return raw ? (JSON.parse(raw) as TempSession) : null;
  } catch {
    return null;
  }
}

function realmFromPath(): Realm | null {
  const path = window.location.pathname;
  if (path.startsWith('/platform')) return 'platform';
  if (path.startsWith('/w/')) return 'tenant';
  return null;
}

function matchesPermission(granted: string[], permission: string): boolean {
  if (granted.includes('*') || granted.includes(permission)) return true;
  const prefix = permission.split('.')[0];
  return Boolean(prefix && granted.includes(`${prefix}.*`));
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AuthStatus>('booting');
  const [realm, setRealm] = useState<Realm>('tenant');
  const [user, setUser] = useState<SessionUser | null>(null);
  const [platform, setPlatform] = useState<PlatformMe | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceMe | null>(null);
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  const [otpauthUri, setOtpauthUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bootId = useRef(0);
  const passwordRef = useRef<string | null>(null);

  const loadContexts = useCallback(async (activeRealm: Realm, nextUser: SessionUser) => {
    setUser(nextUser);
    setRealm(activeRealm);
    setActiveRealm(activeRealm);

    if (nextUser.must_change_password) {
      setStatus('password-change');
      return;
    }

    if (activeRealm === 'platform') {
      setWorkspace(null);
      try {
        const me = await apiRequest<PlatformMe>('/api/platform/me', { realm: 'platform' });
        setPlatform(me);
        if (!me.user.mfa_enabled) {
          setStatus('mfa-enroll');
          return;
        }
        setStatus('authenticated');
      } catch (reason) {
        if (reason instanceof ApiError && reason.status === 403) {
          setStatus('mfa-enroll');
          return;
        }
        throw reason;
      }
      return;
    }

    setPlatform(null);
    const me = await apiRequest<WorkspaceMe>('/api/workspace/me', { realm: 'tenant' });
    setWorkspace(me);
    setStatus('authenticated');
  }, []);

  const settleSession = useCallback(
    async (session: SessionData) => {
      setCsrfToken(session.csrf_token);
      setChallenge(null);
      setError(null);
      await loadContexts(session.user.realm, session.user);
    },
    [loadContexts],
  );

  const reload = useCallback(async () => {
    const id = ++bootId.current;
    setStatus('booting');
    setError(null);
    if ((import.meta.env.DEV || import.meta.env.VITE_MOTION_GALLERY === 'true') && window.location.pathname === '/dev/motion') {
      if (id !== bootId.current) return;
      setUser(null);
      setPlatform(null);
      setWorkspace(null);
      setStatus('guest');
      return;
    }
    try {
      const temp = __ENABLE_DEV_UI__ ? readTempSession() : null;
      if (temp) {
        const activeModule = temp.modules.includes(temp.activeModule) ? temp.activeModule : temp.modules[0] ?? 'accounts';
        const clientNames: Partial<Record<ModuleKey, string>> = {
          accounts: 'Meridian Traders, Islamabad',
          school: 'Beacon Academy, Karachi',
          retail: 'Northwind Retail, Lahore',
        };
        const tempUser: SessionUser = {
          id: 'usr_temp_superadmin',
          email: temp.email,
          full_name: temp.fullName,
          realm: temp.realm,
          status: 'active',
          mfa_enabled: true,
          must_change_password: false,
          client_id: 'cl_temp_meridian',
          active_module: activeModule,
          memberships: temp.modules.map((moduleKey) => ({
            module_key: moduleKey,
            role: 'superadmin',
            permissions_hash: `temp-${moduleKey}`,
          })),
        };
        const tempWorkspace: WorkspaceMe = {
          mode: temp.realm === 'platform' ? 'platform' : 'tenant',
          reason: null,
          accessId: null,
          user: { id: tempUser.id, email: tempUser.email },
          client: {
            id: 'cl_temp_meridian',
            name: clientNames[activeModule] ?? 'Meridian Traders, Islamabad',
            slug: 'temp-superadmin',
            status: 'active',
          },
          modules: temp.modules.map((moduleKey) => ({
            module_key: moduleKey,
            status: 'active',
            name: moduleKey.charAt(0).toUpperCase() + moduleKey.slice(1),
          })),
          activeModule,
          permissions: temp.permissions,
        };
        setUser(tempUser);
        setRealm(temp.realm);
        setActiveRealm(temp.realm);
        setWorkspace(tempWorkspace);
        setPlatform(temp.realm === 'platform'
          ? {
              user: {
                id: tempUser.id,
                email: tempUser.email,
                full_name: tempUser.full_name,
                mfa_enabled: true,
                must_change_password: false,
                last_login_at: null,
              },
              permissions: temp.permissions,
            }
          : null);
        setStatus('authenticated');
        return;
      }
      const pathRealm = realmFromPath();
      const realms: Realm[] = pathRealm === 'tenant'
        ? ['tenant', 'platform']
        : pathRealm
          ? [pathRealm]
          : ['platform', 'tenant'];
      for (const candidate of realms) {
        try {
          const result = await apiRequest<{ user: SessionUser }>(`/api/auth/${candidate}/me`, {
            realm: candidate,
            skipRefresh: true,
          });
          if (id !== bootId.current) return;
          setActiveRealm(candidate);
          if (candidate === 'platform' && pathRealm === 'tenant') {
            setUser(result.user);
            setRealm('platform');
            setPlatform(null);
            const me = await apiRequest<WorkspaceMe>('/api/workspace/me', {
              realm: 'platform',
              skipRefresh: true,
            });
            if (id !== bootId.current) return;
            setWorkspace(me);
            setStatus('authenticated');
            return;
          }
          await loadContexts(candidate, result.user);
          return;
        } catch (reason) {
          if (!(reason instanceof ApiError && reason.status === 401)) throw reason;
        }
      }
      if (id !== bootId.current) return;
      setUser(null);
      setPlatform(null);
      setWorkspace(null);
      setStatus('guest');
    } catch (reason) {
      if (id !== bootId.current) return;
      setError(errorMessage(reason));
      setStatus('guest');
    }
  }, [loadContexts]);

  useEffect(() => {
    void reload();
    const onUnauthenticated = () => {
      setUser(null);
      setWorkspace(null);
      setPlatform(null);
      setStatus('guest');
    };
    const onTempSession = () => void reload();
    window.addEventListener('lilac:unauthenticated', onUnauthenticated);
    window.addEventListener('lilac:temp-session', onTempSession);
    return () => {
      window.removeEventListener('lilac:unauthenticated', onUnauthenticated);
      window.removeEventListener('lilac:temp-session', onTempSession);
    };
  }, [reload]);

  const login = useCallback<AuthContextValue['login']>(
    async (input) => {
      setError(null);
      setActiveRealm(input.realm);
      setRealm(input.realm);
      passwordRef.current = input.password;
      try {
        const session = await apiRequest<SessionData>(`/api/auth/${input.realm}/login`, {
          method: 'POST',
          realm: input.realm,
          skipCsrf: true,
          skipRefresh: true,
          body: {
            email: input.email,
            password: input.password,
            ...(input.clientId ? { client_id: input.clientId } : {}),
            ...(input.moduleKey ? { module_key: input.moduleKey } : {}),
          },
        });
        await settleSession(session);
      } catch (reason) {
        if (reason instanceof ApiError && reason.code === 'MFA_REQUIRED') {
          const details = (reason.details ?? {}) as Partial<MfaChallenge>;
          setChallenge({
            challenge_token: String(details.challenge_token ?? ''),
            enrollment_required: Boolean(details.enrollment_required),
            otpauth_uri: details.otpauth_uri,
          });
          setStatus('mfa-required');
          setError(null);
          return;
        }
        passwordRef.current = null;
        setError(errorMessage(reason));
        throw reason;
      }
    },
    [settleSession],
  );

  const verifyMfa = useCallback<AuthContextValue['verifyMfa']>(
    async (code) => {
      if (!challenge?.challenge_token) throw new Error('No MFA challenge is active.');
      setError(null);
      try {
        const session = await apiRequest<SessionData>(`/api/auth/${realm}/mfa/verify`, {
          method: 'POST',
          realm,
          skipRefresh: true,
          body: { challenge_token: challenge.challenge_token, code },
        });
        await settleSession(session);
      } catch (reason) {
        setError(errorMessage(reason));
        throw reason;
      }
    },
    [challenge, realm, settleSession],
  );

  const changePassword = useCallback<AuthContextValue['changePassword']>(
    async (current, next) => {
      setError(null);
      try {
        await apiRequest(`/api/auth/${realm}/password/change`, {
          method: 'POST',
          realm,
          body: { current_password: current, new_password: next },
        });
        passwordRef.current = next;
        await reload();
      } catch (reason) {
        setError(errorMessage(reason));
        throw reason;
      }
    },
    [realm, reload],
  );

  const enrollMfa = useCallback(async () => {
    setError(null);
    try {
      const result = await apiRequest<{ otpauth_uri: string }>('/api/auth/platform/mfa/enroll', {
        method: 'POST',
        realm: 'platform',
      });
      setOtpauthUri(result.otpauth_uri);
    } catch (reason) {
      setError(errorMessage(reason));
      throw reason;
    }
  }, []);

  const confirmMfa = useCallback<AuthContextValue['confirmMfa']>(
    async (code) => {
      setError(null);
      try {
        await apiRequest('/api/auth/platform/mfa/confirm', {
          method: 'POST',
          realm: 'platform',
          body: { code },
        });
        await reload();
      } catch (reason) {
        setError(errorMessage(reason));
        throw reason;
      }
    },
    [reload],
  );

  const logout = useCallback<AuthContextValue['logout']>(async () => {
    const active = realm;
    try {
      if (status !== 'guest' && status !== 'booting') {
        await apiRequest(`/api/auth/${active}/logout`, {
          method: 'POST',
          realm: active,
          skipRefresh: true,
        });
      }
    } catch {
      setError(null);
    }
    setCsrfToken(null);
    if (__ENABLE_DEV_UI__) clearTempSession();
    passwordRef.current = null;
    setUser(null);
    setPlatform(null);
    setWorkspace(null);
    setChallenge(null);
    setOtpauthUri(null);
    setStatus('guest');
  }, [realm, status]);

  const enterAccess = useCallback<AuthContextValue['enterAccess']>(async (input) => {
    setError(null);
    await apiRequest('/api/platform/access/enter', {
      method: 'POST',
      realm: 'platform',
      body: {
        client_id: input.clientId,
        module_key: input.moduleKey,
        mode: input.mode,
        reason: input.reason,
      },
    });
    const me = await apiRequest<WorkspaceMe>('/api/workspace/me', {
      realm: 'platform',
      skipRefresh: true,
    });
    setWorkspace(me);
  }, []);

  const exitAccess = useCallback<AuthContextValue['exitAccess']>(async () => {
    if (workspace?.accessId) {
      try {
        await apiRequest('/api/platform/access/exit', {
          method: 'POST',
          realm: 'platform',
          body: { access_id: workspace.accessId },
        });
      } catch {
        setError(null);
      }
    }
    setWorkspace(null);
  }, [workspace?.accessId]);

  const permissions = useMemo(() => {
    if (workspace?.mode === 'platform') return ['*'];
    if (workspace || realm === 'tenant') return workspace?.permissions ?? [];
    return platform?.permissions ?? [];
  }, [platform?.permissions, realm, workspace]);

  const can = useCallback(
    (permission: string) =>
      getActiveOverride()?.mode === 'support' || matchesPermission(permissions, permission),
    [permissions],
  );
  const canAny = useCallback(
    (items: string[]) =>
      getActiveOverride()?.mode === 'support' ||
      items.some((item) => matchesPermission(permissions, item)),
    [permissions],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      realm,
      user,
      platform,
      workspace,
      challenge,
      otpauthUri,
      error,
      clearError: () => setError(null),
      login,
      verifyMfa,
      changePassword,
      enrollMfa,
      confirmMfa,
      logout,
      reload,
      enterAccess,
      exitAccess,
      can,
      canAny,
    }),
    [
      status,
      realm,
      user,
      platform,
      workspace,
      challenge,
      otpauthUri,
      error,
      login,
      verifyMfa,
      changePassword,
      enrollMfa,
      confirmMfa,
      logout,
      reload,
      enterAccess,
      exitAccess,
      can,
      canAny,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
