import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Card, PillBadge, StatePanel, toneForStatus } from '../common/Ui';
import { useSchool } from '../../context/SchoolContext';
import { feeStatus, type SchoolFeeInvoice } from '../../data/provider';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-PK')}`;
}

function attendanceTone(status: string): 'success' | 'warning' | 'danger' {
  if (status === 'present') return 'success';
  if (status === 'late') return 'warning';
  return 'danger';
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-3 text-sm font-medium text-ink">{children}</h3>;
}

export function StudentProfile({ studentId, full = false }: { studentId: string; full?: boolean }) {
  const { model, loading } = useSchool();
  if (!model) {
    return <StatePanel kind="loading" title={loading ? 'Loading student profile' : 'Student profile unavailable'} />;
  }
  const student = model.students.find((item) => item.id === studentId);
  if (!student) {
    return <StatePanel kind="empty" title="Student not found" message="This student record does not exist in the current workspace." />;
  }
  const guardian = model.guardians.find((item) => item.id === student.guardianId);
  const invoices = model.feeInvoices
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => b.period.localeCompare(a.period))
    .slice(0, 12);
  const payments = model.feePayments
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);
  const attendance = model.attendance
    .filter((item) => item.studentId === student.id)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 10);
  const outstanding = model.feeInvoices
    .filter((item) => item.studentId === student.id)
    .reduce((sum, item) => sum + item.balance, 0);

  return (
    <div data-testid="student-profile" className="space-y-4">
      <Card className="bg-gradient-to-br from-[var(--color-school-soft,var(--color-school-soft))] to-[var(--color-school-sky-soft,var(--color-school-sky-soft))]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-school-strong,var(--color-school-strong))]">
              {student.admissionNo}
            </p>
            <p className="mt-1 font-display text-[24px] font-medium leading-tight text-ink">{student.name}</p>
            <p className="mt-1 text-xs text-copy-muted">
              {student.className} · Admitted {student.admittedOn}
            </p>
          </div>
          <PillBadge tone={toneForStatus(student.status)}>{student.status}</PillBadge>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-copy-faint">Attendance</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-ink">{Number(student.attendancePct ?? 0)}%</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Fee balance</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-ink">{money(outstanding)}</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Transport</dt>
            <dd className="mt-0.5 font-medium text-ink">{student.transport ? 'School bus' : 'Own arrangement'}</dd>
          </div>
          <div>
            <dt className="text-copy-faint">Date of birth</dt>
            <dd className="mt-0.5 font-medium text-ink">{student.dob}</dd>
          </div>
        </dl>
        {full ? (
          <a href="/w/school/students" className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-school-strong,var(--color-school-strong))] hover:underline">
            Back to all students
          </a>
        ) : (
          <a
            href={`/w/school/students/${student.id}`}
            data-testid="profile-full-link"
            className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-school-strong,var(--color-school-strong))] hover:underline"
          >
            Open full profile
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </Card>

      <Card data-testid="profile-guardians">
        <SectionTitle>Guardian</SectionTitle>
        {guardian ? (
          <dl className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <dt className="text-copy-faint">Name</dt>
              <dd className="mt-0.5 font-medium text-ink">{guardian.name}</dd>
            </div>
            <div>
              <dt className="text-copy-faint">Relation</dt>
              <dd className="mt-0.5 font-medium text-ink">{guardian.relation}</dd>
            </div>
            <div>
              <dt className="text-copy-faint">Phone</dt>
              <dd className="mt-0.5 font-medium text-ink">{guardian.phone}</dd>
            </div>
            <div>
              <dt className="text-copy-faint">Email</dt>
              <dd className="mt-0.5 break-all font-medium text-ink">{guardian.email}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-xs text-copy-muted">{student.guardianName} is listed on the admission record.</p>
        )}
      </Card>

      <Card data-testid="profile-fees">
        <SectionTitle>Fee history</SectionTitle>
        {invoices.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[420px] border-collapse text-left">
              <thead>
                <tr>
                  {['Invoice', 'Period', 'Total', 'Balance', 'Status'].map((header) => (
                    <th key={header} scope="col" className="whitespace-nowrap px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice: SchoolFeeInvoice) => {
                  const label = feeStatus(invoice);
                  return (
                    <tr key={invoice.id} className="border-t border-line">
                      <td className="px-2 py-2 text-xs text-ink-soft">{invoice.number}</td>
                      <td className="px-2 py-2 text-xs text-ink-soft">{invoice.period}</td>
                      <td className="px-2 py-2 text-right text-xs tabular-nums text-ink-soft">{money(invoice.total)}</td>
                      <td className="px-2 py-2 text-right text-xs tabular-nums text-ink-soft">{money(invoice.balance)}</td>
                      <td className="px-2 py-2">
                        <PillBadge tone={label === 'Paid' ? 'success' : label === 'Overdue' ? 'danger' : label === 'Partial' ? 'warning' : 'info'}>
                          {label}
                        </PillBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-copy-muted">No invoices have been issued for this student yet.</p>
        )}
        {payments.length ? (
          <ul className="m-0 mt-3 list-none space-y-1.5 border-t border-line p-0 pt-3">
            {payments.map((payment) => (
              <li key={payment.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-copy-muted">
                  {payment.number} · {payment.date} · {payment.method}
                </span>
                <span className="font-medium tabular-nums text-ink">{money(payment.amount)}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>

      <Card data-testid="profile-attendance">
        <SectionTitle>Recent attendance</SectionTitle>
        {attendance.length ? (
          <ul className="m-0 list-none space-y-1.5 p-0">
            {attendance.map((record) => (
              <li key={record.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-copy-muted">{record.date}</span>
                <PillBadge tone={attendanceTone(record.status)}>{record.status}</PillBadge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-copy-muted">No attendance has been recorded yet.</p>
        )}
      </Card>

      <Card data-testid="profile-documents">
        <SectionTitle>Documents</SectionTitle>
        {(student.documents ?? []).length ? (
          <ul className="m-0 list-none space-y-1.5 p-0">
            {(student.documents ?? []).map((document) => (
              <li key={document.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="text-copy-muted">{document.name}</span>
                <PillBadge tone={toneForStatus(document.status)}>{document.status}</PillBadge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-copy-muted">No documents are on file.</p>
        )}
      </Card>
    </div>
  );
}
