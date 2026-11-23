import React, { useId } from 'react';
import { Field, inputClass } from './Ui';

export interface ResourceFormOption {
  label: string;
  value: string;
}

export interface ResourceFormField<T> {
  key: Extract<keyof T, string>;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: Array<string | ResourceFormOption>;
  placeholder?: string;
  hint?: string;
  required?: boolean;
  readOnly?: boolean;
  span?: 'full' | 'half';
}

function optionValue(option: string | ResourceFormOption): string {
  return typeof option === 'string' ? option : option.value;
}

function optionLabel(option: string | ResourceFormOption): string {
  return typeof option === 'string' ? option : option.label;
}

export function ResourceForm<T extends Record<string, unknown>>({
  fields,
  value,
  onChange,
  errors = {},
  disabled = false,
  onSubmit,
  onCancel,
  submitLabel = 'Save changes',
  testId = 'resource-form',
  idPrefix,
}: {
  fields: Array<ResourceFormField<T>>;
  value: T;
  onChange: (next: T) => void;
  errors?: Partial<Record<keyof T, string>>;
  disabled?: boolean;
  onSubmit?: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  testId?: string;
  idPrefix?: string;
}) {
  const generated = useId();
  const prefix = idPrefix ?? `resource-${generated}`;

  const control = (field: ResourceFormField<T>) => {
    const id = `${prefix}-${field.key}`;
    const current = value[field.key];
    const describedBy = errors[field.key] ? `${id}-error` : field.hint ? `${id}-hint` : undefined;
    const common = {
      id,
      name: field.key,
      disabled,
      readOnly: field.readOnly,
      'aria-invalid': Boolean(errors[field.key]),
      'aria-describedby': describedBy,
      'data-testid': `${testId}-${field.key}`,
      value: current == null ? '' : String(current),
      className: inputClass,
      required: field.required,
    } as const;

    if (field.type === 'select') {
      return (
        <select {...common} onChange={(event) => onChange({ ...value, [field.key]: event.target.value })}>
          <option value="">Select an option</option>
          {(field.options ?? []).map((option) => (
            <option key={optionValue(option)} value={optionValue(option)}>{optionLabel(option)}</option>
          ))}
        </select>
      );
    }
    if (field.type === 'textarea') {
      return (
        <textarea
          {...common}
          rows={3}
          className={`${inputClass} h-auto py-3`}
          placeholder={field.placeholder}
          onChange={(event) => onChange({ ...value, [field.key]: event.target.value })}
        />
      );
    }
    return (
      <input
        {...common}
        type={field.type ?? 'text'}
        placeholder={field.placeholder}
        step={field.type === 'number' ? 'any' : undefined}
        onChange={(event) => onChange({ ...value, [field.key]: field.type === 'number' ? Number(event.target.value) : event.target.value })}
      />
    );
  };

  return (
    <form
      data-testid={testId}
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.key} className={field.span === 'full' || !field.span ? 'sm:col-span-2' : 'sm:col-span-1'}>
            <Field label={field.label} htmlFor={`${prefix}-${field.key}`} hint={field.hint}>
              {control(field)}
            </Field>
            {errors[field.key] ? (
              <p id={`${prefix}-${field.key}-error`} className="mt-1 text-[11px] text-critical" role="alert">{errors[field.key]}</p>
            ) : null}
          </div>
        ))}
      </div>
      {onSubmit || onCancel ? (
        <div className="flex justify-end gap-2 pt-2">
          {onCancel ? (
            <button type="button" className="rounded-[14px] border border-line-strong px-4 py-2.5 text-xs font-medium text-copy-muted transition hover:bg-muted-surface" onClick={onCancel}>
              Cancel
            </button>
          ) : null}
          {onSubmit ? (
            <button type="submit" disabled={disabled} className="rounded-[14px] bg-brand px-4 py-2.5 text-xs font-medium text-on-brand shadow-elevated transition hover:bg-brand-hover disabled:opacity-60">
              {submitLabel}
            </button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
