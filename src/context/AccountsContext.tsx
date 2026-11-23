import React, { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  accountsProvider,
  accountsScopeFromPermissions,
  buildDashboard,
  type AccountsDashboard,
  type AccountsEnvelope,
  type AccountsModel,
  type AccountsScope,
} from '../data/accountsModel';
import { useAuth } from './AuthContext';

interface AccountsContextValue {
  model: AccountsModel;
  dashboard: AccountsDashboard;
  scope: AccountsScope;
  enabled: boolean;
  reload: () => void;
  run: <T>(task: () => AccountsEnvelope<T>) => T;
}

const AccountsContext = createContext<AccountsContextValue | undefined>(undefined);

export const AccountsProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const [model, setModel] = useState<AccountsModel>(() => accountsProvider.getModel().data);

  const scope = useMemo<AccountsScope>(
    () => accountsScopeFromPermissions(auth.workspace?.permissions ?? []),
    [auth.workspace?.permissions],
  );

  const enabled = useMemo(
    () => (auth.workspace?.modules ?? []).some((module) => module.module_key === 'accounts'),
    [auth.workspace?.modules],
  );

  const reload = useCallback(() => {
    setModel(accountsProvider.getModel().data);
  }, []);

  const run = useCallback(<T,>(task: () => AccountsEnvelope<T>): T => {
    const result = task();
    setModel(accountsProvider.getModel().data);
    return result.data;
  }, []);

  const dashboard = useMemo(() => buildDashboard(model, scope), [model, scope]);

  const value = useMemo<AccountsContextValue>(
    () => ({ model, dashboard, scope, enabled, reload, run }),
    [model, dashboard, scope, enabled, reload, run],
  );

  return <AccountsContext.Provider value={value}>{children}</AccountsContext.Provider>;
};

export function useAccounts(): AccountsContextValue {
  const context = useContext(AccountsContext);
  if (!context) throw new Error('useAccounts must be used inside AccountsProvider.');
  return context;
}
