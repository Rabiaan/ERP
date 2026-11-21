import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { RETAIL_BRANCHES, type RetailBranch, type RetailModel } from '../data/retailModel';
import { getRetailModel } from '../data/provider';
import { useAuth } from './AuthContext';

interface RetailContextValue {
  model: RetailModel | null;
  loading: boolean;
  error: string | null;
  branch: RetailBranch | 'all';
  setBranch: (branch: RetailBranch | 'all') => void;
  scopeBranch: RetailBranch | null;
  scopeLabel: string | null;
  visibleBranches: readonly RetailBranch[];
  reload: () => Promise<void>;
  run: (task: () => Promise<unknown>) => Promise<void>;
}

const RetailContext = createContext<RetailContextValue | undefined>(undefined);

function branchFromPermissions(permissions: string[]): RetailBranch | null {
  const scoped = permissions
    .map((permission) => /^retail\.scope\.([a-z]+)$/.exec(permission)?.[1])
    .find((value): value is string => Boolean(value && (RETAIL_BRANCHES as readonly string[]).includes(value))) as RetailBranch | undefined;
  if (scoped) return scoped;
  if (permissions.includes('retail.cashier')) return 'Lahore';
  return null;
}

export function RetailProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const scopeBranch = useMemo(() => branchFromPermissions(auth.workspace?.permissions ?? []), [auth.workspace?.permissions]);
  const [branch, setBranch] = useState<RetailBranch | 'all'>(scopeBranch ?? 'all');
  const [model, setModel] = useState<RetailModel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBranch(scopeBranch ?? 'all');
  }, [scopeBranch]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setModel(await getRetailModel());
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to load retail data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const run = useCallback(async (task: () => Promise<unknown>) => {
    await task();
    await reload();
  }, [reload]);

  const value = useMemo<RetailContextValue>(() => ({
    model,
    loading,
    error,
    branch,
    setBranch,
    scopeBranch,
    scopeLabel: scopeBranch ? `Scope: ${scopeBranch} branch` : null,
    visibleBranches: scopeBranch ? [scopeBranch] : RETAIL_BRANCHES,
    reload,
    run,
  }), [branch, error, loading, model, reload, run, scopeBranch]);

  return <RetailContext.Provider value={value}>{children}</RetailContext.Provider>;
}

export function useRetail(): RetailContextValue {
  const context = useContext(RetailContext);
  if (!context) throw new Error('useRetail must be used within a RetailProvider');
  return context;
}
