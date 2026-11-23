import React, { useEffect, useState } from 'react';
import { Card, Field, PageHeader, PillBadge, StatePanel, inputClass } from '../common/Ui';
import { useSchool } from '../../context/SchoolContext';
import { useAuth } from '../../context/AuthContext';
import { visibleClasses, visibleStudents, type AttendanceStatus, type SchoolModel } from '../../data/provider';
import { TODAY_KEY } from '../../data/today';

const CYCLE: AttendanceStatus[] = ['present', 'absent', 'late'];

const TONES: Record<AttendanceStatus, 'success' | 'danger' | 'warning'> = {
  present: 'success',
  absent: 'danger',
  late: 'warning',
};

function buildValues(model: SchoolModel, classId: string, date: string, studentIds: string[]): Record<string, AttendanceStatus> {
  const values: Record<string, AttendanceStatus> = {};
  for (const studentId of studentIds) {
    const record = model.attendance.find((item) => item.studentId === studentId && item.date === date);
    values[studentId] = record?.status ?? 'present';
  }
  return values;
}

export function AttendanceMarker() {
  const school = useSchool();
  const auth = useAuth();
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(TODAY_KEY);
  const [values, setValues] = useState<Record<string, AttendanceStatus>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ changed: number; date: string; previous: Array<{ studentId: string; status: AttendanceStatus }> } | null>(null);

  const model = school.model;
  const students = model ? visibleStudents(model, school.scope).filter((student) => student.classId === classId) : [];
  const studentIds = students.map((student) => student.id).join(',');

  useEffect(() => {
    if (!model || !classId) return;
    setValues(buildValues(model, classId, date, studentIds ? studentIds.split(',') : []));
  }, [model, classId, date, studentIds]);

  useEffect(() => {
    if (!classId && model) {
      const classes = visibleClasses(model, school.scope);
      if (classes.length) setClassId(classes[0].id);
    }
  }, [classId, model, school.scope]);

  if (!auth.can('school.attendance.view')) {
    return <StatePanel kind="denied" title="Permission denied" message="You need school.attendance.view access to open this school screen." />;
  }

  if (!model) {
    return <StatePanel kind="loading" title="Loading attendance" />;
  }

  const classes = visibleClasses(model, school.scope);
  const counts = students.reduce(
    (acc, student) => {
      acc[values[student.id] ?? 'present'] += 1;
      return acc;
    },
    { present: 0, absent: 0, late: 0 } as Record<AttendanceStatus, number>,
  );

  function toggle(studentId: string) {
    setValues((current) => {
      const status = current[studentId] ?? 'present';
      const next = CYCLE[(CYCLE.indexOf(status) + 1) % CYCLE.length];
      return { ...current, [studentId]: next };
    });
  }

  function markAllPresent() {
    setValues((current) => {
      const next = { ...current };
      for (const student of students) next[student.id] = 'present';
      return next;
    });
  }

  async function save() {
    if (!classId || !students.length) return;
    setBusy(true);
    setError(null);
    try {
      const result = await school.saveAttendance({
        classId,
        date,
        values: students.map((student) => ({ studentId: student.id, status: values[student.id] ?? 'present' })),
      });
      setToast({ changed: result.changed, date, previous: result.previous });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Attendance could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  async function undo() {
    if (!toast) return;
    setBusy(true);
    setError(null);
    try {
      await school.undoAttendance(toast.previous, toast.date);
      setToast(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The save could not be undone.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="School"
        title="Daily attendance"
        subtitle="Tap a student to cycle present, absent and late, then save the register. Saving can be undone from the confirmation."
      />

      {error ? (
        <p role="alert" className="mb-4 rounded-panel bg-critical-soft px-4 py-2.5 text-xs font-medium text-critical-strong">
          {error}
        </p>
      ) : null}

      {toast ? (
        <div role="status" data-testid="attendance-toast" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-panel bg-ok-soft px-4 py-2.5">
          <p className="text-xs font-medium text-ok">{toast.changed} attendance marks saved for {toast.date}.</p>
          <button
            type="button"
            data-testid="attendance-undo"
            disabled={busy}
            onClick={() => void undo()}
            className="rounded-full border border-ok/40 px-3 py-1.5 text-[11px] font-semibold text-ok transition hover:bg-ok/10 disabled:opacity-60"
          >
            Undo
          </button>
        </div>
      ) : null}

      <Card className="mb-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Class" htmlFor="attendance-class">
            <select
              id="attendance-class"
              data-testid="attendance-class"
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
              className={inputClass}
            >
              {classes.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Date" htmlFor="attendance-date">
            <input
              id="attendance-date"
              data-testid="attendance-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="flex items-end gap-2">
            <button
              type="button"
              data-testid="attendance-all-present"
              onClick={markAllPresent}
              className="h-11 flex-1 rounded-[14px] border border-line-strong px-3 text-xs font-medium text-ink transition hover:bg-muted-surface"
            >
              All present
            </button>
            <button
              type="button"
              data-testid="attendance-save"
              disabled={busy || !students.length}
              onClick={() => void save()}
              className="h-11 flex-1 rounded-[14px] bg-[var(--color-school-strong,var(--color-school-strong))] px-3 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-60"
            >
              {busy ? 'Saving…' : 'Save register'}
            </button>
          </div>
        </div>
        <p className="mt-3 text-[11px] tabular-nums text-copy-muted">
          {counts.present} present · {counts.absent} absent · {counts.late} late
        </p>
      </Card>

      {students.length ? (
        <ul className="m-0 grid list-none gap-2.5 p-0 sm:grid-cols-2 xl:grid-cols-3">
          {students.map((student) => {
            const status = values[student.id] ?? 'present';
            return (
              <li key={student.id}>
                <button
                  type="button"
                  data-testid={`attendance-toggle-${student.id}`}
                  data-status={status}
                  onClick={() => toggle(student.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-panel border border-line bg-surface px-4 py-3 text-left shadow-elevated transition hover:border-[var(--color-school,var(--color-school))]/50"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-ink">{student.name}</span>
                    <span className="block text-[11px] text-copy-faint">{student.admissionNo}</span>
                  </span>
                  <PillBadge tone={TONES[status]}>{status}</PillBadge>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <StatePanel kind="empty" title="No students in this class" message="Choose another class to mark attendance." />
      )}
    </div>
  );
}
