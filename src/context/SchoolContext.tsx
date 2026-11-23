import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  schoolProvider,
  schoolScopeFromPermissions,
  type AttendanceSaveResult,
  type FeeGenerationPreview,
  type FeeGenerationSummary,
  type FeeTerm,
  type PaymentReceiptData,
  type SchoolAdmission,
  type SchoolDashboard,
  type SchoolEnvelope,
  type LooseRow,
  type SchoolModel,
  type SchoolResourceKey,
  type SchoolScope,
  type SchoolStudent,
  type AdmissionStage,
} from '../data/provider';
import { useAuth } from './AuthContext';

interface SchoolContextValue {
  model: SchoolModel | null;
  dashboard: SchoolDashboard | null;
  scope: SchoolScope;
  enabled: boolean;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  reset: () => Promise<void>;
  previewClassInvoices: (classId: string, term: FeeTerm) => Promise<FeeGenerationPreview>;
  generateClassInvoices: (
    classId: string,
    term: FeeTerm,
    onProgress?: (done: number, total: number) => void,
  ) => Promise<FeeGenerationSummary>;
  recordPayment: (input: { invoiceId: string; amount: number; method: string; reference: string }) => Promise<PaymentReceiptData>;
  moveAdmissionStage: (admissionId: string, stage: AdmissionStage) => Promise<SchoolAdmission>;
  enrollApplicant: (admissionId: string) => Promise<SchoolStudent>;
  saveAttendance: (input: { classId: string; date: string; values: Array<{ studentId: string; status: 'present' | 'absent' | 'late' }> }) => Promise<AttendanceSaveResult>;
  undoAttendance: (values: Array<{ studentId: string; status: 'present' | 'absent' | 'late' }>, date: string) => Promise<void>;
  createStudent: (input: { name: string; className: string; guardianName: string }) => Promise<SchoolStudent>;
  createResource: (resource: SchoolResourceKey, input: Record<string, unknown>) => Promise<LooseRow>;
  updateResource: (resource: SchoolResourceKey, id: string, input: Record<string, unknown>) => Promise<LooseRow>;
}

const SchoolContext = createContext<SchoolContextValue | undefined>(undefined);

function wait(ms = 80): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function unwrap<T>(result: SchoolEnvelope<T>): T {
  return result.data;
}

function describeError(error: unknown): string {
  if (error instanceof Error && 'requestId' in error) {
    const requestId = String((error as Error & { requestId: string }).requestId);
    return `${error.message} (request id: ${requestId})`;
  }
  return error instanceof Error ? error.message : 'Unexpected school data error.';
}

export const SchoolProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const auth = useAuth();
  const [model, setModel] = useState<SchoolModel | null>(null);
  const [dashboard, setDashboard] = useState<SchoolDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const scope = useMemo<SchoolScope>(
    () => schoolScopeFromPermissions(auth.workspace?.permissions ?? []),
    [auth.workspace?.permissions],
  );

  const enabled = useMemo(
    () => (auth.workspace?.modules ?? []).some((module) => module.module_key === 'school'),
    [auth.workspace?.modules],
  );

  const refresh = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const [modelResult, dashboardResult] = await Promise.all([
        Promise.resolve(schoolProvider.getModel()),
        Promise.resolve(schoolProvider.getDashboard(scope)),
      ]);
      setModel(unwrap(modelResult));
      setDashboard(unwrap(dashboardResult));
      setError(null);
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    let active = true;
    void (async () => {
      await wait();
      if (active) await refresh();
    })();
    return () => {
      active = false;
    };
  }, [refresh]);

  const mutate = useCallback(async <T,>(work: () => SchoolEnvelope<T> | Promise<SchoolEnvelope<T>>): Promise<T> => {
    setLoading(true);
    try {
      await wait();
      const result = unwrap(await work());
      await refresh(false);
      return result;
    } catch (caught) {
      const message = describeError(caught);
      setError(message);
      throw new Error(message);
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  const value = useMemo<SchoolContextValue>(() => ({
    model,
    dashboard,
    scope,
    enabled,
    loading,
    error,
    reload: () => refresh(),
    reset: () => mutate(() => schoolProvider.reset()).then(() => undefined),
    previewClassInvoices: (classId, term) =>
      mutate(() => schoolProvider.previewClassInvoices(classId, term, scope)),
    generateClassInvoices: (classId, term, onProgress) =>
      mutate(() => schoolProvider.generateClassInvoices(classId, term, scope, onProgress)),
    recordPayment: (input) => mutate(() => schoolProvider.recordPayment(input, scope)),
    moveAdmissionStage: (admissionId, stage) => mutate(() => schoolProvider.moveAdmissionStage(admissionId, stage, scope)),
    enrollApplicant: (admissionId) => mutate(() => schoolProvider.enrollApplicant(admissionId, scope)),
    saveAttendance: (input) => mutate(() => schoolProvider.saveAttendance(input, scope)),
    undoAttendance: (values, date) => mutate(() => schoolProvider.undoAttendance(values, date, scope)).then(() => undefined),
    createStudent: (input) => mutate(() => schoolProvider.createStudent(input, scope)),
    createResource: (resource, input) => mutate(() => schoolProvider.createSchoolResource(resource, input, scope)),
    updateResource: (resource, id, input) => mutate(() => schoolProvider.updateSchoolResource(resource, id, input, scope)),
  }), [model, dashboard, scope, enabled, loading, error, refresh, mutate]);

  return <SchoolContext.Provider value={value}>{children}</SchoolContext.Provider>;
};

export function useSchool(): SchoolContextValue {
  const context = useContext(SchoolContext);
  if (!context) throw new Error('useSchool must be used inside SchoolProvider.');
  return context;
}
