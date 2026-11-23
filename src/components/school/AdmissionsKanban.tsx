import React, { useRef, useState } from 'react';
import { ArrowRight, GripVertical } from 'lucide-react';
import { Card, PageHeader, PillBadge, StatePanel } from '../common/Ui';
import { Menu, Modal } from '../../motion';
import { useSchool } from '../../context/SchoolContext';
import { useAuth } from '../../context/AuthContext';
import type { AdmissionStage, SchoolAdmission, SchoolStudent } from '../../data/provider';

const STAGES: AdmissionStage[] = ['Applied', 'Interview', 'Offered', 'Enrolled'];

const STAGE_TONES: Record<AdmissionStage, 'info' | 'warning' | 'neutral' | 'success'> = {
  Applied: 'info',
  Interview: 'warning',
  Offered: 'neutral',
  Enrolled: 'success',
};

export function AdmissionsKanban() {
  const school = useSchool();
  const auth = useAuth();
  const canMove = auth.can('school.admissions.update');
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<AdmissionStage | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<SchoolAdmission | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enrolled, setEnrolled] = useState<SchoolStudent | null>(null);
  const menuAnchor = useRef<HTMLButtonElement | null>(null);

  if (!auth.can('school.admissions.view')) {
    return <StatePanel kind="denied" title="Permission denied" message="You need school.admissions.view access to open this school screen." />;
  }

  if (!school.model) {
    return <StatePanel kind="loading" title="Loading admissions" />;
  }

  if (school.scope.kind === 'guardian') {
    return <StatePanel kind="denied" title="Admissions unavailable" message="Admissions are managed by the school office, not guardian accounts." />;
  }

  const admissions = school.model.admissions;
  const menuAdmission = admissions.find((item) => item.id === menuFor) ?? null;

  async function move(admission: SchoolAdmission, stage: AdmissionStage) {
    setError(null);
    try {
      await school.moveAdmissionStage(admission.id, stage);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The application could not be moved.');
    }
  }

  function requestMove(admission: SchoolAdmission, stage: AdmissionStage) {
    if (stage === admission.stage) return;
    if (stage === 'Enrolled') {
      setConfirm(admission);
      return;
    }
    void move(admission, stage);
  }

  async function confirmEnrollment() {
    if (!confirm) return;
    setBusy(true);
    setError(null);
    try {
      await school.moveAdmissionStage(confirm.id, 'Enrolled');
      const student = await school.enrollApplicant(confirm.id);
      setEnrolled(student);
      setConfirm(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The applicant could not be enrolled.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="School"
        title="Admissions"
        subtitle="Drag applications between stages, or use Move to for keyboard navigation. Moving to Enrolled creates the student record."
      />

      {error ? (
        <p role="alert" data-testid="admissions-error" className="mb-4 rounded-panel bg-critical-soft px-4 py-2.5 text-xs font-medium text-critical-strong">
          {error}
        </p>
      ) : null}

      {enrolled ? (
        <p role="status" data-testid="enroll-success" className="mb-4 flex flex-wrap items-center gap-2 rounded-panel bg-ok-soft px-4 py-2.5 text-xs font-medium text-ok">
          {enrolled.name} enrolled as {enrolled.admissionNo}.
          <a
            href={`/w/school/students/${enrolled.id}`}
            data-testid="enroll-student-link"
            className="inline-flex items-center gap-1 font-semibold underline"
          >
            Open student profile
            <ArrowRight className="h-3 w-3" aria-hidden />
          </a>
        </p>
      ) : null}

      <div data-testid="admissions-board" className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {STAGES.map((stage) => {
          const cards = admissions.filter((item) => item.stage === stage);
          return (
            <section
              key={stage}
              data-testid={`admissions-column-${stage}`}
              aria-label={`${stage} applications`}
              onDragOver={(event) => {
                event.preventDefault();
                setOverStage(stage);
              }}
              onDragLeave={() => setOverStage((current) => (current === stage ? null : current))}
              onDrop={(event) => {
                event.preventDefault();
                setOverStage(null);
                const id = event.dataTransfer.getData('text/plain') || dragId;
                const admission = admissions.find((item) => item.id === id);
                setDragId(null);
                if (admission && canMove) requestMove(admission, stage);
              }}
              className={`rounded-card border p-3 transition-colors ${
                overStage === stage && dragId
                  ? 'border-[var(--color-school,var(--color-school))] bg-[var(--color-school-soft,var(--color-school-soft))]/60'
                  : 'border-line bg-muted-surface/60'
              }`}
            >
              <div className="mb-3 flex items-center justify-between gap-2 px-1">
                <h2 className="text-sm font-medium text-ink">{stage}</h2>
                <PillBadge tone={STAGE_TONES[stage]}>{cards.length}</PillBadge>
              </div>
              <ul className="m-0 list-none space-y-2.5 p-0">
                {cards.map((admission) => (
                  <li
                    key={admission.id}
                    data-testid={`admission-card-${admission.id}`}
                    draggable={canMove}
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', admission.id);
                      event.dataTransfer.effectAllowed = 'move';
                      setDragId(admission.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverStage(null);
                    }}
                    className={`rounded-panel border border-line bg-surface p-3 shadow-elevated transition ${
                      canMove ? 'cursor-grab active:cursor-grabbing' : ''
                    } ${dragId === admission.id ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink">{admission.name}</p>
                        <p className="mt-0.5 text-[11px] text-copy-faint">{admission.code} · {admission.className}</p>
                      </div>
                      {canMove ? <GripVertical className="h-4 w-4 shrink-0 text-copy-faint" aria-hidden /> : null}
                    </div>
                    <p className="mt-2 text-[11px] text-copy-muted">
                      {admission.guardianName} · {admission.source}
                    </p>
                    <p className="mt-0.5 text-[11px] text-copy-faint">Applied {admission.appliedOn}</p>
                    {canMove ? (
                      <button
                        type="button"
                        data-testid={`admission-move-${admission.id}`}
                        aria-label={`Move to… ${admission.name}`}
                        onClick={(event) => {
                          menuAnchor.current = event.currentTarget;
                          setMenuFor(admission.id);
                        }}
                        className="mt-2.5 rounded-full border border-line-strong px-3 py-1.5 text-[11px] font-medium text-ink transition hover:bg-muted-surface"
                      >
                        Move to…
                      </button>
                    ) : null}
                  </li>
                ))}
                {!cards.length ? (
                  <li className="rounded-panel border border-dashed border-line-strong px-3 py-6 text-center text-[11px] text-copy-faint">
                    No applications in this stage.
                  </li>
                ) : null}
              </ul>
            </section>
          );
        })}
      </div>

      <Menu
        open={menuFor !== null}
        onClose={() => setMenuFor(null)}
        anchorRef={menuAnchor}
        items={STAGES.filter((stage) => stage !== menuAdmission?.stage).map((stage) => ({
          id: stage,
          label: `Move to ${stage}`,
          onSelect: () => {
            if (menuAdmission) requestMove(menuAdmission, stage);
          },
        }))}
      />

      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title="Confirm enrollment"
        description="Enrolling creates a student record and a guardian link."
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              data-testid="enroll-cancel"
              onClick={() => setConfirm(null)}
              className="rounded-full border border-line-strong px-4 py-2 text-xs font-medium text-copy-muted transition hover:bg-muted-surface"
            >
              Cancel
            </button>
            <button
              type="button"
              data-testid="enroll-confirm"
              disabled={busy}
              onClick={() => void confirmEnrollment()}
              className="rounded-full bg-[var(--color-school-strong,var(--color-school-strong))] px-4 py-2 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Enrolling…' : 'Confirm enrollment'}
            </button>
          </div>
        }
      >
        {confirm ? (
          <Card className="bg-muted-surface shadow-none">
            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-copy-faint">Applicant</dt>
                <dd className="mt-0.5 font-medium text-ink">{confirm.name}</dd>
              </div>
              <div>
                <dt className="text-copy-faint">Reference</dt>
                <dd className="mt-0.5 font-medium text-ink">{confirm.code}</dd>
              </div>
              <div>
                <dt className="text-copy-faint">Requested class</dt>
                <dd className="mt-0.5 font-medium text-ink">{confirm.className}</dd>
              </div>
              <div>
                <dt className="text-copy-faint">Guardian</dt>
                <dd className="mt-0.5 font-medium text-ink">{confirm.guardianName}</dd>
              </div>
            </dl>
          </Card>
        ) : null}
      </Modal>
    </div>
  );
}
