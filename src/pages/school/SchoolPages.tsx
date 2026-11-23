import React from 'react';
import { useParams } from 'react-router-dom';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { Card, PageHeader, PermissionGate, PillBadge, StatePanel } from '../../components/common/Ui';
import { CountUp } from '../../motion';
import { SchoolProvider, useSchool } from '../../context/SchoolContext';
import { useAuth } from '../../context/AuthContext';
import { SchoolResourceManager } from '../../components/school/SchoolResourceManager';
import { AdmissionsKanban } from '../../components/school/AdmissionsKanban';
import { StudentProfile } from '../../components/school/StudentProfile';
import { FeeGenerationFlow } from '../../components/school/FeeGenerationFlow';
import { AttendanceMarker } from '../../components/school/AttendanceMarker';
import { TimetableGrid } from '../../components/school/TimetableGrid';
import type { SchoolResourceKey } from '../../data/provider';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-PK')}`;
}

function SchoolGate({ children }: { children: React.ReactNode }) {
  const { enabled } = useSchool();
  if (!enabled) return <SchoolModuleDisabledPage />;
  return <>{children}</>;
}

function schoolView<P extends object>(View: React.ComponentType<P>) {
  return function SchoolView(props: P) {
    return (
      <SchoolProvider>
        <SchoolGate>
          <View {...props} />
        </SchoolGate>
      </SchoolProvider>
    );
  };
}

function DashboardView() {
  const { dashboard, scope, loading, error, reload } = useSchool();

  if (error && !dashboard) {
    return (
      <StatePanel
        kind="error"
        title="School dashboard failed to load"
        message={error}
        action={
          <button
            type="button"
            data-testid="school-retry"
            onClick={() => void reload()}
            className="rounded-full bg-ink px-4 py-2 text-xs font-medium text-canvas transition hover:bg-ink-soft"
          >
            Retry
          </button>
        }
      />
    );
  }

  if (loading || !dashboard) {
    return (
      <div data-testid="school-dashboard-loading" role="status" aria-label="Loading school dashboard" className="space-y-4">
        <div className="skeleton h-9 w-64 rounded" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="skeleton h-56 rounded-card" />
          <div className="skeleton h-56 rounded-card lg:col-span-2" />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="skeleton h-48 rounded-card" />
          <div className="skeleton h-48 rounded-card" />
          <div className="skeleton h-48 rounded-card" />
        </div>
      </div>
    );
  }

  const strength = [...dashboard.classStrength].sort((a, b) => b.strength - a.strength).slice(0, 8);
  const maxStrength = Math.max(1, ...strength.map((item) => item.capacity));
  const attendance = dashboard.attendanceToday;
  const attendanceTotal = attendance.present + attendance.absent + attendance.late;

  return (
    <div>
      <PageHeader
        eyebrow="School"
        title="School dashboard"
        subtitle={`Beacon Academy · ${scope.label ?? 'Full access'}`}
        actions={
          <>
            <a href="/w/school/fee-generation" className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-school-strong,var(--color-school-strong))] px-4 py-2 text-xs font-medium text-on-brand transition hover:opacity-90">
              Generate fees
              <ArrowRight className="h-3.5 w-3.5" aria-hidden />
            </a>
            <a href="/w/school/admissions" className="inline-flex items-center gap-1.5 rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-ink transition hover:bg-muted-surface">
              Admissions
            </a>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="relative overflow-hidden bg-gradient-to-br from-[var(--color-school,var(--color-school))] to-[var(--color-school-sky,var(--color-school-sky))] p-6 text-white">
          <p className="text-xs font-medium text-white/85">Enrolment</p>
          <p className="mt-1 text-sm text-white/75">Active students across all classes</p>
          <p data-testid="school-enrolment" className="mt-5 font-display text-[44px] font-medium leading-none tabular-nums">
            <CountUp value={dashboard.enrolment} />
          </p>
          <a href="/w/school/students" className="mt-6 inline-flex h-11 w-fit items-center justify-center rounded-full bg-ink px-5 text-xs font-medium text-canvas transition hover:bg-ink-soft">
            View students
          </a>
        </Card>
        <div className="grid gap-4 sm:grid-cols-3 lg:col-span-2">
          <a href="/w/school/fee-payments" className="block rounded-card bg-surface p-5 shadow-elevated transition hover:-translate-y-0.5">
            <p className="text-[13px] font-medium text-copy-muted">Fee collected</p>
            <p data-testid="school-collected" className="mt-3 font-display text-[30px] font-medium leading-none tabular-nums text-ink">
              <CountUp value={dashboard.collected} format={money} />
            </p>
            <p className="mt-2 text-[11px] text-copy-faint">All cleared receipts</p>
          </a>
          <a href="/w/school/fee-invoices" className="block rounded-card bg-surface p-5 shadow-elevated transition hover:-translate-y-0.5">
            <p className="text-[13px] font-medium text-copy-muted">Outstanding</p>
            <p data-testid="school-outstanding" className="mt-3 font-display text-[30px] font-medium leading-none tabular-nums text-ink">
              <CountUp value={dashboard.outstanding} format={money} />
            </p>
            <p className="mt-2 text-[11px] text-copy-faint">{dashboard.overdue.length} invoices overdue</p>
          </a>
          <Card>
            <p className="text-[13px] font-medium text-copy-muted">Attendance today</p>
            <p className="mt-3 font-display text-[30px] font-medium leading-none tabular-nums text-ink">
              {attendanceTotal ? Math.round((attendance.present / attendanceTotal) * 100) : 0}%
            </p>
            <p className="mt-2 text-[11px] tabular-nums text-copy-faint">
              {attendance.present} present · {attendance.absent} absent · {attendance.late} late
            </p>
          </Card>
          <Card className="sm:col-span-3" data-testid="school-class-strength">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-ink">Class strength</h2>
              <a href="/w/school/classes" className="text-[11px] font-medium text-[var(--color-school-strong,var(--color-school-strong))] hover:underline">All classes</a>
            </div>
            <ul className="m-0 grid list-none gap-x-6 gap-y-2.5 p-0 sm:grid-cols-2">
              {strength.map((item) => (
                <li key={item.classId}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="truncate text-copy-muted">{item.name}</span>
                    <span className="font-medium tabular-nums text-ink-soft">{item.strength} / {item.capacity}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted-surface">
                    <div
                      className="h-full rounded-full bg-[var(--color-school,var(--color-school))]"
                      style={{ width: `${Math.min(100, Math.round((item.strength / maxStrength) * 100))}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card data-testid="school-overdue-list">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink">Overdue fees</h2>
            <a href="/w/school/fee-invoices" className="text-[11px] font-medium text-[var(--color-school-strong,var(--color-school-strong))] hover:underline">Open invoices</a>
          </div>
          {dashboard.overdue.length ? (
            <ul className="m-0 list-none space-y-2.5 p-0">
              {dashboard.overdue.slice(0, 6).map((item) => (
                <li key={item.invoice.id} className="flex items-center justify-between gap-3 text-xs">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{item.studentName}</span>
                    <span className="block text-[11px] text-copy-faint">
                      {item.invoice.number} · {item.daysOverdue} day{item.daysOverdue === 1 ? '' : 's'} overdue
                    </span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums text-critical-strong">{money(item.invoice.balance)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-copy-muted">No invoices are overdue. Every fee is on schedule.</p>
          )}
        </Card>
        <Card data-testid="school-admissions-snapshot">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink">Admissions pipeline</h2>
            <a href="/w/school/admissions" className="text-[11px] font-medium text-[var(--color-school-strong,var(--color-school-strong))] hover:underline">Open board</a>
          </div>
          <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0 sm:grid-cols-4">
            {dashboard.admissions.map((item) => (
              <li key={item.stage} className="rounded-panel bg-muted-surface px-3 py-2.5 text-center">
                <p className="font-display text-[22px] font-medium tabular-nums text-ink">{item.count}</p>
                <p className="mt-0.5 text-[11px] text-copy-muted">{item.stage}</p>
              </li>
            ))}
          </ul>
          {dashboard.admissions.some((item) => item.recent.length) ? (
            <p className="mt-3 text-[11px] text-copy-faint">
              Latest application: {dashboard.admissions.flatMap((item) => item.recent)[0]?.name}
            </p>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

function ResourceView({ resource }: { resource: SchoolResourceKey }) {
  if (resource === 'admissions') return <AdmissionsKanban />;
  if (resource === 'attendance') return <AttendanceMarker />;
  if (resource === 'timetable') return <TimetableGrid />;
  return <SchoolResourceManager resource={resource} />;
}

function ProfileView() {
  const params = useParams();
  const studentId = params.studentId ?? params.id ?? '';
  return (
    <div>
      <PageHeader eyebrow="School" title="Student profile" subtitle="Guardians, fee history, attendance and documents." />
      <StudentProfile studentId={studentId} full />
    </div>
  );
}

export const SchoolDashboardPage = schoolView(function SchoolDashboard() {
  return (
    <PermissionGate permission="school.dashboard.view">
      <DashboardView />
    </PermissionGate>
  );
});

export const SchoolResourcePage = schoolView(ResourceView);

export const SchoolAdmissionsPage = schoolView(AdmissionsKanban);

export const SchoolStudentProfilePage = schoolView(function SchoolStudentProfile() {
  return (
    <PermissionGate permission="school.students.view">
      <ProfileView />
    </PermissionGate>
  );
});

export const SchoolFeeGenerationPage = schoolView(FeeGenerationFlow);

export const SchoolAttendancePage = schoolView(AttendanceMarker);

export const SchoolTimetablePage = schoolView(TimetableGrid);

export function SchoolModuleDisabledPage() {
  const auth = useAuth();
  const activeModule = auth.workspace?.activeModule ?? 'hr';
  return (
    <div data-testid="school-module-disabled" className="mx-auto max-w-xl py-10">
      <Card className="p-8 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-[var(--color-school,var(--color-school))] to-[var(--color-school-sky,var(--color-school-sky))] text-white">
          <GraduationCap className="h-6 w-6" aria-hidden />
        </div>
        <PillBadge tone="warning">Module disabled</PillBadge>
        <h1 className="mt-3 font-display text-[24px] font-medium text-ink">School is not enabled for this client</h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-copy-muted">
          This workspace does not include the School module. Ask your platform administrator to enable it on the client plan, then reload the workspace.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          <a href={`/w/${activeModule}/dashboard`} className="rounded-full bg-ink px-5 py-2.5 text-xs font-medium text-canvas transition hover:bg-ink-soft">
            Back to {activeModule} dashboard
          </a>
          <a href="/platform" className="rounded-full border border-line-strong px-5 py-2.5 text-xs font-medium text-ink transition hover:bg-muted-surface">
            Platform console
          </a>
        </div>
      </Card>
    </div>
  );
}
