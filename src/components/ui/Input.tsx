import React, { forwardRef, InputHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, leftIcon, rightIcon, type = 'text', ...props }, ref) => {
    return (
      <div className="relative flex items-center w-full">
        {leftIcon && (
          <div className="absolute left-3 text-copy-faint pointer-events-none flex items-center justify-center">
            {leftIcon}
          </div>
        )}
        <input
          ref={ref}
          type={type}
          className={cn(
            'w-full h-10 px-3.5 bg-surface text-ink placeholder:text-copy-faint text-sm',
            'rounded-[12px] border border-line-strong transition-all duration-150',
            'focus:outline-none focus:border-brand focus:ring-3 focus:ring-brand/25',
            'disabled:bg-muted-surface disabled:text-copy-faint disabled:cursor-not-allowed',
            error && 'border-critical-strong focus:border-critical-strong focus:ring-critical-strong/20',
            leftIcon && 'pl-9',
            rightIcon && 'pr-9',
            className
          )}
          {...props}
        />
        {rightIcon && (
          <div className="absolute right-3 text-copy-faint flex items-center justify-center">
            {rightIcon}
          </div>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
