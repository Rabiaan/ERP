import { useState, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { AsyncView, useApiData } from '../common/Async';
import { Card, Field, PageHeader, PillBadge, inputClass } from '../common/Ui';
import { ExpandFromOrigin, useMotionOrigin } from '../../motion';
import {
  MODULE_CATALOG,
  createClient,
  getPlatformModel,
  type ModuleKey,
  type PlanKey,
} from '../../data/provider';
import { ProvisioningTimeline } from './ProvisioningTimeline';

const STEPS = ['Company', 'Plan', 'Modules', 'Admin invite', 'Review', 'Provisioning'] as const;

function money(value: number): string {
  return `PKR ${value.toLocaleString('en-PK')}`;
}

export function ClientWizard() {
  const navigate = useNavigate();
  const { setOriginFromEvent } = useMotionOrigin();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: '',
    city: '',
    planKey: 'growth' as PlanKey,
    modules: ['hr'] as ModuleKey[],
    adminName: '',
    adminEmail: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<string | null>(null);
  const modelState = useApiData(getPlatformModel, []);

  function remember(event: MouseEvent<HTMLButtonElement>) {
    setOriginFromEvent(event);
  }

  function toggleModule(key: ModuleKey) {
    setForm((current) => ({
      ...current,
      modules: current.modules.includes(key)
        ? current.modules.filter((item) => item !== key)
        : [...current.modules, key],
    }));
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const client = await createClient({
        name: form.name,
        city: form.city,
        planKey: form.planKey,
        modules: form.modules,
        adminName: form.adminName,
        adminEmail: form.adminEmail,
      });
      setCreatedId(client.id);
      setStep(5);
      modelState.reload();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to create client.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Clients"
        title="Create a client"
        subtitle="Company details, plan, modules, administrator, then live provisioning."
      />
      <ol className="mb-5 flex flex-wrap gap-2" aria-label="Create client steps">
        {STEPS.map((label, index) => (
          <li key={label}>
            <span
              aria-current={step === index ? 'step' : undefined}
              className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium ${
                step === index ? 'bg-ink text-canvas' : 'bg-surface text-copy-muted shadow-elevated'
              }`}
            >
              <span className="grid h-4 w-4 place-items-center rounded-full bg-on-primary/20 text-[9px]">
                {index < step ? <Check className="h-3 w-3" aria-hidden /> : index + 1}
              </span>
              {label}
            </span>
          </li>
        ))}
      </ol>

      <AsyncView state={modelState}>
        {(model) => {
          const plan = model.plans.find((item) => item.key === form.planKey) ?? model.plans[0];
          const jobs = createdId ? model.jobs.filter((job) => job.clientId === createdId) : [];
          return (
            <Card className="max-w-3xl">
              <ExpandFromOrigin open key={step} className="space-y-4">
                {step === 0 ? (
                  <div data-testid="wizard-step-company" className="space-y-4">
                    <Field label="Client name" htmlFor="wizard-name">
                      <input
                        id="wizard-name"
                        data-testid="client-name"
                        className={inputClass}
                        value={form.name}
                        onChange={(event) => setForm({ ...form, name: event.target.value })}
                        placeholder="Northwind Studios"
                        required
                      />
                    </Field>
                    <Field label="City" htmlFor="wizard-city">
                      <input
                        id="wizard-city"
                        data-testid="client-city"
                        className={inputClass}
                        value={form.city}
                        onChange={(event) => setForm({ ...form, city: event.target.value })}
                        placeholder="Lahore"
                        required
                      />
                    </Field>
                  </div>
                ) : null}

                {step === 1 ? (
                  <div data-testid="wizard-step-plan" className="grid gap-3 sm:grid-cols-3">
                    {model.plans.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        data-testid={`plan-${item.key}`}
                        onClick={() => setForm({ ...form, planKey: item.key })}
                        className={`rounded-panel border p-4 text-left transition ${
                          form.planKey === item.key ? 'border-primary-lilac bg-violet-surface' : 'border-line bg-soft'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-base font-medium">{item.name}</span>
                          {form.planKey === item.key ? <PillBadge tone="success">Selected</PillBadge> : null}
                        </div>
                        <p className="mt-2 font-display text-xl font-medium tabular-nums">{money(item.pricePkr)}</p>
                        <p className="mt-1 text-[11px] text-copy-muted">{item.features.join(' · ')}</p>
                      </button>
                    ))}
                  </div>
                ) : null}

                {step === 2 ? (
                  <div data-testid="wizard-step-modules" className="grid gap-3 sm:grid-cols-2">
                    {MODULE_CATALOG.map((item) => (
                      <label
                        key={item.key}
                        className={`flex cursor-pointer gap-3 rounded-panel border p-4 ${
                          form.modules.includes(item.key) ? 'border-primary-lilac bg-violet-surface' : 'border-line bg-soft'
                        }`}
                      >
                        <input
                          type="checkbox"
                          data-testid={`module-${item.key}`}
                          checked={form.modules.includes(item.key)}
                          onChange={() => toggleModule(item.key)}
                          className="mt-1 h-4 w-4 accent-[var(--primary)]"
                        />
                        <span>
                          <span className="block text-sm font-medium text-ink">{item.name}</span>
                          <span className="mt-1 block text-[11px] text-copy-muted">{item.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                ) : null}

                {step === 3 ? (
                  <div data-testid="wizard-step-admin" className="grid gap-4 sm:grid-cols-2">
                    <Field label="Administrator name" htmlFor="wizard-admin-name">
                      <input
                        id="wizard-admin-name"
                        className={inputClass}
                        value={form.adminName}
                        onChange={(event) => setForm({ ...form, adminName: event.target.value })}
                        required
                      />
                    </Field>
                    <Field label="Administrator email" htmlFor="wizard-admin-email">
                      <input
                        id="wizard-admin-email"
                        type="email"
                        className={inputClass}
                        value={form.adminEmail}
                        onChange={(event) => setForm({ ...form, adminEmail: event.target.value })}
                        required
                      />
                    </Field>
                  </div>
                ) : null}

                {step === 4 ? (
                  <div data-testid="wizard-step-review" className="space-y-3 text-sm">
                    <div className="rounded-panel bg-muted-surface p-4">
                      <p className="font-display text-base font-medium">{form.name}</p>
                      <p className="mt-1 text-xs text-copy-muted">{form.city} · {plan?.name} · {money(plan?.pricePkr ?? 0)} / month</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {form.modules.map((item) => <PillBadge key={item}>{item}</PillBadge>)}
                    </div>
                    <p className="text-xs text-copy-muted">Invite will be sent to {form.adminEmail || 'the administrator'}.</p>
                    <p className="flex items-center gap-2 text-xs text-copy-muted">
                      <ShieldCheck className="h-4 w-4 text-brand" aria-hidden /> Provisioning starts after creation.
                    </p>
                  </div>
                ) : null}

                {step === 5 ? (
                  <div data-testid="wizard-provisioning" className="space-y-4">
                    <div>
                      <p className="font-display text-base font-medium">Provisioning is live</p>
                      <p className="mt-1 text-xs text-copy-muted">Each module creates an isolated database, migrates, seeds and activates.</p>
                    </div>
                    {jobs.map((job) => <ProvisioningTimeline key={job.id} job={job} compact />)}
                    <button
                      type="button"
                      data-testid="open-created-client"
                      onClick={() => createdId && navigate(`/platform/clients/${createdId}`)}
                      className="inline-flex h-10 items-center rounded-full bg-ink px-5 text-xs font-medium text-canvas"
                    >
                      Open client
                    </button>
                  </div>
                ) : null}
              </ExpandFromOrigin>

              {error ? <p role="alert" className="text-xs text-critical-strong">{error}</p> : null}

              {step < 5 ? (
                <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
                  <button
                    type="button"
                    onClick={(event) => {
                      remember(event);
                      setStep((current) => Math.max(0, current - 1));
                    }}
                    disabled={step === 0}
                    className="inline-flex h-10 items-center gap-1 rounded-full px-4 text-xs font-medium text-copy-muted disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Back
                  </button>
                  {step < 4 ? (
                    <button
                      type="button"
                      data-testid="wizard-next"
                      onClick={(event) => {
                        remember(event);
                        if (step === 0 && (!form.name.trim() || !form.city.trim())) {
                          setError('Enter the client name and city.');
                          return;
                        }
                        if (step === 2 && !form.modules.length) {
                          setError('Choose at least one module.');
                          return;
                        }
                        if (step === 3 && (!form.adminName.trim() || !form.adminEmail.trim())) {
                          setError('Enter the administrator details.');
                          return;
                        }
                        setError(null);
                        setStep((current) => current + 1);
                      }}
                      className="inline-flex h-10 items-center gap-1 rounded-full bg-ink px-5 text-xs font-medium text-canvas"
                    >
                      Continue <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-testid="create-client"
                      disabled={busy}
                      onClick={(event) => {
                        remember(event);
                        void submit();
                      }}
                      className="inline-flex h-10 items-center gap-1 rounded-full bg-ink px-5 text-xs font-medium text-canvas disabled:opacity-50"
                    >
                      {busy ? 'Creating…' : 'Create client'} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  )}
                </div>
              ) : null}
            </Card>
          );
        }}
      </AsyncView>
    </>
  );
}
