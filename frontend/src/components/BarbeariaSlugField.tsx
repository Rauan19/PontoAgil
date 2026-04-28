import { useCallback, useEffect, useRef, useState } from 'react';
import { Field } from '@/components/Field';
import { publicBuscarBarbearias } from '@/api/public';
import { normalizeSlug, slugFromBookingLink } from '@/lib/input-format';
import styles from './BarbeariaSlugField.module.css';

type Hit = { slug: string; nome: string };

type Props = {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

export function BarbeariaSlugField({ id, label, hint, value, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const normalizePaste = useCallback(
    (raw: string) => slugFromBookingLink(raw) || normalizeSlug(raw),
    [],
  );

  useEffect(() => {
    const t = value.trim();
    if (t.length < 2) {
      setItems([]);
      setOpen(false);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const r = await publicBuscarBarbearias(t);
        if (cancelled) return;
        setItems(r);
        setOpen(true);
      } catch {
        if (cancelled) return;
        setItems([]);
        setOpen(false);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    function onDocMouseDown(ev: MouseEvent) {
      if (!wrapRef.current?.contains(ev.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onDocMouseDown);
    return () => document.removeEventListener('mousedown', onDocMouseDown);
  }, []);

  function pick(slug: string) {
    onChange(slug);
    setOpen(false);
  }

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <Field
        id={id}
        name={id}
        label={label}
        {...(hint ? { hint } : {})}
        value={value}
        placeholder="Slug ou nome da loja"
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const n = normalizePaste(value);
          if (n && n !== value) onChange(n);
        }}
        autoComplete="off"
        disabled={disabled}
        onFocus={() => {
          if (value.trim().length >= 2) setOpen(true);
        }}
      />
      {open && !disabled ? (
        <ul className={styles.list} role="listbox" aria-label="Barbearias encontradas">
          {loading ? (
            <li className={styles.loading}>Buscando…</li>
          ) : items.length === 0 ? (
            <li className={styles.empty}>Nenhuma loja.</li>
          ) : (
            items.map((it) => (
              <li key={it.slug} role="presentation">
                <button
                  type="button"
                  role="option"
                  className={styles.item}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(it.slug);
                  }}
                >
                  <span className={styles.nome}>{it.nome}</span>
                  <span className={styles.slug}>{it.slug}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
