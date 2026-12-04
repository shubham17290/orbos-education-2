import type { ReactNode } from 'react';

/** Accessible attributes linking a control to its hint and error message. */
export function fieldA11y(id: string, error?: string, hint?: string) {
  const describedBy = [hint && !error ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');
  return {
    id,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': describedBy || undefined,
  } as const;
}

interface FormFieldProps {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}

export function FormField({
  id,
  label,
  error,
  hint,
  optional,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={className ? `cm-field ${className}` : 'cm-field'}>
      <label className="cm-label" htmlFor={id}>
        {label}
        {optional && <span className="cm-optional"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p className="cm-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className="cm-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
