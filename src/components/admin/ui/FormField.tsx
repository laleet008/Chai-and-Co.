'use client';

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes
} from 'react';
import { cn } from '@/lib/cn';

const fieldBase =
  'w-full rounded-md border border-ink/15 bg-paper px-3 py-2 text-[13px] text-ink placeholder:text-ink/35 transition-colors focus:border-ink/40 focus:outline-none focus:ring-2 focus:ring-gold/40 disabled:opacity-50 disabled:cursor-not-allowed';

export function FieldShell({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className
}: {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-[11px] font-medium uppercase tracking-[0.1em] text-ink/55"
        >
          {label}
          {required && <span className="text-clay ml-1">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-[11.5px] text-[#8a3413]">{error}</p>
      ) : hint ? (
        <p className="text-[11.5px] text-ink/45">{hint}</p>
      ) : null}
    </div>
  );
}

export type TextInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  suffix?: ReactNode;
};

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(
  function TextInput({ label, hint, error, icon, suffix, className, id, required, ...rest }, ref) {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
        <div className="relative">
          {icon && (
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink/35">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            aria-invalid={error ? true : undefined}
            className={cn(
              fieldBase,
              icon && 'pl-9',
              suffix && 'pr-9',
              error && 'border-[#a6461f] focus:ring-[#a6461f]/30',
              className
            )}
            {...rest}
          />
          {suffix && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/40 text-[12px]">
              {suffix}
            </span>
          )}
        </div>
      </FieldShell>
    );
  }
);

export const TextArea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & {
    label?: string;
    hint?: string;
    error?: string;
  }
>(function TextArea({ label, hint, error, className, id, required, ...rest }, ref) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
      <textarea
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        className={cn(fieldBase, 'resize-y min-h-[90px] leading-relaxed', error && 'border-[#a6461f]', className)}
        {...rest}
      />
    </FieldShell>
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & {
    label?: string;
    hint?: string;
    error?: string;
  }
>(function Select({ label, hint, error, className, id, required, children, ...rest }, ref) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldShell label={label} hint={hint} error={error} required={required} htmlFor={inputId}>
      <div className="relative">
        <select
          ref={ref}
          id={inputId}
          required={required}
          aria-invalid={error ? true : undefined}
          className={cn(fieldBase, 'appearance-none pr-9 cursor-pointer', error && 'border-[#a6461f]', className)}
          {...rest}
        >
          {children}
        </select>
        <svg
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink/40"
          viewBox="0 0 12 12"
          aria-hidden
        >
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>
    </FieldShell>
  );
});

export function Checkbox({
  label,
  description,
  className,
  id,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  label: ReactNode;
  description?: string;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <label
      htmlFor={inputId}
      className={cn('flex items-start gap-2.5 cursor-pointer select-none', className)}
    >
      <input
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 rounded-sm border-ink/25 text-clay accent-[#B3541E] focus:ring-gold/40"
        {...rest}
      />
      <span className="min-w-0">
        <span className="block text-[13px] text-ink">{label}</span>
        {description && (
          <span className="block text-[11.5px] text-ink/50 mt-0.5">{description}</span>
        )}
      </span>
    </label>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
  id
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: ReactNode;
  description?: string;
  disabled?: boolean;
  id?: string;
}) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <div className="flex items-start justify-between gap-4">
      {(label || description) && (
        <div className="min-w-0">
          {label && <p className="text-[13px] text-ink">{label}</p>}
          {description && (
            <p className="text-[11.5px] text-ink/50 mt-0.5">{description}</p>
          )}
        </div>
      )}
      <button
        type="button"
        id={inputId}
        role="switch"
        aria-checked={checked}
        aria-label={typeof label === 'string' ? label : 'Toggle'}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 disabled:opacity-40 disabled:cursor-not-allowed',
          checked ? 'bg-jade' : 'bg-ink/20'
        )}
      >
        <span
          className={cn(
            'inline-block h-3.5 w-3.5 transform rounded-full bg-paper shadow transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          )}
        />
      </button>
    </div>
  );
}

export function RadioGroup<T extends string>({
  value,
  onChange,
  options,
  name,
  className
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string; description?: string }[];
  name: string;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)} role="radiogroup">
      {options.map((opt) => (
        <label
          key={opt.value}
          className={cn(
            'flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors',
            value === opt.value
              ? 'border-clay/40 bg-clay/5'
              : 'border-ink/12 hover:border-ink/25'
          )}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            onChange={() => onChange(opt.value)}
            className="mt-0.5 accent-[#B3541E]"
          />
          <span className="min-w-0">
            <span className="block text-[13px] font-medium text-ink">{opt.label}</span>
            {opt.description && (
              <span className="block text-[11.5px] text-ink/50 mt-0.5">
                {opt.description}
              </span>
            )}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Inline tag editor used for order/customer tags. */
export function TagInput({
  tags,
  onAdd,
  onRemove,
  suggestions = [],
  placeholder = 'Add tag…'
}: {
  tags: string[];
  onAdd: (tag: string) => void;
  onRemove: (tag: string) => void;
  suggestions?: string[];
  placeholder?: string;
}) {
  const available = suggestions.filter((s) => !tags.includes(s));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full border border-ink/12 bg-cream/70 px-2 py-0.5 text-[11px] text-ink/75"
          >
            {tag}
            <button
              type="button"
              aria-label={`Remove ${tag}`}
              onClick={() => onRemove(tag)}
              className="text-ink/40 hover:text-ink"
            >
              ×
            </button>
          </span>
        ))}
        {tags.length === 0 && <span className="text-[11.5px] text-ink/40">No tags yet.</span>}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem('tag') as HTMLInputElement | null;
          const value = input?.value.trim();
          if (value) {
            onAdd(value);
            if (input) input.value = '';
          }
        }}
        className="flex gap-2"
      >
        <input
          name="tag"
          list="tag-suggestions"
          placeholder={placeholder}
          className={cn(fieldBase, 'h-9 py-1')}
        />
        <datalist id="tag-suggestions">
          {available.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <button
          type="submit"
          className="shrink-0 rounded-md border border-ink/15 px-3 text-[12px] text-ink/70 hover:bg-ink/5"
        >
          Add
        </button>
      </form>
    </div>
  );
}

export function FormGrid({
  children,
  columns = 2,
  className
}: {
  children: ReactNode;
  columns?: 1 | 2 | 3;
  className?: string;
}) {
  const cols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
  }[columns];
  return <div className={cn('grid gap-4', cols, className)}>{children}</div>;
}
