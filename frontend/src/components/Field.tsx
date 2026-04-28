import type { FocusEvent, ChangeEvent, InputHTMLAttributes, ReactNode } from 'react';
import styles from './Field.module.css';
import {
  formatEmailInput,
  formatPersonNameTyping,
  formatPhoneBR,
  formatSlugInput,
  normalizePersonName,
  normalizeSlug,
} from '@/lib/input-format';

export type FieldInputFormat = 'phone' | 'email' | 'personName' | 'slug';

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  /** Aplica máscara / normalização no digitar e no blur quando fizer sentido. */
  inputFormat?: FieldInputFormat;
};

export function Field({
  label,
  hint,
  error,
  id,
  className = '',
  inputFormat,
  onChange,
  onBlur,
  value,
  placeholder,
  ...rest
}: Props) {
  const fid = id ?? rest.name;

  function applyFormat(next: string): string {
    if (inputFormat === 'phone') return formatPhoneBR(next);
    if (inputFormat === 'email') return formatEmailInput(next);
    if (inputFormat === 'personName') return formatPersonNameTyping(next);
    if (inputFormat === 'slug') return formatSlugInput(next);
    return next;
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const next = applyFormat(e.target.value);
    if (onChange) {
      const ev = {
        ...e,
        target: { ...e.target, value: next },
        currentTarget: { ...e.currentTarget, value: next },
      } as ChangeEvent<HTMLInputElement>;
      onChange(ev);
    }
  }

  function handleBlur(e: FocusEvent<HTMLInputElement>) {
    if (onChange && inputFormat === 'personName') {
      const cleaned = normalizePersonName(String(value ?? ''));
      if (cleaned !== value) {
        const ev = {
          ...e,
          target: { ...e.target, value: cleaned },
          currentTarget: { ...e.currentTarget, value: cleaned },
        } as ChangeEvent<HTMLInputElement>;
        onChange(ev);
      }
    }
    if (onChange && inputFormat === 'email') {
      const cleaned = formatEmailInput(String(value ?? '')).trim();
      if (cleaned !== value) {
        const ev = {
          ...e,
          target: { ...e.target, value: cleaned },
          currentTarget: { ...e.currentTarget, value: cleaned },
        } as ChangeEvent<HTMLInputElement>;
        onChange(ev);
      }
    }
    if (onChange && inputFormat === 'phone') {
      const cleaned = formatPhoneBR(String(value ?? ''));
      if (cleaned !== value) {
        const ev = {
          ...e,
          target: { ...e.target, value: cleaned },
          currentTarget: { ...e.currentTarget, value: cleaned },
        } as ChangeEvent<HTMLInputElement>;
        onChange(ev);
      }
    }
    if (onChange && inputFormat === 'slug') {
      const cleaned = normalizeSlug(String(value ?? ''));
      if (cleaned !== value) {
        const ev = {
          ...e,
          target: { ...e.target, value: cleaned },
          currentTarget: { ...e.currentTarget, value: cleaned },
        } as ChangeEvent<HTMLInputElement>;
        onChange(ev);
      }
    }
    onBlur?.(e);
  }

  const ph =
    placeholder ??
    (inputFormat === 'phone'
      ? '(00) 00000-0000'
      : inputFormat === 'email'
        ? 'nome@email.com'
        : inputFormat === 'slug'
          ? 'minha-barbearia'
          : undefined);

  return (
    <div className={`${styles.wrap} ${className}`}>
      <label className={styles.label} htmlFor={fid}>
        {label}
      </label>
      <input
        id={fid}
        className={`${styles.input} ${error ? styles.input_error : ''}`}
        {...rest}
        inputMode={
          inputFormat === 'phone'
            ? 'numeric'
            : inputFormat === 'email'
              ? 'email'
              : inputFormat === 'slug'
                ? 'text'
                : rest.inputMode
        }
        spellCheck={inputFormat === 'slug' ? false : rest.spellCheck}
        autoCapitalize={
          inputFormat === 'personName'
            ? 'words'
            : inputFormat === 'email' || inputFormat === 'slug'
              ? 'none'
              : rest.autoCapitalize
        }
        autoComplete={rest.autoComplete ?? (inputFormat === 'phone' ? 'tel-national' : undefined)}
        placeholder={ph}
        value={value}
        onChange={inputFormat ? handleChange : onChange}
        onBlur={inputFormat ? handleBlur : onBlur}
      />
      {error ? <p className={styles.error}>{error}</p> : hint ? <p className={styles.hint}>{hint}</p> : null}
    </div>
  );
}
