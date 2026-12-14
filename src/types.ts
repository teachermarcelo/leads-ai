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
export type AssistantType = 'previdenciario' | 'trabalhista' | 'agencia' | 'prompt_master_2';
export type LgpdRequestType = 'consentimento' | 'acesso' | 'correcao' | 'exclusao';
export type SubscriptionStatus = 'ativa' | 'pendente' | 'cancelada' | 'trial';
export type InboundChannel =
  | 'tira_duvidas'
  | 'whatsapp_link'
  | 'landing_page'
  | 'formulario_interno'
  | 'manual';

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
  city?: string;
  state?: string;
  inboundChannel?: InboundChannel;
  whatsappRef?: string;
  utmSource?: string;
  utmCampaign?: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface TrackedLink {
  id: string;
  orgId: string;
  code: string;
  title: string;
  officeName: string;
  legalArea: string;
  topic: string;
  city: string;
  state: string;
  whatsappPhone: string;
  prefilledMessage: string;
  clicksCount: number;
  active: boolean;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PublicInquiry {
  id: string;
  orgId?: string;
  fullName: string;
  whatsapp: string;
  email?: string;
  city: string;
  state: string;
  legalArea: string;
  topic: string;
  question: string;
  aiClaritySummary?: string;
  sourceChannel: 'tira_duvidas_viral' | 'whatsapp_rastreado' | 'busca_regional';
  referralCode?: string;
  utmSource?: string;
  consentAccepted: boolean;
  status: 'novo' | 'em_triagem' | 'convertido_crm';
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

export const INBOUND_CHANNEL_LABELS: Record<InboundChannel, string> = {
  tira_duvidas: 'Tira-Dúvidas Viral',
  whatsapp_link: 'WhatsApp Rastreado',
  landing_page: 'Landing Page',
  formulario_interno: 'Triagem Interna',
  manual: 'Cadastro Manual',
};

export interface BroadLegalAreaConfig {
  id: string;
  label: string;
  specialty: LegalSpecialty;
  topics: string[];
  samplePain: string;
}

export const BROAD_LEGAL_AREAS: BroadLegalAreaConfig[] = [
  {
    id: 'previdenciario',
    label: 'Direito Previdenciário (INSS)',
    specialty: 'previdenciario',
    topics: [
      'Auxílio-doença / Incapacidade negado',
      'Aposentadoria por idade ou tempo',
      'BPC/LOAS (Idoso ou PcD)',
      'Pensão por morte',
      'Revisão de benefício / CNIS',
      'Aposentadoria especial (insalubridade)',
    ],
    samplePain: 'Tive meu benefício por incapacidade indeferido no INSS mesmo com laudos médicos.',
  },
  {
    id: 'trabalhista',
    label: 'Direito Trabalhista',
    specialty: 'trabalhista',
    topics: [
      'Rescisão e verbas rescisórias atrasadas',
      'Trabalho sem carteira assinada (vínculo)',
      'Horas extras e adicional noturno',
      'Acidente de trabalho ou doença ocupacional',
      'FGTS não depositado / Rescisão indireta',
      'Assédio moral ou cobrança abusiva',
    ],
    samplePain: 'Fui demitido sem justa causa e a empresa não pagou as verbas rescisórias nem o FGTS.',
  },
  {
    id: 'consumidor',
    label: 'Direito do Consumidor',
    specialty: 'outros',
    topics: [
      'Negativação indevida (SPC/Serasa)',
      'Voo cancelado ou extravio de bagagem',
      'Corte indevido de energia ou água',
      'Compra online não entregue / Golpe Pix',
      'Cobrança abusiva de telefonia ou banco',
    ],
    samplePain: 'Colocaram meu nome no Serasa por uma dívida que eu já paguei ou não reconheço.',
  },
  {
    id: 'saude',
    label: 'Direito à Saúde e Planos',
    specialty: 'outros',
    topics: [
      'Negativa de cirurgia ou exame pelo plano',
      'Reajuste abusivo de mensalidade',
      'Medicamento de alto custo (Plano ou SUS)',
      'Terapias TEA / Autismo negadas',
      'Cancelamento unilateral do plano',
    ],
    samplePain: 'O plano de saúde negou um exame/cirurgia urgente mesmo com pedido do médico.',
  },
  {
    id: 'familia',
    label: 'Direito de Família e Sucessões',
    specialty: 'outros',
    topics: [
      'Pensão alimentícia (pedido ou revisão)',
      'Divórcio consensual ou litigioso',
      'Guarda de filhos e convivência',
      'Inventário e partilha de bens',
      'Reconhecimento de união estável',
    ],
    samplePain: 'Preciso entender como funciona o pedido ou revisão de pensão alimentícia e guarda.',
  },
  {
    id: 'bancario',
    label: 'Direito Bancário e Contratos',
    specialty: 'outros',
    topics: [
      'Empréstimo consignado não autorizado',
      'Superendividamento e revisão de juros',
      'Bloqueio indevido de conta bancária',
      'Fraude em cartão de crédito ou boleto',
      'Busca e apreensão de veículo',
    ],
    samplePain: 'Estão descontando no meu benefício um empréstimo consignado que eu não contratei.',
  },
  {
    id: 'imobiliario',
    label: 'Direito Imobiliário e Cível',
    specialty: 'outros',
    topics: [
      'Atraso na entrega de imóvel na planta',
      'Problemas com aluguel, despejo ou caução',
      'Regularização de imóvel e usucapião',
      'Distrato imobiliário e devolução de valores',
      'Conflitos de condomínio ou vizinhança',
    ],
    samplePain: 'A construtora atrasou a entrega do imóvel e quero saber quais documentos reunir.',
  },
  {
    id: 'empresarial',
    label: 'Direito Empresarial / MEI',
    specialty: 'outros',
    topics: [
      'Cobrança de contratos e inadimplência',
      'Defesa trabalhista preventiva para empresas',
      'Revisão de contratos comerciais e societários',
      'Registro de marca e proteção de negócio',
      'Recuperação de crédito e dissolução societária',
    ],
    samplePain: 'Preciso estruturar contratos comerciais e prevenir riscos trabalhistas na minha empresa.',
  },
  {
    id: 'civel',
    label: 'Direito Cível, Contratos e Indenizações',
    specialty: 'outros',
    topics: [
      'Descumprimento de contrato e cobrança de valores',
      'Indenização por danos materiais e morais',
      'Responsabilidade civil e acidentes',
      'Revisão ou rescisão de contratos particulares',
      'Ações de obrigação de fazer ou não fazer',
    ],
    samplePain: 'Assinei um contrato que não foi cumprido pela outra parte e tive prejuízo financeiro.',
  },
  {
    id: 'criminal',
    label: 'Direito Criminal / Penal',
    specialty: 'outros',
    topics: [
      'Defesa em inquérito policial ou intimação',
      'Habeas corpus e liberdade provisória',
      'Crimes contra a honra (calúnia, injúria, difamação)',
      'Estelionato, golpes e queixa-crime',
      'Execução penal e progressão de regime',
    ],
    samplePain: 'Recebi uma intimação policial ou preciso entender como funciona uma defesa criminal.',
  },
  {
    id: 'tributario',
    label: 'Direito Tributário e Fiscal',
    specialty: 'outros',
    topics: [
      'Execução fiscal e bloqueio de bens/contas',
      'Parcelamento e revisão de dívida ativa (PGFN/Estado/Município)',
      'Recuperação de impostos pagos a maior',
      'Isenção de Imposto de Renda por doença grave',
      'Defesa de auto de infração fiscal',
    ],
    samplePain: 'Tenho cobrança de dívida ativa ou quero saber sobre isenção de Imposto de Renda.',
  },
  {
    id: 'transito',
    label: 'Direito de Trânsito e Seguros',
    specialty: 'outros',
    topics: [
      'Suspensão ou cassação de CNH e recurso de multa',
      'Lei Seca (bafômetro) e defesa administrativa',
      'Acidente de trânsito com danos materiais ou lesões',
      'Negativa de indenização de seguro automotivo ou de vida',
    ],
    samplePain: 'Recebi notificação de suspensão da CNH ou tive negativa de seguro após acidente.',
  },
  {
    id: 'digital',
    label: 'Direito Digital, Golpes Online e LGPD',
    specialty: 'outros',
    topics: [
      'Golpe do Pix, invasão de conta e fraude bancária digital',
      'Conta invadida ou bloqueada (Instagram, WhatsApp, Mercado Livre)',
      'Remoção de conteúdo ofensivo e exposição indevida na internet',
      'Vazamento de dados pessoais e adequação LGPD',
    ],
    samplePain: 'Caí em um golpe online / tive minha conta comercial invadida e preciso de orientação.',
  },
  {
    id: 'administrativo',
    label: 'Direito Administrativo e Servidores',
    specialty: 'outros',
    topics: [
      'Concurso público (eliminação, nomeação ou recurso)',
      'Processo administrativo disciplinar (PAD) de servidor',
      'Aposentadoria e revisão de vantagens de servidor público',
      'Licitações e contratos com órgãos públicos',
    ],
    samplePain: 'Sou servidor ou candidato em concurso público e preciso entender meus direitos.',
  },
  {
    id: 'agrario',
    label: 'Direito Agrário e Ambiental',
    specialty: 'outros',
    topics: [
      'Contratos de arrendamento e parceria rural',
      'Crédito rural, alongamento de dívida agrícola e CPR',
      'Regularização fundiária, georreferenciamento e CAR',
      'Defesa em multa ou embargo ambiental',
    ],
    samplePain: 'Preciso de clareza sobre contrato rural, dívida agrícola ou regularização de terra.',
  },
  {
    id: 'outra',
    label: 'Outra Área Jurídica (Digitar Livremente)',
    specialty: 'outros',
    topics: [
      'Outro assunto específico (digitar livremente)',
    ],
    samplePain: 'Descreva qualquer área jurídica ou situação específica que deseja analisar.',
  },
];

export const BRAZIL_STATES_CITIES: Record<string, { name: string; cities: string[] }> = {
  AC: { name: 'Acre', cities: ['Rio Branco', 'Cruzeiro do Sul', 'Sena Madureira', 'Tarauacá'] },
  AL: { name: 'Alagoas', cities: ['Maceió', 'Arapiraca', 'Rio Largo', 'Palmeira dos Índios'] },
  AP: { name: 'Amapá', cities: ['Macapá', 'Santana', 'Laranjal do Jari'] },
  AM: { name: 'Amazonas', cities: ['Manaus', 'Parintins', 'Itacoatiara', 'Manacapuru'] },
  BA: { name: 'Bahia', cities: ['Salvador', 'Feira de Santana', 'Vitória da Conquista', 'Camaçari', 'Ilhéus', 'Itabuna', 'Juazeiro'] },
  CE: { name: 'Ceará', cities: ['Fortaleza', 'Caucaia', 'Juazeiro do Norte', 'Maracanaú', 'Sobral'] },
  DF: { name: 'Distrito Federal', cities: ['Brasília'] },
  ES: { name: 'Espírito Santo', cities: ['Vitória', 'Vila Velha', 'Serra', 'Cariacica', 'Cachoeiro de Itapemirim'] },
  GO: { name: 'Goiás', cities: ['Goiânia', 'Aparecida de Goiânia', 'Anápolis', 'Rio Verde', 'Luziânia'] },
  MA: { name: 'Maranhão', cities: ['São Luís', 'Imperatriz', 'São José de Ribamar', 'Caxias'] },
  MT: { name: 'Mato Grosso', cities: ['Cuiabá', 'Várzea Grande', 'Rondonópolis', 'Sinop', 'Tangará da Serra'] },
  MS: { name: 'Mato Grosso do Sul', cities: ['Campo Grande', 'Dourados', 'Três Lagoas', 'Corumbá'] },
  MG: { name: 'Minas Gerais', cities: ['Belo Horizonte', 'Uberlândia', 'Contagem', 'Juiz de Fora', 'Betim', 'Montes Claros', 'Uberaba'] },
  PA: { name: 'Pará', cities: ['Belém', 'Ananindeua', 'Santarém', 'Marabá', 'Parauapebas'] },
  PB: { name: 'Paraíba', cities: ['João Pessoa', 'Campina Grande', 'Santa Rita', 'Patos'] },
  PR: { name: 'Paraná', cities: ['Curitiba', 'Londrina', 'Maringá', 'Ponta Grossa', 'Cascavel', 'São José dos Pinhais', 'Campo Largo', 'Foz do Iguaçu'] },
  PE: { name: 'Pernambuco', cities: ['Recife', 'Jaboatão dos Guararapes', 'Olinda', 'Caruaru', 'Petrolina', 'Paulista'] },
  PI: { name: 'Piauí', cities: ['Teresina', 'Parnaíba', 'Picos'] },
  RJ: { name: 'Rio de Janeiro', cities: ['Rio de Janeiro', 'São Gonçalo', 'Duque de Caxias', 'Nova Iguaçu', 'Niterói', 'Campos dos Goytacazes', 'Petrópolis'] },
  RN: { name: 'Rio Grande do Norte', cities: ['Natal', 'Mossoró', 'Parnamirim', 'São Gonçalo do Amarante'] },
  RS: { name: 'Rio Grande do Sul', cities: ['Porto Alegre', 'Caxias do Sul', 'Canoas', 'Pelotas', 'Santa Maria', 'Gravataí', 'Novo Hamburgo'] },
  RO: { name: 'Rondônia', cities: ['Porto Velho', 'Ji-Paraná', 'Ariquemes', 'Vilhena'] },
  RR: { name: 'Roraima', cities: ['Boa Vista', 'Rorainópolis'] },
  SC: { name: 'Santa Catarina', cities: ['Florianópolis', 'Joinville', 'Blumenau', 'São José', 'Chapecó', 'Itajaí', 'Balneário Camboriú'] },
  SP: { name: 'São Paulo', cities: ['São Paulo', 'Guarulhos', 'Campinas', 'São Bernardo do Campo', 'Santo André', 'Osasco', 'Sorocaba', 'Ribeirão Preto', 'São José dos Campos', 'Santos'] },
  SE: { name: 'Sergipe', cities: ['Aracaju', 'Nossa Senhora do Socorro', 'Lagarto'] },
  TO: { name: 'Tocantins', cities: ['Palmas', 'Araguaína', 'Gurupi'] },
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
