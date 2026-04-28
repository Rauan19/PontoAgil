import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { RequireAuth } from '@/components/RequireAuth';
import { ProfissionalOnly } from '@/components/ProfissionalOnly';
import { AppLayout } from '@/pages/AppLayout';
import { ClienteLayout } from '@/pages/ClienteLayout';
import { ClienteAgendamentosPage } from '@/pages/ClienteAgendamentosPage';
import { ClienteContaPage } from '@/pages/ClienteContaPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { PublicBookingPage } from '@/pages/PublicBookingPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { AgendaPage } from '@/pages/AgendaPage';
import { AgendamentosListPage } from '@/pages/AgendamentosListPage';
import { FaturamentoPage } from '@/pages/FaturamentoPage';
import { ServicosPage } from '@/pages/ServicosPage';
import { ClientesPage } from '@/pages/ClientesPage';
import { EquipePage } from '@/pages/EquipePage';
import { ContaPage } from '@/pages/ContaPage';
import { PublicTenantRoute } from '@/pages/PublicTenantRoute';
import { DisponibilidadePage } from '@/pages/DisponibilidadePage';
import { ConexaoWhatsappPage } from '@/pages/ConexaoWhatsappPage';
import { RelatoriosPage } from '@/pages/RelatoriosPage';
import { PlanosPage } from '@/pages/PlanosPage';
import { PagamentoProPage } from '@/pages/PagamentoProPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/c/:slug" element={<PublicBookingPage />} />
          <Route path="/agendar" element={<Navigate to="/login" replace />} />
          <Route path="/agendar/:slug" element={<PublicTenantRoute />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/app/login" element={<LoginPage />} />
          <Route path="/app/registro" element={<RegisterPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<ProfissionalOnly />}>
              <Route path="/app" element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="agenda" element={<AgendaPage />} />
                <Route path="agendamentos" element={<AgendamentosListPage />} />
                <Route path="faturamento" element={<FaturamentoPage />} />
                <Route path="relatorios" element={<RelatoriosPage />} />
                <Route path="servicos" element={<ServicosPage />} />
                <Route path="clientes" element={<ClientesPage />} />
                <Route path="equipe" element={<EquipePage />} />
                <Route path="disponibilidade" element={<DisponibilidadePage />} />
                <Route path="conexao-whatsapp" element={<ConexaoWhatsappPage />} />
                <Route path="planos" element={<PlanosPage />} />
                <Route path="planos/pagamento-pro" element={<PagamentoProPage />} />
                <Route path="conta" element={<ContaPage />} />
              </Route>
            </Route>

            <Route path="/cliente" element={<ClienteLayout />}>
              <Route index element={<Navigate to="/cliente/agendamentos" replace />} />
              <Route path="agendamentos" element={<ClienteAgendamentosPage />} />
              <Route path="conta" element={<ClienteContaPage />} />
            </Route>
          </Route>
          <Route path="/:slug" element={<PublicTenantRoute />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
