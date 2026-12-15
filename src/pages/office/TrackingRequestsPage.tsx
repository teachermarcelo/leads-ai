import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Film,
  Filter,
  Globe,
  Inbox,
  Link2,
  Loader2,
  MapPin,
  MessageCircle,
  PauseCircle,
  PlayCircle,
  Plus,
  Radar,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ViralScriptsSeoStudio } from '../../components/ViralScriptsSeoStudio';
import {
  BrazilLocationSelector,
  LegalAreaTopicSelector,
  resolveEffectiveAreaAndTopic,
} from '../../components/BrazilLocationAreaSelector';
import {
  DiscoveredKeyword,
  GoogleSeoLeadEngineCard,
  RegionalNewsItem,
  SeoBlueprint,
} from '../../components/GoogleSeoLeadEngineCard';
import {
  BRAZIL_STATES_CITIES,
  BROAD_LEGAL_AREAS,
  formatDateBR,
  INBOUND_CHANNEL_LABELS,
  InboundChannel,
  PIPELINE_STAGES,
} from '../../types';

interface RadarSearchLink {
  label: string;
  platform: string;
  query: string;
  url: string;
}

interface RadarResult {
  reportText: string;
  webSources: { title: string; uri: string }[];
  ethicalSearchLinks: RadarSearchLink[];
  googleKeywords?: DiscoveredKeyword[];
  seoBlueprint?: SeoBlueprint;
  regionalNews?: RegionalNewsItem[];
  locationLabel: string;
  modelUsed: string;
  aiNotice?: string;
  generatedAt: string;
}

type HubTab = 'radar' | 'pedidos' | 'whatsapp' | 'roteiros' | 'cidades';

export const TrackingRequestsPage: React.FC = () => {
  const {
    activeOrg,
    leads,
    trackedLinks,
    publicInquiries,
    createTrackedLink,
    toggleTrackedLinkActive,
    deleteTrackedLink,
    convertInquiryToLead,
    updateInquiryStatus,
    notify,
  } = useApp();

  const [activeTab, setActiveTab] = useState<HubTab>('radar');

  // --- RADAR NINJA STATE ---
  const [radarUf, setRadarUf] = useState(activeOrg?.state || 'SP');
  const [radarCity, setRadarCity] = useState(
    activeOrg?.city || BRAZIL_STATES_CITIES[activeOrg?.state || 'SP']?.cities[0] || 'São Paulo'
  );
  const [radarCustomCity, setRadarCustomCity] = useState('');
  const [radarAreaId, setRadarAreaId] = useState(BROAD_LEGAL_AREAS[0].id);
  const [radarCustomArea, setRadarCustomArea] = useState('');
  const [radarTopic, setRadarTopic] = useState(BROAD_LEGAL_AREAS[0].topics[0]);
  const [radarCustomTopic, setRadarCustomTopic] = useState('');
  const [radarPainFocus, setRadarPainFocus] = useState('');
  const [radarLoading, setRadarLoading] = useState(false);
  const [radarError, setRadarError] = useState('');
  const [radarResult, setRadarResult] = useState<RadarResult | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  // --- TRACKED WHATSAPP LINK FORM STATE ---
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUf, setLinkUf] = useState(activeOrg?.state || 'SP');
  const [linkCity, setLinkCity] = useState(
    activeOrg?.city || BRAZIL_STATES_CITIES[activeOrg?.state || 'SP']?.cities[0] || 'São Paulo'
  );
  const [linkCustomCity, setLinkCustomCity] = useState('');
  const [linkAreaId, setLinkAreaId] = useState(BROAD_LEGAL_AREAS[0].id);
  const [linkCustomArea, setLinkCustomArea] = useState('');
  const [linkTopic, setLinkTopic] = useState(BROAD_LEGAL_AREAS[0].topics[0]);
  const [linkCustomTopic, setLinkCustomTopic] = useState('');
  const [linkPhone, setLinkPhone] = useState(activeOrg?.phone || '');
  const [linkMessage, setLinkMessage] = useState(
    'Olá! Vi o guia educativo Tira-Dúvidas e gostaria de esclarecer uma dúvida sobre o meu caso.'
  );
  const [creatingLink, setCreatingLink] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // --- REQUESTS & CONTACTS FILTERS ---
  const [searchTerm, setSearchTerm] = useState('');
  const [filterUf, setFilterUf] = useState('');
  const [filterChannel, setFilterChannel] = useState<string>('');
  const [convertingId, setConvertingId] = useState<string | null>(null);

  const { areaLabel: effectiveRadarArea, topicLabel: effectiveRadarTopic } = useMemo(
    () =>
      resolveEffectiveAreaAndTopic(radarAreaId, radarCustomArea, radarTopic, radarCustomTopic),
    [radarAreaId, radarCustomArea, radarTopic, radarCustomTopic]
  );

  const { areaLabel: effectiveLinkArea, topicLabel: effectiveLinkTopic } = useMemo(
    () => resolveEffectiveAreaAndTopic(linkAreaId, linkCustomArea, linkTopic, linkCustomTopic),
    [linkAreaId, linkCustomArea, linkTopic, linkCustomTopic]
  );

  const effectiveRadarCity = radarCustomCity.trim()
    ? `${radarCity} (${radarCustomCity.trim()})`
    : radarCity.trim() || 'São Paulo';
  const effectiveLinkCity = linkCustomCity.trim()
    ? `${linkCity} (${linkCustomCity.trim()})`
    : linkCity.trim() || 'São Paulo';

  // --- KPIS ---
  const totalWhatsappClicks = useMemo(
    () => trackedLinks.reduce((sum, item) => sum + (item.clicksCount || 0), 0),
    [trackedLinks]
  );

  const pendingInquiriesCount = useMemo(
    () => publicInquiries.filter((i) => i.status === 'novo').length,
    [publicInquiries]
  );

  const activeCitiesCount = useMemo(() => {
    const cities = new Set<string>();
    leads.forEach((l) => {
      if (l.city) cities.add(`${l.city.trim().toLowerCase()}-${(l.state || '').toUpperCase()}`);
    });
    publicInquiries.forEach((i) => {
      if (i.city) cities.add(`${i.city.trim().toLowerCase()}-${(i.state || '').toUpperCase()}`);
    });
    trackedLinks.forEach((t) => {
      if (t.city) cities.add(`${t.city.trim().toLowerCase()}-${(t.state || '').toUpperCase()}`);
    });
    return cities.size;
  }, [leads, publicInquiries, trackedLinks]);

  // --- CHART DATA ---
  const cityDemandChartData = useMemo(() => {
    const map = new Map<string, { city: string; contatos: number; cliques: number }>();
    const bump = (cityName: string, uf: string, key: 'contatos' | 'cliques', delta: number) => {
      const label = `${cityName}${uf ? `/${uf}` : ''}`;
      const existing = map.get(label) || { city: label, contatos: 0, cliques: 0 };
      existing[key] += delta;
      map.set(label, existing);
    };
    leads.forEach((l) => {
      if (l.city) bump(l.city, l.state || '', 'contatos', 1);
    });
    publicInquiries.forEach((i) => {
      if (i.city) bump(i.city, i.state || '', 'contatos', 1);
    });
    trackedLinks.forEach((t) => {
      if (t.city) bump(t.city, t.state || '', 'cliques', t.clicksCount || 0);
    });
    return Array.from(map.values())
      .sort((a, b) => b.contatos + b.cliques - (a.contatos + a.cliques))
      .slice(0, 8);
  }, [leads, publicInquiries, trackedLinks]);

  const topicDemandChartData = useMemo(() => {
    const map = new Map<string, number>();
    leads.forEach((l) => {
      const key = (l.category || l.specialty).slice(0, 28);
      map.set(key, (map.get(key) || 0) + 1);
    });
    publicInquiries.forEach((i) => {
      const key = (i.topic || i.legalArea).slice(0, 28);
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([assunto, total]) => ({ assunto, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  }, [leads, publicInquiries]);

  // --- FILTERED INQUIRIES & LEADS ---
  const filteredInquiries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return publicInquiries.filter((inq) => {
      if (filterUf && (inq.state || '').toUpperCase() !== filterUf) return false;
      if (filterChannel && filterChannel !== 'tira_duvidas') return false;
      if (!q) return true;
      return (
        inq.fullName.toLowerCase().includes(q) ||
        inq.city.toLowerCase().includes(q) ||
        inq.topic.toLowerCase().includes(q) ||
        inq.legalArea.toLowerCase().includes(q) ||
        inq.question.toLowerCase().includes(q)
      );
    });
  }, [publicInquiries, searchTerm, filterUf, filterChannel]);

  const filteredLeads = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return leads.filter((lead) => {
      if (filterUf && (lead.state || '').toUpperCase() !== filterUf) return false;
      if (filterChannel && (lead.inboundChannel || 'manual') !== filterChannel) return false;
      if (!q) return true;
      return (
        lead.fullName.toLowerCase().includes(q) ||
        (lead.city || '').toLowerCase().includes(q) ||
        lead.category.toLowerCase().includes(q) ||
        lead.source.toLowerCase().includes(q) ||
        (lead.phone || '').toLowerCase().includes(q)
      );
    });
  }, [leads, searchTerm, filterUf, filterChannel]);

  // --- HANDLERS ---
  const handleRunRadar = async (e: React.FormEvent) => {
    e.preventDefault();
    setRadarError('');
    if (radarAreaId === 'outra' && radarCustomArea.trim().length < 2) {
      setRadarError('Digite o nome da área jurídica personalizada antes de ativar o radar.');
      return;
    }
    setRadarLoading(true);
    try {
      const res = await fetch('/api/ai/radar-demanda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          legalArea: effectiveRadarArea,
          topic: effectiveRadarTopic,
          city: effectiveRadarCity,
          state: radarUf,
          painFocus: radarPainFocus.trim(),
        }),
      });
      const rawText = await res.text();
      let data: Partial<RadarResult> & { error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        setRadarError(
          data.error ||
            `O servidor respondeu com status ${res.status}. Tente novamente em alguns segundos.`
        );
      } else if (data.reportText) {
        setRadarResult(data as RadarResult);
        notify('success', `Radar regional concluído para ${effectiveRadarCity}/${radarUf}.`);
      } else {
        setRadarError('Resposta inesperada do servidor de inteligência. Tente novamente.');
      }
    } catch {
      setRadarError(
        'Não foi possível alcançar o servidor de inteligência. Verifique sua conexão ou tente novamente.'
      );
    } finally {
      setRadarLoading(false);
    }
  };

  const handleInstantGoogleKeywords = async () => {
    setRadarError('');
    setRadarLoading(true);
    try {
      const qs = new URLSearchParams({
        area: effectiveRadarArea,
        topic: effectiveRadarTopic,
        city: effectiveRadarCity,
        state: radarUf,
      });
      const res = await fetch(`/api/seo/keywords?${qs.toString()}`);
      const rawText = await res.text();
      const data = rawText ? JSON.parse(rawText) : {};
      if (!res.ok) {
        setRadarError(data.error || `Falha ao consultar palavras-chave Google (${res.status}).`);
      } else {
        const keywords: DiscoveredKeyword[] = Array.isArray(data.keywords) ? data.keywords : [];
        const regionalNews: RegionalNewsItem[] = Array.isArray(data.regionalNews)
          ? data.regionalNews
          : [];
        const cityClean = effectiveRadarCity.replace(/\([^)]*\)/g, '').trim();
        const ethicalSearchLinks: RadarSearchLink[] = [
          {
            label: 'Dúvidas abertas em Fóruns e Comunidades',
            platform: 'Busca Web Aberta',
            query: `"${effectiveRadarTopic}" "${cityClean}" (dúvida OR ajuda OR "o que fazer")`,
            url: `https://www.google.com/search?q=${encodeURIComponent(
              `"${effectiveRadarTopic}" "${cityClean}" (dúvida OR ajuda OR "o que fazer")`
            )}`,
          },
          {
            label: 'Reclamações públicas recentes na região',
            platform: 'Reclame Aqui (Público)',
            query: `site:reclameaqui.com.br "${cityClean}" "${effectiveRadarTopic}"`,
            url: `https://www.google.com/search?q=${encodeURIComponent(
              `site:reclameaqui.com.br "${cityClean}" "${effectiveRadarTopic}"`
            )}`,
          },
          {
            label: 'Notícias locais e ocorrências relevantes',
            platform: 'Google Notícias',
            query: `${effectiveRadarTopic} ${cityClean} ${radarUf}`,
            url: `https://www.google.com/search?tbm=nws&q=${encodeURIComponent(
              `${effectiveRadarTopic} ${cityClean} ${radarUf}`
            )}`,
          },
          {
            label: 'Discussões no Reddit / Jusbrasil (Aberto)',
            platform: 'Comunidades Jurídicas',
            query: `(site:reddit.com/r/ConselhosLegais OR site:jusbrasil.com.br) "${effectiveRadarTopic}" ${cityClean}`,
            url: `https://www.google.com/search?q=${encodeURIComponent(
              `(site:reddit.com/r/ConselhosLegais OR site:jusbrasil.com.br) "${effectiveRadarTopic}" ${cityClean}`
            )}`,
          },
        ];

        setRadarResult({
          reportText: `## Varredura Gratuita Google Autocomplete + Sinais Regionais (${data.locationLabel})\n\nForam coletadas **${keywords.length} buscas reais do Google** e **${regionalNews.length} notícias/ocorrências regionais** sem consumir cota de IA. Use o painel acima para copiar palavras-chave, publicar no Google Perfil da Empresa e indexar sua página local no Google Search Console.`,
          webSources: regionalNews.map((n) => ({ title: n.title, uri: n.uri })),
          ethicalSearchLinks,
          googleKeywords: keywords,
          seoBlueprint: data.seoBlueprint,
          regionalNews,
          locationLabel: data.locationLabel || `${effectiveRadarCity}/${radarUf}`,
          modelUsed: 'google-autocomplete-gratuito',
          generatedAt: data.generatedAt || new Date().toISOString(),
        });
        notify('success', `${keywords.length} termos reais do Google coletados para ${effectiveRadarCity}/${radarUf}!`);
      }
    } catch {
      setRadarError('Não foi possível consultar a API gratuita de palavras-chave agora.');
    } finally {
      setRadarLoading(false);
    }
  };

  const handleTurnRadarIntoBait = () => {
    setLinkUf(radarUf);
    setLinkCity(radarCity);
    setLinkCustomCity(radarCustomCity);
    setLinkAreaId(radarAreaId);
    setLinkCustomArea(radarCustomArea);
    setLinkTopic(radarTopic);
    setLinkCustomTopic(radarCustomTopic);
    setLinkTitle(`Tira-Dúvidas: ${effectiveRadarTopic} (${effectiveRadarCity}/${radarUf})`);
    setLinkMessage(
      `Olá! Sou de ${effectiveRadarCity}/${radarUf} e vi o guia educativo sobre "${effectiveRadarTopic}". Gostaria de tirar uma dúvida sobre o meu caso.`
    );
    setActiveTab('whatsapp');
    notify('info', 'Campos preenchidos! Informe seu WhatsApp e gere o link rastreado.');
  };

  const handleCreateTrackedLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkTitle.trim()) {
      notify('error', 'Informe um título identificador para o link.');
      return;
    }
    setCreatingLink(true);
    const code = await createTrackedLink({
      title: linkTitle.trim(),
      legalArea: effectiveLinkArea,
      topic: effectiveLinkTopic,
      city: effectiveLinkCity,
      state: linkUf,
      whatsappPhone: linkPhone,
      prefilledMessage: linkMessage.trim(),
    });
    setCreatingLink(false);
    if (code) {
      setLinkTitle('');
    }
  };

  const copyToClipboard = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      notify('success', 'Copiado para a área de transferência.');
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      notify('error', 'Não foi possível copiar automaticamente.');
    }
  };

  const buildRegionalTiraDuvidasUrl = (params: {
    city: string;
    state: string;
    area: string;
    topic: string;
    ref: string;
  }) => {
    const url = new URL('/tira-duvidas', window.location.origin);
    if (activeOrg?.id) url.searchParams.set('org', activeOrg.id);
    url.searchParams.set('cidade', params.city);
    url.searchParams.set('uf', params.state);
    url.searchParams.set('area', params.area);
    url.searchParams.set('assunto', params.topic);
    url.searchParams.set('ref', params.ref);
    return url.toString();
  };

  const handleConvertInquiry = async (inqId: string) => {
    const target = publicInquiries.find((i) => i.id === inqId);
    if (!target) return;
    setConvertingId(inqId);
    await convertInquiryToLead(target);
    setConvertingId(null);
  };

  const getStageLabel = (stageId: string) =>
    PIPELINE_STAGES.find((s) => s.id === stageId)?.label || stageId;

  const sanitizeWaHref = (rawPhone?: string, text?: string) => {
    const digits = (rawPhone || '').replace(/\D/g, '');
    if (digits.length < 10) return null;
    const withBr = digits.startsWith('55') ? digits : `55${digits}`;
    return `https://wa.me/${withBr}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#101827] dark:text-white tracking-tight">
            Radar de Demandas, Pedidos & WhatsApp Rastreado
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Mapeie dores reais por cidade com busca na web, atraia pedidos via Tira-Dúvidas viral e
            rastreie todos os contatos e cliques de WhatsApp 100% dentro da LGPD e OAB.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to={
              activeOrg
                ? `/tira-duvidas?org=${encodeURIComponent(activeOrg.id)}&cidade=${encodeURIComponent(
                    activeOrg.city || 'São Paulo'
                  )}&uf=${encodeURIComponent(activeOrg.state || 'SP')}`
                : '/tira-duvidas'
            }
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-sm font-semibold hover:opacity-95 transition-opacity"
          >
            <Sparkles className="w-4 h-4" />
            Abrir Tira-Dúvidas Público
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Pedidos Recebidos (Tira-Dúvidas)</span>
            <Inbox className="w-4 h-4 text-[#C6A15B]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
              {publicInquiries.length}
            </span>
            {pendingInquiriesCount > 0 && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {pendingInquiriesCount} novos
              </span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Contatos Rastreados (CRM)</span>
            <Search className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
              {leads.length}
            </span>
            <span className="text-xs text-slate-500">com origem registrada</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Cliques WhatsApp Rastreados</span>
            <MessageCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
              {totalWhatsappClicks}
            </span>
            <span className="text-xs text-slate-500">{trackedLinks.length} links ativos</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Cidades com Demanda Mapeada</span>
            <MapPin className="w-4 h-4 text-[#C6A15B]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold tabular-nums text-[#101827] dark:text-white">
              {activeCitiesCount}
            </span>
            <span className="text-xs text-slate-500">municípios rastreados</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {(
          [
            { id: 'radar', label: 'Radar Ninja de Dores (Cidade & Web)', icon: Radar },
            {
              id: 'pedidos',
              label: `Pedidos & Todos os Contatos (${publicInquiries.length + leads.length})`,
              icon: Inbox,
            },
            {
              id: 'whatsapp',
              label: `WhatsApp Rastreado & Iscas (${trackedLinks.length})`,
              icon: MessageCircle,
            },
            { id: 'roteiros', label: 'Roteiros Virais & SEO Local', icon: Film },
            { id: 'cidades', label: 'Mapa por Cidade & Assunto', icon: BarChart3 },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#101827] text-white dark:bg-[#C6A15B] dark:text-[#101827]'
                  : 'bg-white dark:bg-[#101827] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ================================================================= */}
      {/* TAB 1: RADAR NINJA DE DORES & DEMANDA REGIONAL (WEB + IA)         */}
      {/* ================================================================= */}
      {activeTab === 'radar' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleRunRadar}
            className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4"
          >
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold flex items-center gap-2 text-[#101827] dark:text-white">
                <Radar className="w-5 h-5 text-[#C6A15B]" />
                Configurar Varredura Regional Ética
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Pesquisa sinais reais na web (Google Search) para revelar o que pessoas nesta cidade
                estão buscando resolver agora — sem invadir privacidade.
              </p>
            </div>

            <BrazilLocationSelector
              uf={radarUf}
              city={radarCity}
              onChangeUf={setRadarUf}
              onChangeCity={setRadarCity}
              customLocality={radarCustomCity}
              onChangeCustomLocality={setRadarCustomCity}
              showCustomLocality
            />

            <LegalAreaTopicSelector
              areaId={radarAreaId}
              customAreaLabel={radarCustomArea}
              topic={radarTopic}
              customTopic={radarCustomTopic}
              onChangeAreaId={(nextId, defaultTopic) => {
                setRadarAreaId(nextId);
                setRadarTopic(defaultTopic);
              }}
              onChangeCustomAreaLabel={setRadarCustomArea}
              onChangeTopic={setRadarTopic}
              onChangeCustomTopic={setRadarCustomTopic}
            />

            <div>
              <label className="block text-xs font-semibold mb-1">
                Foco complementar de dor (opcional)
              </label>
              <input
                type="text"
                value={radarPainFocus}
                onChange={(e) => setRadarPainFocus(e.target.value)}
                placeholder="Ex: demissões em fábricas locais, perícia INSS atrasada..."
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            {radarError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {radarError}
              </div>
            )}

            <button
              type="submit"
              disabled={radarLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] font-bold text-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {radarLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Varrendo Google e sinais públicos em {effectiveRadarCity}...
                </>
              ) : (
                <>
                  <Radar className="w-4 h-4" />
                  Ativar Radar Completo em {effectiveRadarCity}/{radarUf}
                </>
              )}
            </button>

            <button
              type="button"
              disabled={radarLoading}
              onClick={() => void handleInstantGoogleKeywords()}
              className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-[#C6A15B] text-[#101827] dark:text-[#E6C684] font-semibold text-xs hover:bg-[#C6A15B]/10 disabled:opacity-60 cursor-pointer"
            >
              <Globe className="w-4 h-4 text-[#C6A15B]" />
              Modo Rápido 100% Gratuito: Palavras-Chave Google + SEO Top 3
            </button>

            <div className="p-3 rounded-lg bg-[#F3F5F8] dark:bg-slate-900 text-xs text-slate-600 dark:text-slate-400 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C6A15B] shrink-0 mt-0.5" />
              <span>
                Inteligência 100% legal: analisa tendências públicas, buscas e fóruns abertos sem
                captura invasiva de dados pessoais privados (LGPD / OAB).
              </span>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-5">
            {!radarResult ? (
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-xl bg-[#101827] text-[#C6A15B] mx-auto flex items-center justify-center">
                  <Radar className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-[#101827] dark:text-white">
                  Descubra onde estão as dores reais na sua cidade
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
                  Selecione uma cidade e um assunto jurídico ao lado para o Radar consultar sinais
                  públicos da web em tempo real, listar termos de alta intenção e gerar sua isca
                  viral Tira-Dúvidas + link rastreado de WhatsApp.
                </p>
              </div>
            ) : (
              <>
                {/* Free Live Google Autocomplete + Top-3 Local SEO & Google Business Profile Kit */}
                {(radarResult.googleKeywords || radarResult.seoBlueprint) && (
                  <GoogleSeoLeadEngineCard
                    locationLabel={radarResult.locationLabel}
                    city={radarCity}
                    uf={radarUf}
                    areaId={radarAreaId}
                    orgId={activeOrg?.id}
                    keywords={radarResult.googleKeywords || []}
                    seoBlueprint={radarResult.seoBlueprint}
                    regionalNews={radarResult.regionalNews || []}
                    onNotify={notify}
                  />
                )}

                {/* Ethical OSINT Public Search Accelerators */}
                <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <Globe className="w-4 h-4 text-[#C6A15B]" />
                        Buscas Públicas Direcionadas ({radarResult.locationLabel})
                      </h3>
                      <p className="text-xs text-slate-500">
                        Abra discussões públicas reais onde pessoas procuram ajuda sobre este tema.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleTurnRadarIntoBait}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C6A15B] hover:bg-[#b5914b] text-[#101827] text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Criar Isca WhatsApp para esta Dor
                    </button>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {radarResult.ethicalSearchLinks.map((item, idx) => (
                      <a
                        key={idx}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#C6A15B] transition-colors flex items-start justify-between gap-2 group"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A15B]">
                            {item.platform}
                          </p>
                          <p className="text-xs font-bold text-[#101827] dark:text-white mt-0.5">
                            {item.label}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-1 font-mono">
                            {item.query}
                          </p>
                        </div>
                        <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#C6A15B] shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>

                {/* AI Grounded Intelligence Report */}
                <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
                  {radarResult.aiNotice && (
                    <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
                      {radarResult.aiNotice}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
                        Dossiê de Inteligência Regional • {radarResult.locationLabel}
                      </span>
                      <h3 className="text-base font-bold mt-0.5">{effectiveRadarTopic}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void copyToClipboard(radarResult.reportText, 'radar_report');
                        setCopiedReport(true);
                        window.setTimeout(() => setCopiedReport(false), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {copiedReport ? (
                        <>
                          <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar Dossiê
                        </>
                      )}
                    </button>
                  </div>

                  <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-line text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {radarResult.reportText}
                  </div>

                  {radarResult.webSources.length > 0 && (
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-2">
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider">
                        Fontes Web Consultadas em Tempo Real ({radarResult.webSources.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {radarResult.webSources.map((src, i) => (
                          <a
                            key={i}
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#F3F5F8] dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-[#172C49] dark:text-slate-300 hover:border-[#C6A15B]"
                          >
                            <span className="truncate max-w-[220px]">{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: PEDIDOS & TODOS OS CONTATOS RASTREADOS                     */}
      {/* ================================================================= */}
      {activeTab === 'pedidos' && (
        <div className="space-y-6">
          {/* Unified Filters */}
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por nome, cidade, assunto, telefone ou dúvida..."
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-slate-400" />
              <select
                value={filterUf}
                onChange={(e) => setFilterUf(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="">Todos os Estados</option>
                {Object.keys(BRAZIL_STATES_CITIES).map((uf) => (
                  <option key={uf} value={uf}>
                    {uf}
                  </option>
                ))}
              </select>

              <select
                value={filterChannel}
                onChange={(e) => setFilterChannel(e.target.value)}
                className="h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="">Todos os Canais</option>
                {(Object.entries(INBOUND_CHANNEL_LABELS) as [InboundChannel, string][]).map(
                  ([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          {/* Section A: Public Tira-Dúvidas Requests */}
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#101827] dark:text-white">
                  Pedidos Recebidos via Tira-Dúvidas & Busca Regional ({filteredInquiries.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Pessoas que enviaram sua dor voluntariamente com consentimento LGPD registrado.
                </p>
              </div>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Nenhum pedido pendente encontrado com os filtros atuais. Compartilhe seu link do
                Tira-Dúvidas para começar a receber pedidos rastreados!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F3F5F8] dark:bg-slate-900 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Solicitante</th>
                      <th className="px-4 py-3">Cidade / UF</th>
                      <th className="px-4 py-3">Assunto & Dor</th>
                      <th className="px-4 py-3">Origem / Ref</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredInquiries.map((inq) => {
                      const waUrl = sanitizeWaHref(
                        inq.whatsapp,
                        `Olá ${inq.fullName}! Recebemos seu pedido pelo Tira-Dúvidas sobre "${inq.topic}" em ${inq.city}/${inq.state}. Como podemos ajudar na sua triagem?`
                      );
                      return (
                        <tr key={inq.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#101827] dark:text-white">
                              {inq.fullName}
                            </p>
                            <p className="text-xs text-slate-500 font-mono">{inq.whatsapp}</p>
                            <p className="text-[11px] text-slate-400">{formatDateBR(inq.createdAt)}</p>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 text-xs font-medium">
                              <MapPin className="w-3.5 h-3.5 text-[#C6A15B]" />
                              {inq.city}/{inq.state}
                            </span>
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            <p className="font-semibold text-xs text-[#172C49] dark:text-[#C6A15B]">
                              {inq.topic}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                              {inq.question}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-medium">{inq.sourceChannel}</p>
                            {inq.referralCode && (
                              <p className="text-slate-500 font-mono text-[11px]">
                                ref: {inq.referralCode}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={inq.status}
                              onChange={(e) =>
                                void updateInquiryStatus(
                                  inq.id,
                                  e.target.value as 'novo' | 'em_triagem' | 'convertido_crm'
                                )
                              }
                              className="text-xs rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1"
                            >
                              <option value="novo">Novo</option>
                              <option value="em_triagem">Em triagem</option>
                              <option value="convertido_crm">Convertido CRM</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WhatsApp
                              </a>
                            )}
                            {inq.status !== 'convertido_crm' ? (
                              <button
                                type="button"
                                disabled={convertingId === inq.id}
                                onClick={() => void handleConvertInquiry(inq.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-semibold cursor-pointer disabled:opacity-60"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                {convertingId === inq.id ? 'Salvando...' : 'Enviar CRM'}
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                No CRM
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section B: Full Contact Tracking Log (All Leads) */}
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-bold text-[#101827] dark:text-white">
                Histórico Completo de Contatos Rastreados no CRM ({filteredLeads.length})
              </h2>
              <p className="text-xs text-slate-500">
                Visão consolidada de todos que entraram em contato por cidade, canal, referência
                WhatsApp e etapa atual.
              </p>
            </div>

            {filteredLeads.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Nenhum contato encontrado com os filtros selecionados.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F3F5F8] dark:bg-slate-900 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Contato</th>
                      <th className="px-4 py-3">Cidade / UF</th>
                      <th className="px-4 py-3">Assunto</th>
                      <th className="px-4 py-3">Canal & Rastreamento</th>
                      <th className="px-4 py-3">Etapa</th>
                      <th className="px-4 py-3 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredLeads.map((lead) => {
                      const waUrl = sanitizeWaHref(
                        lead.phone,
                        `Olá ${lead.fullName}, retornando seu contato sobre ${lead.category}.`
                      );
                      const channelLabel =
                        INBOUND_CHANNEL_LABELS[lead.inboundChannel || 'manual'] || 'Cadastro Manual';
                      return (
                        <tr key={lead.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#101827] dark:text-white">
                              {lead.fullName}
                            </p>
                            <p className="text-xs text-slate-500 font-mono">
                              {lead.phone || lead.email || 'Sem telefone'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-xs whitespace-nowrap">
                            {lead.city ? `${lead.city}${lead.state ? `/${lead.state}` : ''}` : '—'}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-semibold">{lead.category}</p>
                            <p className="text-slate-500">{formatDateBR(lead.createdAt)}</p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-semibold text-[#172C49] dark:text-[#C6A15B]">
                              {channelLabel}
                            </p>
                            <p className="text-slate-500">{lead.source}</p>
                            {(lead.whatsappRef || lead.utmSource) && (
                              <p className="text-[11px] font-mono text-slate-400">
                                {[lead.whatsappRef && `ref:${lead.whatsappRef}`, lead.utmSource && `utm:${lead.utmSource}`]
                                  .filter(Boolean)
                                  .join(' • ')}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs font-medium">
                            {getStageLabel(lead.status)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            {waUrl ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Retornar
                              </a>
                            ) : (
                              <Link
                                to="/app/contatos"
                                className="text-xs font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
                              >
                                Abrir CRM
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: WHATSAPP RASTREADO & ISCAS VIRAIS (100% LEGAL)             */}
      {/* ================================================================= */}
      {activeTab === 'whatsapp' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Create Tracked Link Form */}
          <form
            onSubmit={handleCreateTrackedLink}
            className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4"
          >
            <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Link2 className="w-5 h-5 text-[#C6A15B]" />
                Criar Link Rastreado de WhatsApp + Isca Regional
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Rastreia cliques por cidade e assunto de forma 100% legal (opt-in) e abre o WhatsApp
                com pergunta educativa pronta.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Nome / Campanha do Link *</label>
              <input
                type="text"
                required
                value={linkTitle}
                onChange={(e) => setLinkTitle(e.target.value)}
                placeholder="Ex: Tira-Dúvidas INSS Negado — Campinas"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <BrazilLocationSelector
              uf={linkUf}
              city={linkCity}
              onChangeUf={setLinkUf}
              onChangeCity={setLinkCity}
              customLocality={linkCustomCity}
              onChangeCustomLocality={setLinkCustomCity}
              showCustomLocality
              compact
            />

            <LegalAreaTopicSelector
              areaId={linkAreaId}
              customAreaLabel={linkCustomArea}
              topic={linkTopic}
              customTopic={linkCustomTopic}
              onChangeAreaId={(nextId, defaultTopic) => {
                setLinkAreaId(nextId);
                setLinkTopic(defaultTopic);
              }}
              onChangeCustomAreaLabel={setLinkCustomArea}
              onChangeTopic={setLinkTopic}
              onChangeCustomTopic={setLinkCustomTopic}
            />

            <div>
              <label className="block text-xs font-semibold mb-1">
                WhatsApp Oficial do Escritório (com DDD) *
              </label>
              <input
                type="tel"
                required
                value={linkPhone}
                onChange={(e) => setLinkPhone(e.target.value)}
                placeholder="(11) 99999-9999"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Mensagem Educativa Pré-preenchida
              </label>
              <textarea
                rows={3}
                required
                value={linkMessage}
                onChange={(e) => setLinkMessage(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={creatingLink}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#C6A15B] hover:bg-[#b5914b] text-[#101827] font-bold text-sm cursor-pointer disabled:opacity-60"
            >
              {creatingLink ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Gerando link rastreado...
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Gerar Link Rastreado /w/
                </>
              )}
            </button>
          </form>

          {/* List of Tracked Links */}
          <div className="lg:col-span-7 space-y-4">
            {trackedLinks.length === 0 ? (
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-2">
                <MessageCircle className="w-10 h-10 text-[#C6A15B] mx-auto" />
                <h3 className="text-base font-bold">Nenhum link rastreado criado ainda</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Crie seu primeiro link rastreado ao lado para divulgar em bio do Instagram, grupos
                  locais, Google Meu Negócio e campanhas educativas — medindo cada clique por cidade!
                </p>
              </div>
            ) : (
              trackedLinks.map((item) => {
                const trackedUrl = `${window.location.origin}/w/${item.code}`;
                const tiraUrl = buildRegionalTiraDuvidasUrl({
                  city: item.city,
                  state: item.state,
                  area: item.legalArea,
                  topic: item.topic,
                  ref: item.code,
                });
                return (
                  <div
                    key={item.id}
                    className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              item.active ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          <h3 className="text-sm font-bold text-[#101827] dark:text-white">
                            {item.title}
                          </h3>
                        </div>
                        <p className="text-xs text-slate-500">
                          {item.city}/{item.state} • {item.legalArea} — {item.topic}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold tabular-nums text-[#101827] dark:text-white">
                          {item.clicksCount || 0}
                        </p>
                        <p className="text-[11px] text-slate-500">cliques rastreados</p>
                      </div>
                    </div>

                    <div className="bg-[#F3F5F8] dark:bg-slate-900 rounded-lg p-3 space-y-2 text-xs font-mono">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-slate-700 dark:text-slate-300">
                          {trackedUrl}
                        </span>
                        <button
                          type="button"
                          onClick={() => void copyToClipboard(trackedUrl, `wa_${item.id}`)}
                          className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#101827] text-white font-sans font-semibold cursor-pointer"
                        >
                          {copiedKey === `wa_${item.id}` ? (
                            <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Copiar /w/
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void copyToClipboard(tiraUrl, `td_${item.id}`)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-[#C6A15B]" />
                          {copiedKey === `td_${item.id}`
                            ? 'Link Tira-Dúvidas Copiado!'
                            : 'Copiar Isca Tira-Dúvidas'}
                        </button>
                        <Link
                          to={`/w/${item.code}`}
                          target="_blank"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          Testar
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleTrackedLinkActive(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          {item.active ? (
                            <>
                              <PauseCircle className="w-3.5 h-3.5" />
                              Pausar
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3.5 h-3.5 text-emerald-600" />
                              Reativar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteTrackedLink(item)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          title="Excluir link"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: MAPA DE DEMANDA POR CIDADE E ASSUNTO (CHARTS)              */}
      {/* ================================================================= */}
      {activeTab === 'cidades' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#101827] dark:text-white">
                Demanda por Cidade / UF
              </h2>
              <p className="text-xs text-slate-500">
                Soma real de contatos rastreados, pedidos do Tira-Dúvidas e cliques de WhatsApp.
              </p>
            </div>
            {cityDemandChartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                Crie links regionais ou registre contatos com cidade para visualizar o ranking.
              </div>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cityDemandChartData} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="city" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="contatos" name="Contatos / Pedidos" fill="#172C49" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="cliques" name="Cliques WhatsApp" fill="#C6A15B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-bold text-[#101827] dark:text-white">
                Assuntos Jurídicos Mais Procurados
              </h2>
              <p className="text-xs text-slate-500">
                Distribuição real dos problemas e dores registradas nos pedidos e CRM.
              </p>
            </div>
            {topicDemandChartData.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                Ainda não há dados suficientes de assuntos registrados.
              </div>
            ) : (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={topicDemandChartData}
                    layout="vertical"
                    margin={{ top: 8, right: 16, left: 12, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis dataKey="assunto" type="category" width={150} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="total" name="Demanda Total" fill="#101827" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: ROTEIROS VIRAIS (REELS/TIKTOK/STATUS) & PAGINAS SEO        */}
      {/* ================================================================= */}
      {activeTab === 'roteiros' && (
        <ViralScriptsSeoStudio
          initialUf={radarUf}
          initialCity={effectiveRadarCity}
          initialAreaId={radarAreaId}
          initialTopic={effectiveRadarTopic}
        />
      )}
    </div>
  );
};
