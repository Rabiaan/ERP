import React, { useEffect, useState } from 'react';
import { Card, Field, PageHeader, StatePanel, inputClass } from '../common/Ui';
import { useSchool } from '../../context/SchoolContext';
import { useAuth } from '../../context/AuthContext';
import { visibleClasses } from '../../data/provider';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function TimetableGrid() {
  const school = useSchool();
  const auth = useAuth();
  const [classId, setClassId] = useState('');
  const model = school.model;

  useEffect(() => {
    if (!classId && model) {
      const withSlots = visibleClasses(model, school.scope).find((item) =>
        model.timetable.some((entry) => entry.classId === item.id),
      );
      const classes = visibleClasses(model, school.scope);
      const first = withSlots ?? classes[0];
      if (first) setClassId(first.id);
    }
  }, [classId, model, school.scope]);

  if (!auth.can('school.timetable.view')) {
    return <StatePanel kind="denied" title="Permission denied" message="You need school.timetable.view access to open this school screen." />;
  }

  if (!model) {
    return <StatePanel kind="loading" title="Loading timetable" />;
  }

  const classes = visibleClasses(model, school.scope);
  const entries = model.timetable.filter((entry) => entry.classId === classId);
  const days = DAYS.filter((day) => entries.some((entry) => entry.day === day));
  const periods = [...new Set(entries.map((entry) => entry.period))].sort((a, b) => a - b);
  const selectedClass = classes.find((item) => item.id === classId);

  return (
    <div>
      <PageHeader
        eyebrow="School"
        title="Timetable"
        subtitle={selectedClass ? `Weekly periods for ${selectedClass.name} · Room ${selectedClass.room}` : 'Weekly class periods with teachers and rooms.'}
      />

      <Card className="mb-4">
        <div className="max-w-xs">
          <Field label="Class" htmlFor="timetable-class">
            <select
              id="timetable-class"
              data-testid="timetable-class"
              value={classId}
              onChange={(event) => setClassId(event.target.value)}
              className={inputClass}
            >
              {classes.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      {entries.length ? (
        <Card>
          <div data-testid="timetable-grid" className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr>
                  <th scope="col" className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">
                    Period
                  </th>
                  {days.map((day) => (
                    <th key={day} scope="col" className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">
                      {day}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {periods.map((period) => {
                  const first = entries.find((entry) => entry.period === period);
                  return (
                    <tr key={period} className="border-t border-line">
                      <th scope="row" className="whitespace-nowrap px-3 py-3 text-left align-top">
                        <span className="block text-xs font-medium text-ink">Period {period}</span>
                        <span className="block text-[11px] tabular-nums text-copy-faint">
                          {first?.startTime}–{first?.endTime}
                        </span>
                      </th>
                      {days.map((day) => {
                        const entry = entries.find((item) => item.day === day && item.period === period);
                        return (
                          <td key={day} className="px-3 py-3 align-top">
                            {entry ? (
                              <div className="rounded-panel bg-[var(--color-school-soft,var(--color-school-soft))]/60 px-3 py-2">
                                <p className="text-xs font-medium text-ink">{entry.subject}</p>
                                <p className="mt-0.5 text-[11px] text-copy-muted">{entry.teacher}</p>
                                <p className="text-[11px] text-copy-faint">{entry.room}</p>
                              </div>
                            ) : (
                              <span className="text-xs text-copy-faint">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <StatePanel kind="empty" title="No timetable published" message="This class does not have timetable slots yet." />
      )}
    </div>
  );
}
