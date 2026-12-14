-- =============================================================================
-- JURÍDICO LEADS AI — Multi-Tenant PostgreSQL Schema + Row Level Security (RLS)
-- Migration: 001_multitenant_rls.sql
-- Compliance: LGPD (Lei nº 13.709/2018) & Provimento 205/2021 OAB
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

-- -----------------------------------------------------------------------------
-- 1. ENUMS
-- -----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE org_status AS ENUM ('active', 'suspended', 'trial');
  CREATE TYPE app_role AS ENUM (
    'SUPER_ADMIN',
    'AGENCY_ADMIN',
    'OFFICE_ADMIN',
    'LAWYER',
    'ASSISTANT',
    'VIEWER'
  );
  CREATE TYPE legal_specialty AS ENUM ('previdenciario', 'trabalhista', 'outros');
  CREATE TYPE lead_stage AS ENUM (
    'novo_contato',
    'aguardando_atendimento',
    'em_atendimento',
    'aguardando_analise',
    'consulta_realizada',
    'contratacao_registrada',
    'encerrado'
  );
  CREATE TYPE subscription_status AS ENUM ('ativa', 'pendente', 'cancelada', 'trial');
  CREATE TYPE data_origin_type AS ENUM ('manual', 'integrado');
  CREATE TYPE lgpd_request_type AS ENUM ('consentimento', 'acesso', 'correcao', 'exclusao');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- -----------------------------------------------------------------------------
-- 2. CORE TABLES (ALL 26 REQUIRED ENTITIES + CLIENTES / PROCESSOS)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plans (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price_monthly NUMERIC(10,2) NOT NULL CHECK (price_monthly >= 0),
  max_users INTEGER NOT NULL DEFAULT 3,
  max_leads INTEGER NOT NULL DEFAULT 500,
  storage_mb INTEGER NOT NULL DEFAULT 1024,
  ai_monthly_quota INTEGER NOT NULL DEFAULT 100,
  reports_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 160),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  cnpj TEXT,
  oab_section TEXT,
  email CITEXT,
  phone TEXT,
  city TEXT,
  state CHAR(2),
  plan_id TEXT NOT NULL REFERENCES plans(id) DEFAULT 'starter',
  status org_status NOT NULL DEFAULT 'active',
  specialties legal_specialty[] NOT NULL DEFAULT ARRAY['previdenciario','trabalhista']::legal_specialty[],
  ai_used_month INTEGER NOT NULL DEFAULT 0 CHECK (ai_used_month >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY, -- references auth.users(id)
  email CITEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 160),
  oab_number TEXT,
  phone TEXT,
  avatar_url TEXT,
  is_super_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roles (
  code app_role PRIMARY KEY,
  label TEXT NOT NULL,
  description TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_code app_role NOT NULL REFERENCES roles(code) ON DELETE CASCADE,
  resource TEXT NOT NULL,
  action TEXT NOT NULL,
  UNIQUE(role_code, resource, action)
);

CREATE TABLE IF NOT EXISTS memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'ASSISTANT',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(organization_id, user_id)
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES plans(id),
  status subscription_status NOT NULL DEFAULT 'ativa',
  billing_mode TEXT NOT NULL DEFAULT 'manual',
  price_monthly NUMERIC(10,2) NOT NULL,
  due_date DATE NOT NULL,
  renewed_at TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaigns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  channel TEXT NOT NULL,
  specialty legal_specialty NOT NULL DEFAULT 'previdenciario',
  data_origin data_origin_type NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'ativa',
  budget NUMERIC(12,2) NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS campaign_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  metric_date DATE NOT NULL,
  data_origin data_origin_type NOT NULL DEFAULT 'manual',
  investment NUMERIC(12,2) NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  leads_received INTEGER NOT NULL DEFAULT 0,
  appointments_recorded INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(campaign_id, metric_date, data_origin)
);

CREATE TABLE IF NOT EXISTS landing_pages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  template TEXT NOT NULL,
  specialty legal_specialty NOT NULL DEFAULT 'previdenciario',
  headline TEXT NOT NULL,
  subheadline TEXT,
  sections JSONB NOT NULL DEFAULT '[]'::jsonb,
  form_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  privacy_notice TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  views_count INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lead_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  source_id UUID REFERENCES lead_sources(id),
  campaign_id UUID REFERENCES campaigns(id),
  landing_page_id UUID REFERENCES landing_pages(id),
  assignee_id UUID REFERENCES profiles(id),
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 160),
  email CITEXT,
  phone TEXT,
  specialty legal_specialty NOT NULL DEFAULT 'previdenciario',
  category TEXT NOT NULL,
  stage lead_stage NOT NULL DEFAULT 'novo_contato',
  source_label TEXT NOT NULL DEFAULT 'Cadastro manual',
  tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  notes TEXT,
  admin_summary TEXT,
  preferred_channel TEXT,
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Clientes (Contratações formalizadas pelo advogado) & Processos
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id),
  full_name TEXT NOT NULL,
  cpf_masked TEXT,
  email CITEXT,
  phone TEXT,
  responsible_lawyer_id UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS legal_cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  case_number TEXT,
  specialty legal_specialty NOT NULL,
  court TEXT,
  status TEXT NOT NULL DEFAULT 'em_andamento',
  responsible_lawyer_id UUID REFERENCES profiles(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lead_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES profiles(id),
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS triage_forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  specialty legal_specialty NOT NULL,
  title TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS triage_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  form_id UUID NOT NULL REFERENCES triage_forms(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  field_type TEXT NOT NULL DEFAULT 'text',
  options JSONB,
  is_required BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS triage_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  form_id UUID REFERENCES triage_forms(id),
  answers JSONB NOT NULL,
  admin_summary TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  assignee_id UUID REFERENCES profiles(id),
  title TEXT NOT NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  channel TEXT NOT NULL DEFAULT 'video',
  status TEXT NOT NULL DEFAULT 'agendada',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  assignee_id UUID REFERENCES profiles(id),
  title TEXT NOT NULL,
  description TEXT,
  due_date TIMESTAMPTZ,
  priority TEXT NOT NULL DEFAULT 'media',
  status TEXT NOT NULL DEFAULT 'pendente',
  created_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES profiles(id),
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
  legal_basis TEXT NOT NULL,
  retention_until DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS consent_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  subject_name TEXT NOT NULL,
  subject_email CITEXT,
  request_type lgpd_request_type NOT NULL DEFAULT 'consentimento',
  legal_basis TEXT NOT NULL,
  privacy_version TEXT NOT NULL DEFAULT '1.0',
  status TEXT NOT NULL DEFAULT 'registrado',
  ip_hash TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  period_month TEXT NOT NULL, -- YYYY-MM
  requests_count INTEGER NOT NULL DEFAULT 0,
  tokens_estimated INTEGER NOT NULL DEFAULT 0,
  UNIQUE(organization_id, period_month)
);

CREATE TABLE IF NOT EXISTS ai_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id),
  lead_id UUID REFERENCES leads(id) ON DELETE SET NULL,
  assistant_type TEXT NOT NULL CHECK (assistant_type IN ('previdenciario', 'trabalhista', 'agencia')),
  model_used TEXT NOT NULL,
  purpose TEXT NOT NULL,
  prompt_summary TEXT NOT NULL,
  result_text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  actor_id UUID REFERENCES profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google_ads', 'meta_ads', 'google_analytics', 'gtm', 'whatsapp_business', 'mercado_pago')),
  is_configured BOOLEAN NOT NULL DEFAULT FALSE,
  config_public JSONB NOT NULL DEFAULT '{}'::jsonb, -- NEVER store private secrets here
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(organization_id, provider)
);

-- -----------------------------------------------------------------------------
-- 3. PERFORMANCE INDEXES
-- -----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_memberships_user_org ON memberships (user_id, organization_id) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_leads_org_stage ON leads (organization_id, stage, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_org_specialty ON leads (organization_id, specialty);
CREATE INDEX IF NOT EXISTS idx_clients_org ON clients (organization_id);
CREATE INDEX IF NOT EXISTS idx_cases_org_client ON legal_cases (organization_id, client_id);
CREATE INDEX IF NOT EXISTS idx_tasks_org_due ON tasks (organization_id, status, due_date);
CREATE INDEX IF NOT EXISTS idx_campaigns_org ON campaigns (organization_id, status);
CREATE INDEX IF NOT EXISTS idx_ai_interactions_org ON ai_interactions (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_org ON audit_logs (organization_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 4. UPDATED_AT TRIGGER & SECURE RLS HELPER FUNCTIONS
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND is_super_admin = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION is_org_member(target_org UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships
    WHERE organization_id = target_org
      AND user_id = auth.uid()
      AND is_active = TRUE
  );
$$;

CREATE OR REPLACE FUNCTION has_org_role(target_org UUID, allowed_roles app_role[])
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM memberships
    WHERE organization_id = target_org
      AND user_id = auth.uid()
      AND is_active = TRUE
      AND role = ANY(allowed_roles)
  );
$$;

-- -----------------------------------------------------------------------------
-- 5. ENABLE ROW LEVEL SECURITY (RLS) ON ALL TABLES
-- -----------------------------------------------------------------------------
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE campaign_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE landing_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE legal_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE lead_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE triage_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE triage_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE triage_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE integrations ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- 6. STRICT MULTI-TENANT RLS POLICIES (ZERO CROSS-TENANT ACCESS)
-- -----------------------------------------------------------------------------
-- Plans: public read, super admin write
CREATE POLICY plans_read_all ON plans FOR SELECT USING (TRUE);
CREATE POLICY plans_admin_write ON plans FOR ALL USING (is_super_admin()) WITH CHECK (is_super_admin());

-- Organizations: members read own org, super admin / agency admin full access
CREATE POLICY org_select ON organizations FOR SELECT
  USING (is_super_admin() OR is_org_member(id));
CREATE POLICY org_update ON organizations FOR UPDATE
  USING (is_super_admin() OR has_org_role(id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN']::app_role[]))
  WITH CHECK (is_super_admin() OR has_org_role(id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN']::app_role[]));
CREATE POLICY org_insert ON organizations FOR INSERT
  WITH CHECK (is_super_admin());

-- Profiles: own profile or super admin only (PII protection)
CREATE POLICY profiles_select ON profiles FOR SELECT
  USING (id = auth.uid() OR is_super_admin());
CREATE POLICY profiles_update_own ON profiles FOR UPDATE
  USING (id = auth.uid() OR is_super_admin())
  WITH CHECK (
    (id = auth.uid() AND is_super_admin = (SELECT p.is_super_admin FROM profiles p WHERE p.id = auth.uid()))
    OR is_super_admin()
  );

-- Memberships: strict org boundary
CREATE POLICY memberships_select ON memberships FOR SELECT
  USING (is_super_admin() OR is_org_member(organization_id));
CREATE POLICY memberships_manage ON memberships FOR ALL
  USING (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN']::app_role[]))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN']::app_role[]));

-- Leads: strict org isolation + RBAC (VIEWER is read-only)
CREATE POLICY leads_select ON leads FOR SELECT
  USING (is_super_admin() OR is_org_member(organization_id));
CREATE POLICY leads_insert ON leads FOR INSERT
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN','LAWYER','ASSISTANT']::app_role[]));
CREATE POLICY leads_update ON leads FOR UPDATE
  USING (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN','LAWYER','ASSISTANT']::app_role[]))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN','LAWYER','ASSISTANT']::app_role[]));
CREATE POLICY leads_delete ON leads FOR DELETE
  USING (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN']::app_role[]));

-- Clients & Legal Cases: strict org isolation (only OFFICE_ADMIN & LAWYER manage legal cases)
CREATE POLICY clients_select ON clients FOR SELECT
  USING (is_super_admin() OR is_org_member(organization_id));
CREATE POLICY clients_write ON clients FOR ALL
  USING (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','LAWYER']::app_role[]))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','LAWYER']::app_role[]));

CREATE POLICY cases_select ON legal_cases FOR SELECT
  USING (is_super_admin() OR is_org_member(organization_id));
CREATE POLICY cases_write ON legal_cases FOR ALL
  USING (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','LAWYER']::app_role[]))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','LAWYER']::app_role[]));

-- Generic strict org isolation for operational tables
CREATE POLICY tasks_org_isolation ON tasks FOR ALL
  USING (is_super_admin() OR is_org_member(organization_id))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN','LAWYER','ASSISTANT']::app_role[]));

CREATE POLICY appointments_org_isolation ON appointments FOR ALL
  USING (is_super_admin() OR is_org_member(organization_id))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN','LAWYER','ASSISTANT']::app_role[]));

CREATE POLICY campaigns_org_isolation ON campaigns FOR ALL
  USING (is_super_admin() OR is_org_member(organization_id))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN']::app_role[]));

CREATE POLICY landing_pages_public_select ON landing_pages FOR SELECT
  USING (is_published = TRUE OR is_super_admin() OR is_org_member(organization_id));
CREATE POLICY landing_pages_org_write ON landing_pages FOR ALL
  USING (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN']::app_role[]))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','AGENCY_ADMIN']::app_role[]));

CREATE POLICY consents_org_isolation ON consent_records FOR ALL
  USING (is_super_admin() OR is_org_member(organization_id))
  WITH CHECK (is_super_admin() OR has_org_role(organization_id, ARRAY['OFFICE_ADMIN','LAWYER','ASSISTANT']::app_role[]));

CREATE POLICY ai_interactions_org_isolation ON ai_interactions FOR ALL
  USING (is_super_admin() OR is_org_member(organization_id))
  WITH CHECK (is_super_admin() OR (is_org_member(organization_id) AND user_id = auth.uid()));

CREATE POLICY audit_logs_select ON audit_logs FOR SELECT
  USING (is_super_admin() OR (organization_id IS NOT NULL AND has_org_role(organization_id, ARRAY['OFFICE_ADMIN']::app_role[])));
CREATE POLICY audit_logs_insert ON audit_logs FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- -----------------------------------------------------------------------------
-- 7. SEED INITIAL SAAS PLANS
-- -----------------------------------------------------------------------------
INSERT INTO plans (id, name, price_monthly, max_users, max_leads, storage_mb, ai_monthly_quota, features)
VALUES
  ('starter', 'STARTER', 49.90, 3, 300, 1024, 50, '["CRM Kanban completo","Módulos Previdenciário e Trabalhista","2 Landing Pages","50 análises IA/mês"]'::jsonb),
  ('pro', 'PRO', 99.90, 10, 2000, 5120, 250, '["Tudo do Starter","10 usuários","Landing Pages ilimitadas","250 análises IA/mês","Exportação CSV e PDF"]'::jsonb),
  ('business', 'BUSINESS', 199.90, 50, 10000, 20480, 1000, '["Tudo do Pro","Operação de Agência dedicada","1.000 análises IA/mês","Auditoria LGPD avançada","Suporte prioritário"]'::jsonb)
ON CONFLICT (id) DO NOTHING;
