import type { Timestamp } from 'firebase/firestore';

export type OrgStatus = 'active' | 'suspended' | 'trial';
export type PlanId = 'starter' | 'pro' | 'business';
export type LegalSpecialty = 'previdenciario' | 'trabalhista' | 'outros';
export type MemberRole =
  | 'SUPER_ADMIN'
  | 'AGENCY_ADMIN'
  | 'OFFICE_ADMIN'
  | 'LAWYER'
  | 'ASSISTANT'
  | 'VIEWER';

export type LeadStage =
  | 'novo_contato'
  | 'aguardando_atendimento'
  | 'em_atendimento'
  | 'aguardando_analise'
  | 'consulta_realizada'
  | 'contratacao_registrada'
  | 'encerrado';

export type TaskType = 'tarefa' | 'consulta' | 'lembrete';
export type TaskStatus = 'pendente' | 'concluida' | 'cancelada';
export type TaskPriority = 'baixa' | 'media' | 'alta';
export type CampaignChannel = 'google_ads' | 'meta_ads' | 'organico' | 'indicacao' | 'whatsapp';
export type DataOrigin = 'manual' | 'integrado';
export type CampaignStatus = 'planejada' | 'ativa' | 'pausada' | 'encerrada';
export type LandingTemplate = 'previdenciario' | 'trabalhista' | 'institucional' | 'educativo';
export type AssistantType = 'previdenciario' | 'trabalhista' | 'agencia';
export type LgpdRequestType = 'consentimento' | 'acesso' | 'correcao' | 'exclusao';
export type SubscriptionStatus = 'ativa' | 'pendente' | 'cancelada' | 'trial';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  defaultOrgId?: string;
  globalRole: 'SUPER_ADMIN' | 'AGENCY_ADMIN' | 'USER';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  cnpj?: string;
  oabSection?: string;
  email?: string;
  phone?: string;
  city?: string;
  state?: string;
  planId: PlanId;
  status: OrgStatus;
  ownerId: string;
  aiQuotaMonthly: number;
  aiUsedThisMonth: number;
  maxUsers: number;
  maxLeads: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrgMember {
  id: string;
  userId: string;
  orgId: string;
  email: string;
  displayName: string;
  role: MemberRole;
  status: 'active' | 'suspended';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Lead {
  id: string;
  orgId: string;
  fullName: string;
  phone?: string;
  email?: string;
  specialty: LegalSpecialty;
  category: string;
  status: LeadStage;
  source: string;
  campaignId?: string;
  assigneeId?: string;
  assigneeName?: string;
  tags?: string[];
  notes?: string;
  triageSummary?: string;
  preferredChannel?: string;
  consentAccepted: boolean;
  inssRequested?: string;
  inssStatus?: string;
  employmentActive?: string;
  employmentPeriod?: string;
  hasLawsuit?: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TaskItem {
  id: string;
  orgId: string;
  leadId?: string;
  leadName?: string;
  title: string;
  description?: string;
  type: TaskType;
  dueDate: string;
  dueTime?: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId?: string;
  assigneeName?: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface Campaign {
  id: string;
  orgId: string;
  name: string;
  channel: CampaignChannel;
  specialty: LegalSpecialty;
  dataOrigin: DataOrigin;
  status: CampaignStatus;
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  leadsCount: number;
  appointmentsCount: number;
  startDate?: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LandingPageSection {
  title: string;
  content: string;
}

export interface LandingPage {
  id: string;
  orgId: string;
  title: string;
  slug: string;
  template: LandingTemplate;
  specialty: LegalSpecialty;
  headline: string;
  subheadline?: string;
  officeName: string;
  privacyNotice: string;
  sections?: LandingPageSection[];
  published: boolean;
  viewsCount: number;
  submissionsCount: number;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AiInteraction {
  id: string;
  orgId: string;
  userId: string;
  userName: string;
  assistantType: AssistantType;
  purpose: string;
  leadId?: string;
  promptSummary: string;
  responseText: string;
  modelUsed: string;
  createdAt?: Timestamp;
}

export interface ConsentRecord {
  id: string;
  orgId: string;
  subjectName: string;
  subjectEmail?: string;
  requestType: LgpdRequestType;
  status: 'registrado' | 'em_analise' | 'atendido';
  legalBasis: string;
  notes?: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AuditLog {
  id: string;
  orgId: string;
  userId: string;
  userEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  details: string;
  createdAt?: Timestamp;
}

export interface PlanConfig {
  id: PlanId;
  name: string;
  priceMonthly: number;
  maxUsers: number;
  maxLeads: number;
  storageMb: number;
  aiQuotaMonthly: number;
  reportsEnabled: boolean;
  updatedAt?: Timestamp;
}

export interface Subscription {
  id: string;
  orgId: string;
  orgName: string;
  planId: PlanId;
  planName: string;
  priceMonthly: number;
  status: SubscriptionStatus;
  billingMode: 'manual' | 'mercado_pago_pendente';
  dueDate: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DemoRequest {
  id: string;
  fullName: string;
  officeName: string;
  email: string;
  phone: string;
  specialty: string;
  consentAccepted: boolean;
  status: 'novo' | 'contatado' | 'demonstracao_agendada';
  createdAt?: Timestamp;
}

export interface PlatformSettings {
  platformName: string;
  slogan: string;
  aiEnabled: boolean;
  termsOfUse: string;
  privacyPolicy: string;
  updatedAt?: Timestamp;
}

export const PIPELINE_STAGES: {
  id: LeadStage;
  label: string;
  headerBg: string;
  headerText: string;
  dotColor: string;
}[] = [
  { id: 'novo_contato', label: 'Novo contato', headerBg: 'bg-slate-200/80 dark:bg-slate-800', headerText: 'text-slate-900 dark:text-slate-100', dotColor: '#475569' },
  { id: 'aguardando_atendimento', label: 'Aguardando atendimento', headerBg: 'bg-sky-100 dark:bg-sky-950/70', headerText: 'text-sky-950 dark:text-sky-200', dotColor: '#0284C7' },
  { id: 'em_atendimento', label: 'Em atendimento', headerBg: 'bg-amber-100 dark:bg-amber-950/60', headerText: 'text-amber-950 dark:text-amber-200', dotColor: '#D97706' },
  { id: 'aguardando_analise', label: 'Aguardando análise profissional', headerBg: 'bg-violet-100 dark:bg-violet-950/60', headerText: 'text-violet-950 dark:text-violet-200', dotColor: '#7C3AED' },
  { id: 'consulta_realizada', label: 'Consulta realizada', headerBg: 'bg-teal-100 dark:bg-teal-950/60', headerText: 'text-teal-950 dark:text-teal-200', dotColor: '#0D9488' },
  { id: 'contratacao_registrada', label: 'Contratação registrada', headerBg: 'bg-emerald-100 dark:bg-emerald-950/60', headerText: 'text-emerald-950 dark:text-emerald-200', dotColor: '#16A34A' },
  { id: 'encerrado', label: 'Encerrado', headerBg: 'bg-rose-100 dark:bg-rose-950/60', headerText: 'text-rose-950 dark:text-rose-200', dotColor: '#DC2626' },
];

export const PREVIDENCIARIO_CATEGORIES = [
  'Aposentadoria por idade',
  'Aposentadoria por tempo de contribuição',
  'Aposentadoria especial',
  'Benefício por incapacidade',
  'BPC/LOAS',
  'Pensão por morte',
  'Auxílio-acidente',
  'Revisão de benefícios',
  'Outros assuntos previdenciários',
] as const;

export const TRABALHISTA_CATEGORIES = [
  'Rescisão',
  'Verbas rescisórias',
  'Horas extras',
  'FGTS',
  'Férias',
  '13º salário',
  'Acidente de trabalho',
  'Assédio',
  'Reconhecimento de vínculo',
  'Outros assuntos trabalhistas',
] as const;

export const ROLE_LABELS: Record<MemberRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  AGENCY_ADMIN: 'Admin da Agência',
  OFFICE_ADMIN: 'Admin do Escritório',
  LAWYER: 'Advogado',
  ASSISTANT: 'Assistente',
  VIEWER: 'Visualizador',
};

export const CHANNEL_LABELS: Record<CampaignChannel, string> = {
  google_ads: 'Google Ads',
  meta_ads: 'Meta Ads',
  organico: 'Busca Orgânica / SEO',
  indicacao: 'Indicação',
  whatsapp: 'WhatsApp Institucional',
};

export const DEFAULT_PLANS: PlanConfig[] = [
  {
    id: 'starter',
    name: 'STARTER',
    priceMonthly: 49.9,
    maxUsers: 3,
    maxLeads: 300,
    storageMb: 1024,
    aiQuotaMonthly: 50,
    reportsEnabled: true,
  },
  {
    id: 'pro',
    name: 'PRO',
    priceMonthly: 99.9,
    maxUsers: 10,
    maxLeads: 2000,
    storageMb: 5120,
    aiQuotaMonthly: 250,
    reportsEnabled: true,
  },
  {
    id: 'business',
    name: 'BUSINESS',
    priceMonthly: 199.9,
    maxUsers: 50,
    maxLeads: 10000,
    storageMb: 20480,
    aiQuotaMonthly: 1000,
    reportsEnabled: true,
  },
];

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value || 0);
}

export function formatDateBR(ts?: Timestamp | string | null): string {
  if (!ts) return '—';
  if (typeof ts === 'string') {
    const parsed = new Date(ts);
    if (Number.isNaN(parsed.getTime())) return ts;
    return parsed.toLocaleDateString('pt-BR');
  }
  return ts.toDate().toLocaleDateString('pt-BR');
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
