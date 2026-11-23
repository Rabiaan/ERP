import React, { useState } from 'react';
import { Card, Field, PageHeader, StatePanel, inputClass } from '../common/Ui';
import { useSchool } from '../../context/SchoolContext';
import { useAuth } from '../../context/AuthContext';
import { schoolProvider, visibleClasses, type FeeGenerationPreview, type FeeGenerationSummary, type FeeTerm } from '../../data/provider';

function money(value: number): string {
  return `Rs ${Math.round(value).toLocaleString('en-PK')}`;
}

const TERMS = Object.entries(schoolProvider.terms) as Array<[FeeTerm, string]>;

export function FeeGenerationFlow() {
  const school = useSchool();
  const auth = useAuth();
  const [classId, setClassId] = useState('');
  const [term, setTerm] = useState<FeeTerm>('term-2-2026-27');
  const [preview, setPreview] = useState<FeeGenerationPreview | null>(null);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [summary, setSummary] = useState<FeeGenerationSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!auth.can('school.fees.view')) {
    return <StatePanel kind="denied" title="Permission denied" message="You need school.fees.view access to open this school screen." />;
  }

  if (!school.model) {
    return <StatePanel kind="loading" title="Loading fee setup" />;
  }

  const classes = visibleClasses(school.model, school.scope);

  async function loadPreview(nextClassId: string, nextTerm: FeeTerm) {
    if (!nextClassId) {
      setPreview(null);
      return;
    }
    setPreviewBusy(true);
    setError(null);
    try {
      setPreview(await school.previewClassInvoices(nextClassId, nextTerm));
    } catch (caught) {
      setPreview(null);
      setError(caught instanceof Error ? caught.message : 'The preview could not be built.');
    } finally {
      setPreviewBusy(false);
    }
  }

  async function run() {
    if (!classId || running) return;
    setRunning(true);
    setSummary(null);
    setError(null);
    setProgress({ done: 0, total: preview ? preview.rows.reduce((sum, row) => sum + row.periods.length, 0) : 0 });
    try {
      const result = await school.generateClassInvoices(classId, term, (done, total) => setProgress({ done, total }));
      setSummary(result);
      await loadPreview(classId, term);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Fee generation failed.');
    } finally {
      setRunning(false);
    }
  }

  const createdTotal = summary ? summary.created.reduce((sum, invoice) => sum + invoice.total, 0) : 0;

  return (
    <div>
      <PageHeader
        eyebrow="School"
        title="Generate fee invoices"
        subtitle="Preview a class term, then issue monthly invoices for every student without an existing invoice."
      />

      {error ? (
        <p role="alert" className="mb-4 rounded-panel bg-critical-soft px-4 py-2.5 text-xs font-medium text-critical-strong">
          {error}
        </p>
      ) : null}

      <Card className="mb-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Class" htmlFor="feegen-class">
            <select
              id="feegen-class"
              data-testid="feegen-class"
              value={classId}
              onChange={(event) => {
                setClassId(event.target.value);
                setSummary(null);
                void loadPreview(event.target.value, term);
              }}
              className={inputClass}
            >
              <option value="">Select a class</option>
              {classes.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Term" htmlFor="feegen-term">
            <select
              id="feegen-term"
              data-testid="feegen-term"
              value={term}
              onChange={(event) => {
                const nextTerm = event.target.value as FeeTerm;
                setTerm(nextTerm);
                setSummary(null);
                void loadPreview(classId, nextTerm);
              }}
              className={inputClass}
            >
              {TERMS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Field>
          <div className="flex items-end">
            <button
              type="button"
              data-testid="feegen-run"
              disabled={!preview || running || preview.newCount === 0}
              onClick={() => void run()}
              className="h-11 w-full rounded-[14px] bg-[var(--color-school-strong,var(--color-school-strong))] px-4 text-xs font-medium text-on-brand transition hover:opacity-90 disabled:opacity-60"
            >
              {running ? 'Generating…' : 'Run fee generation'}
            </button>
          </div>
        </div>
        {running && progress ? (
          <div
            data-testid="feegen-progress"
            role="progressbar"
            aria-valuenow={progress.done}
            aria-valuemin={0}
            aria-valuemax={Math.max(1, progress.total)}
            aria-label="Fee generation progress"
            className="mt-4 h-2 overflow-hidden rounded-full bg-muted-surface"
          >
            <div
              className="h-full rounded-full bg-[var(--color-school,var(--color-school))] transition-all"
              style={{ width: `${progress.total ? Math.round((progress.done / progress.total) * 100) : 0}%` }}
            />
          </div>
        ) : null}
      </Card>

      {summary ? (
        <Card data-testid="feegen-summary" className="mb-4 border border-[var(--color-school,var(--color-school))]/30 bg-[var(--color-school-soft,var(--color-school-soft))]/50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-ink">Generation complete</h2>
              <p className="mt-1 text-xs text-copy-muted">
                <span data-testid="feegen-created">{summary.created.length}</span> invoice{summary.created.length === 1 ? '' : 's'} created · {summary.skipped} skipped (already issued)
              </p>
            </div>
            <p className="text-sm font-medium tabular-nums text-ink">
              <span data-testid="feegen-total">{money(createdTotal)}</span> issued
            </p>
          </div>
          <a href="/w/school/fee-invoices" className="mt-3 inline-block text-xs font-medium text-[var(--color-school-strong,var(--color-school-strong))] hover:underline">
            View fee invoices
          </a>
        </Card>
      ) : null}

      {previewBusy ? (
        <StatePanel kind="loading" title="Building preview" />
      ) : preview ? (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink">
              Preview · {preview.className} · {preview.termLabel}
            </h2>
            <p className="text-[11px] text-copy-muted">
              {preview.newCount} new · {preview.existingCount} existing · {preview.periods.join(', ')}
            </p>
          </div>
          <div data-testid="feegen-preview" className="overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr>
                  {['Student', 'Class', 'Periods', 'Amount'].map((header) => (
                    <th key={header} scope="col" className="whitespace-nowrap px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-faint">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.studentId} className="border-t border-line">
                    <td className="px-3 py-2.5 text-xs text-ink-soft">{row.studentName}</td>
                    <td className="px-3 py-2.5 text-xs text-ink-soft">{row.className}</td>
                    <td className="px-3 py-2.5 text-xs text-ink-soft">{row.periods.join(', ')}</td>
                    <td className="px-3 py-2.5 text-right text-xs tabular-nums text-ink-soft">
                      {row.amount > 0 ? money(row.amount) : 'Already issued'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-line-strong">
                  <td colSpan={3} className="px-3 py-2.5 text-xs font-medium text-ink">Total to issue</td>
                  <td className="px-3 py-2.5 text-right text-xs font-semibold tabular-nums text-ink">{money(preview.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {preview.newCount === 0 ? (
            <p className="mt-3 text-xs text-copy-muted">Every invoice for this term already exists. Choose another term to issue new invoices.</p>
          ) : null}
        </Card>
      ) : (
        <StatePanel kind="empty" title="Choose a class and term" message="The preview lists each student and the amount that will be issued." />
      )}
    </div>
  );
}
