import React, { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  frosted?: boolean;
}

export const Card: React.FC<CardProps> = ({
  className,
  hoverable = false,
  frosted = false,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'rounded-card transition-all duration-200',
        frosted ? 'bg-surface/75 backdrop-blur-md' : 'bg-surface',
        'shadow-elevated',
        hoverable &&
          'hover:shadow-floating hover:-translate-y-0.5 cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardHeader: React.FC<HTMLAttributes<HTMLDivElement>> = ({ className, children, ...props }) => (
  <div className={cn('p-5 pb-3 flex items-center justify-between gap-3', className)} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<HTMLAttributes<HTMLHeadingElement>> = ({ className, children, ...props }) => (
  <h3 className={cn('text-[15px] font-medium text-ink tracking-tight', className)} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<HTMLAttributes<HTMLParagraphElement>> = ({ className, children, ...props }) => (
  <p className={cn('text-xs text-copy-muted mt-0.5 font-normal', className)} {...props}>
    {children}
  </p>
);

export const CardContent: React.FC<HTMLAttributes<HTMLDivElement>> = ({ className, children, ...props }) => (
  <div className={cn('p-5 pt-2', className)} {...props}>
    {children}
  </div>
);

export const CardFooter: React.FC<HTMLAttributes<HTMLDivElement>> = ({ className, children, ...props }) => (
  <div className={cn('p-5 pt-3 border-t border-line/60 flex items-center justify-between', className)} {...props}>
    {children}
  </div>
);
