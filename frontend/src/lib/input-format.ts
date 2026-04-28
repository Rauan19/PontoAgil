/** Apenas dígitos. */
export function digitsOnly(s: string): string {
  return s.replace(/\D/g, '');
}

/**
 * Máscara telefone BR: (XX) XXXXX-XXXX ou (XX) XXXX-XXXX (até 11 dígitos).
 */
export function formatPhoneBR(raw: string): string {
  const d = digitsOnly(raw).slice(0, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function phoneDigits(formatted: string): string {
  return digitsOnly(formatted);
}

export function isPhoneComplete(formatted: string): boolean {
  const n = digitsOnly(formatted).length;
  return n >= 10 && n <= 11;
}

/** E-mail: minúsculas e sem espaços. */
export function formatEmailInput(raw: string): string {
  return raw.toLowerCase().replace(/\s/g, '');
}

/** Nome: evita espaços duplos no meio da digitação. */
export function formatPersonNameTyping(raw: string): string {
  return raw.replace(/\s{2,}/g, ' ');
}

/** Nome: trim + espaços simples (após blur ou envio). */
export function normalizePersonName(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ');
}

/**
 * Slug da URL da barbearia: minúsculas, hífen, sem caracteres estranhos.
 */
export function formatSlugInput(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-');
}

/** Slug sem hífens sobrando nas pontas. */
export function normalizeSlug(raw: string): string {
  return formatSlugInput(raw).replace(/^-+|-+$/g, '');
}

/** Slugs reservados — não são rotas públicas na raiz (`/:slug`). */
const RESERVED_ROOT_SLUGS = new Set(['app', 'login', 'c', 'agendar']);

/**
 * Indica se o segmento pode ser o slug público da barbearia na URL curta `/:slug`.
 */
export function isPublicTenantSlug(raw: string): boolean {
  const s = raw.trim().toLowerCase();
  if (!s || s.length > 128 || RESERVED_ROOT_SLUGS.has(s)) return false;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
}

/**
 * Slug da barbearia a partir do que o cliente cola ou digita.
 * Aceita: `minha-loja`, `/agendar/minha-loja`, `/c/minha-loja`, URLs completas com esses caminhos.
 */
export function slugFromBookingLink(raw: string): string {
  const t = raw.trim();
  if (!t) return '';
  try {
    if (/^https?:\/\//i.test(t)) {
      const u = new URL(t);
      const segs = u.pathname.split('/').filter(Boolean);
      const ai = segs.findIndex((x) => x.toLowerCase() === 'agendar');
      if (ai >= 0 && segs[ai + 1]) return normalizeSlug(segs[ai + 1]);
      const ci = segs.findIndex((x) => x.toLowerCase() === 'c');
      if (ci >= 0 && segs[ci + 1]) return normalizeSlug(segs[ci + 1]);
      const last = segs[segs.length - 1];
      return last ? normalizeSlug(last) : '';
    }
  } catch {
    /* URL inválida — segue para os outros formatos */
  }
  const agendarPath = t.match(/(?:^|\/)agendar\/([^/?#]+)/i);
  if (agendarPath?.[1]) return normalizeSlug(decodeURIComponent(agendarPath[1]));
  const pathMatch = t.match(/(?:^|\/)c\/([^/?#]+)/i);
  if (pathMatch?.[1]) return normalizeSlug(decodeURIComponent(pathMatch[1]));
  return normalizeSlug(t);
}
