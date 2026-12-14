import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider } from './contexts/AppContext';
import { LandingSite } from './pages/LandingSite';
import { LoginPage } from './pages/LoginPage';
import { PublicLandingPage } from './pages/PublicLandingPage';
import { TiraDuvidasPublicPage } from './pages/TiraDuvidasPublicPage';
import { TrackedWhatsappRedirect } from './pages/TrackedWhatsappRedirect';
import { RegionalSeoGuidePage } from './pages/RegionalSeoGuidePage';
import { OfficeShell } from './pages/office/OfficeShell';
import { OfficeDashboard } from './pages/office/OfficeDashboard';
import { TrackingRequestsPage } from './pages/office/TrackingRequestsPage';
import { CrmPage } from './pages/office/CrmPage';
import { SpecialtyTriagePage } from './pages/office/SpecialtyTriagePage';
import { AiAssistantPage } from './pages/office/AiAssistantPage';
import { PromptMasterPage } from './pages/office/PromptMasterPage';
import { LandingPagesPage } from './pages/office/LandingPagesPage';
import { CampaignsPage } from './pages/office/CampaignsPage';
import { ReportsPage } from './pages/office/ReportsPage';
import { TasksPage } from './pages/office/TasksPage';
import { OfficeSettingsPage, TeamPage } from './pages/office/TeamSettingsPage';
import { AdminMasterPage } from './pages/admin/AdminMasterPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppProvider>
          <Routes>
            {/* Public Institutional Website, Viral Tira-Dúvidas, Regional SEO Guides & Legal Tracked Links */}
            <Route path="/" element={<LandingSite />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/lp/:slug" element={<PublicLandingPage />} />
            <Route path="/tira-duvidas" element={<TiraDuvidasPublicPage />} />
            <Route path="/guia" element={<RegionalSeoGuidePage />} />
            <Route path="/guia/:uf/:cidadeSlug/:areaId" element={<RegionalSeoGuidePage />} />
            <Route path="/w/:code" element={<TrackedWhatsappRedirect />} />

            {/* Multi-Tenant Law Firm Workspace (/app) */}
            <Route path="/app" element={<OfficeShell />}>
              <Route index element={<OfficeDashboard />} />
              <Route path="rastreamento" element={<TrackingRequestsPage />} />
              <Route path="triagem-master" element={<PromptMasterPage />} />
              <Route path="contatos" element={<CrmPage />} />
              <Route path="previdenciario" element={<SpecialtyTriagePage specialty="previdenciario" />} />
              <Route path="trabalhista" element={<SpecialtyTriagePage specialty="trabalhista" />} />
              <Route path="campanhas" element={<CampaignsPage />} />
              <Route path="landing-pages" element={<LandingPagesPage />} />
              <Route path="relatorios" element={<ReportsPage />} />
              <Route path="ia" element={<AiAssistantPage />} />
              <Route path="tarefas" element={<TasksPage />} />
              <Route path="usuarios" element={<TeamPage />} />
              <Route path="configuracoes" element={<OfficeSettingsPage />} />
            </Route>

            {/* Master Administration & Agency Marketing (/admin) */}
            <Route path="/admin" element={<AdminMasterPage />} />
            <Route path="/admin/marketing" element={<AdminMasterPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
