/** Mesmas regras do link público curto — não colidir com rotas da raiz. */
const RESERVED_TENANT_SLUGS = new Set(['app', 'login', 'c', 'agendar']);

export function isTenantSlugAllowed(slug: string): boolean {
  if (slug.length < 2 || slug.length > 128) return false;
  if (RESERVED_TENANT_SLUGS.has(slug)) return false;
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}
