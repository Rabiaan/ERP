import React, { forwardRef, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { ChevronDown, AlertCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  error?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, error, children, ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        <select
          ref={ref}
          className={cn(
            'w-full h-10 pl-3.5 pr-9 bg-surface text-ink text-sm appearance-none cursor-pointer',
            'rounded-[12px] border border-line-strong transition-all duration-150',
            'focus:outline-none focus:border-brand focus:ring-3 focus:ring-brand/25',
            'disabled:bg-muted-surface disabled:text-copy-faint disabled:cursor-not-allowed',
            error && 'border-critical-strong focus:border-critical-strong focus:ring-critical-strong/20',
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="w-4 h-4 text-copy-faint absolute right-3 pointer-events-none" />
      </div>
    );
  }
);
Select.displayName = 'Select';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, error, rows = 3, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        className={cn(
          'w-full p-3 bg-surface text-ink placeholder:text-copy-faint text-sm',
          'rounded-[12px] border border-line-strong transition-all duration-150',
          'focus:outline-none focus:border-brand focus:ring-3 focus:ring-brand/25',
          'disabled:bg-muted-surface disabled:text-copy-faint disabled:cursor-not-allowed resize-y',
          error && 'border-critical-strong focus:border-critical-strong focus:ring-critical-strong/20',
          className
        )}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

interface FormFieldProps {
  label?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  required,
  error,
  helperText,
  children,
  className,
}) => {
  return (
    <div className={cn('flex flex-col gap-1.5 w-full', className)}>
      {label && (
        <label className="text-xs font-semibold text-ink flex items-center justify-between">
          <span>
            {label}
            {required && <span className="text-critical-strong ml-1">*</span>}
          </span>
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-critical-strong flex items-center gap-1 mt-0.5" role="alert">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p className="text-xs text-copy-faint mt-0.5">{helperText}</p>
      ) : null}
    </div>
  );
};
