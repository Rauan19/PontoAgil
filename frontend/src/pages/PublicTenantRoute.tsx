import { Navigate, useParams } from 'react-router-dom';
import { isPublicTenantSlug } from '@/lib/input-format';
import { PublicBookingPage } from '@/pages/PublicBookingPage';

/**
 * Rotas `/:slug` e `/agendar/:slug` — cliente cola o link na barra do navegador e cai direto no agendamento.
 * Segmentos inválidos ou reservados redirecionam ao início.
 */
export function PublicTenantRoute() {
  const raw = useParams().slug ?? '';
  const slug = decodeURIComponent(raw);
  if (!isPublicTenantSlug(slug)) {
    return <Navigate to="/" replace />;
  }
  return <PublicBookingPage />;
}
