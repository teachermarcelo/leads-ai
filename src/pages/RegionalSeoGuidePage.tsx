import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  HelpCircle,
  MapPin,
  MessageCircle,
  Scale,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useIbgeCities } from '../hooks/useIbgeCities';
import { BRAZIL_STATES_CITIES, BROAD_LEGAL_AREAS, slugify } from '../types';

function unslugifyCity(slug: string, uf: string): string {
  const list = BRAZIL_STATES_CITIES[uf]?.cities || [];
  const exact = list.find((c) => slugify(c) === slug.toLowerCase());
  if (exact) return exact;
  return slug
    .split('-')
    .filter(Boolean)
    .map((word) => (word.length <= 2 ? word.toLowerCase() : word[0].toUpperCase() + word.slice(1)))
    .join(' ');
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export const RegionalSeoGuidePage: React.FC = () => {
  const { uf: rawUf, cidadeSlug, areaId } = useParams<{
    uf?: string;
    cidadeSlug?: string;
    areaId?: string;
  }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const paramOrgId = (searchParams.get('org') || '').trim().slice(0, 128);
  const isDetailView = Boolean(rawUf && cidadeSlug && areaId);

  const resolvedUf = useMemo(() => {
    const upper = (rawUf || 'SP').toUpperCase();
    return BRAZIL_STATES_CITIES[upper] ? upper : 'SP';
  }, [rawUf]);

  const resolvedCity = useMemo(() => {
    if (!cidadeSlug) return BRAZIL_STATES_CITIES[resolvedUf]?.cities[0] || 'São Paulo';
    return unslugifyCity(cidadeSlug, resolvedUf);
  }, [cidadeSlug, resolvedUf]);

  const resolvedArea = useMemo(() => {
    if (!areaId) return BROAD_LEGAL_AREAS[0];
    return (
      BROAD_LEGAL_AREAS.find((a) => a.id === areaId.toLowerCase()) || BROAD_LEGAL_AREAS[0]
    );
  }, [areaId]);

  // Directory explorer state (when on /guia)
  const [dirUf, setDirUf] = useState(resolvedUf);
  const [dirCity, setDirCity] = useState(resolvedCity);
  const [dirCityFilter, setDirCityFilter] = useState('');
  const [dirAreaId, setDirAreaId] = useState(resolvedArea.id);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const { cities: dirIbgeCities, loading: dirCitiesLoading } = useIbgeCities(dirUf);

  const filteredDirCities = useMemo(() => {
    const q = dirCityFilter
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!q) return dirIbgeCities;
    return dirIbgeCities.filter((c) =>
      c
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .includes(q)
    );
  }, [dirIbgeCities, dirCityFilter]);

  const faqs = useMemo(() => {
    const cityUf = `${resolvedCity}/${resolvedUf}`;
    return [
      {
        q: `Como tirar dúvidas sobre ${resolvedArea.label} em ${cityUf}?`,
        a: `Você pode usar gratuitamente nossa Central Educativa Tira-Dúvidas selecionando ${cityUf} e o assunto específico (como "${resolvedArea.topics[0]}"). Você recebe uma explicação clara sobre documentos, cuidados iniciais e pode solicitar triagem administrativa com registro LGPD.`,
      },
      {
        q: `Quais documentos devo reunir antes de falar com um advogado em ${resolvedCity}?`,
        a: `Em casos de ${resolvedArea.label}, normalmente é útil separar documento de identificação (RG/CPF), comprovante de residência em ${cityUf}, protocolos, conversas, contratos, laudos ou extratos relacionados ao problema. A avaliação definitiva dos documentos cabe exclusivamente ao advogado(a) habilitado(a) na OAB.`,
      },
      {
        q: `O atendimento inicial pela plataforma substitui uma consulta jurídica?`,
        a: `Não. O JURÍDICO LEADS AI oferece clareza educativa inicial e organização administrativa de pedidos (Provimento OAB 205/2021). Nenhuma resposta automática constitui parecer jurídico ou promessa de resultado.`,
      },
      {
        q: `Meus dados estão protegidos pela LGPD ao enviar um pedido de ${cityUf}?`,
        a: `Sim. Todos os pedidos registram consentimento expresso do titular (Lei nº 13.709/2018) e são armazenados em ambiente multiempresa isolado, utilizados estritamente para retorno de triagem administrativa.`,
      },
    ];
  }, [resolvedArea, resolvedCity, resolvedUf]);

  // Dynamic SEO Head Tags + Schema.org FAQPage & BreadcrumbList JSON-LD
  useEffect(() => {
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    const pageTitle = isDetailView
      ? `${resolvedArea.label} em ${resolvedCity}/${resolvedUf} | Guia & Tira-Dúvidas`
      : `Guias Jurídicos por Cidade (Brasil) | JURÍDICO LEADS AI`;
    const pageDesc = isDetailView
      ? `Entenda seus direitos em ${resolvedArea.label} em ${resolvedCity}/${resolvedUf}: guia educativo sobre ${resolvedArea.topics
          .slice(0, 2)
          .join(', ')}, documentos úteis e tira-dúvidas gratuito.`
      : `Explore guias jurídicos educativos por cidade e estado no Brasil sobre Previdenciário, Trabalhista, Consumidor, Saúde, Família e Bancário com Tira-Dúvidas imediato.`;

    document.title = pageTitle;
    upsertMeta('name', 'description', pageDesc.slice(0, 160));
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', pageDesc.slice(0, 160));
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', pageDesc.slice(0, 160));

    let canonicalEl = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.setAttribute('href', canonicalUrl);

    const scriptId = 'jl-regional-seo-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (existingScript) existingScript.remove();

    const jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'FAQPage',
          mainEntity: faqs.map((item) => ({
            '@type': 'Question',
            name: item.q,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.a,
            },
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Início',
              item: `${window.location.origin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Guias por Cidade',
              item: `${window.location.origin}/guia`,
            },
            ...(isDetailView
              ? [
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: `${resolvedArea.label} em ${resolvedCity}/${resolvedUf}`,
                    item: canonicalUrl,
                  },
                ]
              : []),
          ],
        },
        ...(isDetailView
          ? [
              {
                '@type': 'LegalService',
                name: `Guia Educativo ${resolvedArea.label} — ${resolvedCity}/${resolvedUf}`,
                description: pageDesc,
                url: canonicalUrl,
                areaServed: {
                  '@type': 'City',
                  name: `${resolvedCity}, ${resolvedUf}, Brasil`,
                },
                serviceType: resolvedArea.label,
              },
            ]
          : []),
      ],
    };

    const script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    return () => {
      document.getElementById(scriptId)?.remove();
    };
  }, [isDetailView, resolvedArea, resolvedCity, resolvedUf, faqs]);

  const buildTiraDuvidasHref = (topic?: string) => {
    const params = new URLSearchParams();
    if (paramOrgId) params.set('org', paramOrgId);
    params.set('uf', resolvedUf);
    params.set('cidade', resolvedCity);
    params.set('area', resolvedArea.id);
    if (topic) params.set('assunto', topic);
    params.set('utm_source', 'seo_guia_regional');
    params.set('ref', `guia_${resolvedUf.toLowerCase()}_${slugify(resolvedCity)}`);
    return `/tira-duvidas?${params.toString()}`;
  };

  const handleOpenSelectedGuide = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCity =
      (filteredDirCities.includes(dirCity) ? dirCity : filteredDirCities[0] || dirCity).trim() ||
      'São Paulo';
    const orgSuffix = paramOrgId ? `?org=${encodeURIComponent(paramOrgId)}` : '';
    navigate(`/guia/${dirUf.toLowerCase()}/${slugify(targetCity)}/${dirAreaId}${orgSuffix}`);
  };

  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Veja esse Guia Educativo de ${resolvedArea.label} em ${resolvedCity}/${resolvedUf} com Tira-Dúvidas gratuito:\n\n${window.location.origin}${window.location.pathname}`
  )}`;

  const neighborCities = (BRAZIL_STATES_CITIES[resolvedUf]?.cities || []).filter(
    (c) => slugify(c) !== slugify(resolvedCity)
  );

  return (
    <div className="min-h-screen bg-[#F3F5F8] dark:bg-[#0B1220] text-[#101827] dark:text-slate-100">
      {/* Header */}
      <header className="bg-[#101827] border-b border-white/10 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link
              to="/tira-duvidas"
              className="hidden sm:inline-flex items-center gap-1.5 text-[#E6C684] hover:text-white transition-colors font-medium"
            >
              <HelpCircle className="w-4 h-4" />
              Tira-Dúvidas com IA
            </Link>
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] font-semibold hover:bg-[#d3b06d] transition-colors"
            >
              Sou Escritório
            </Link>
          </div>
        </div>
      </header>

      {/* ================================================================= */}
      {/* DIRECTORY VIEW (/guia)                                            */}
      {/* ================================================================= */}
      {!isDetailView ? (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
          <section className="bg-[#101827] text-white rounded-2xl p-8 sm:p-10 space-y-6 border border-white/10">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
                <BookOpen className="w-4 h-4" />
                Diretório Educativo SEO por Cidade e Assunto
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                Guias Jurídicos Informativos em Todo o Brasil
              </h1>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Escolha sua cidade e área jurídica para acessar um guia otimizado com dúvidas
                frequentes, documentos importantes e acesso direto ao Tira-Dúvidas gratuito.
              </p>
            </div>

            <form
              onSubmit={handleOpenSelectedGuide}
              className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-[#172C49]/80 p-4 rounded-xl border border-white/10"
            >
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Estado (UF)
                </label>
                <select
                  value={dirUf}
                  onChange={(e) => {
                    const next = e.target.value;
                    setDirUf(next);
                    setDirCity(BRAZIL_STATES_CITIES[next]?.cities[0] || '');
                    setDirCityFilter('');
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-[#101827] border border-white/15 text-sm text-white"
                >
                  {Object.entries(BRAZIL_STATES_CITIES).map(([uf, info]) => (
                    <option key={uf} value={uf}>
                      {uf} — {info.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Filtrar cidade ({dirCitiesLoading ? 'IBGE...' : `${dirIbgeCities.length} IBGE`})
                </label>
                <input
                  type="text"
                  value={dirCityFilter}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDirCityFilter(val);
                    const q = val
                      .normalize('NFD')
                      .replace(/[\u0300-\u036f]/g, '')
                      .toLowerCase()
                      .trim();
                    const first = dirIbgeCities.find((c) =>
                      c
                        .normalize('NFD')
                        .replace(/[\u0300-\u036f]/g, '')
                        .toLowerCase()
                        .includes(q)
                    );
                    if (first) setDirCity(first);
                  }}
                  placeholder={`Buscar cidade em ${dirUf}...`}
                  className="w-full h-10 px-3 rounded-lg bg-[#101827] border border-white/15 text-sm text-white placeholder:text-slate-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Cidade (IBGE)
                </label>
                <select
                  value={filteredDirCities.includes(dirCity) ? dirCity : filteredDirCities[0] || dirCity}
                  onChange={(e) => setDirCity(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#101827] border border-white/15 text-sm text-white"
                >
                  {filteredDirCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Área Jurídica
                </label>
                <select
                  value={dirAreaId}
                  onChange={(e) => setDirAreaId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-[#101827] border border-white/15 text-sm text-white"
                >
                  {BROAD_LEGAL_AREAS.filter((a) => a.id !== 'outra').map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-lg bg-[#C6A15B] hover:bg-[#b5914b] text-[#101827] font-bold text-sm cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  Abrir Guia
                </button>
              </div>
            </form>
          </section>

          {/* Popular City x Area SEO Matrix */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold">Principais Guias Regionais Indexáveis</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { uf: 'SP', city: 'São Paulo' },
                { uf: 'SP', city: 'Campinas' },
                { uf: 'RJ', city: 'Rio de Janeiro' },
                { uf: 'MG', city: 'Belo Horizonte' },
                { uf: 'PR', city: 'Curitiba' },
                { uf: 'RS', city: 'Porto Alegre' },
                { uf: 'BA', city: 'Salvador' },
                { uf: 'DF', city: 'Brasília' },
              ].map((loc) => (
                <div
                  key={`${loc.uf}-${loc.city}`}
                  className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
                >
                  <div className="flex items-center gap-2 font-bold text-sm">
                    <MapPin className="w-4 h-4 text-[#C6A15B]" />
                    {loc.city}/{loc.uf}
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {BROAD_LEGAL_AREAS.slice(0, 4).map((area) => (
                      <li key={area.id}>
                        <Link
                          to={`/guia/${loc.uf.toLowerCase()}/${slugify(loc.city)}/${area.id}`}
                          className="text-slate-600 dark:text-slate-300 hover:text-[#172C49] dark:hover:text-[#C6A15B] hover:underline flex items-center justify-between"
                        >
                          <span>{area.label}</span>
                          <ArrowRight className="w-3 h-3 shrink-0" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </main>
      ) : (
        /* ================================================================= */
        /* REGIONAL DETAIL SEO PAGE (/guia/:uf/:cidadeSlug/:areaId)          */
        /* ================================================================= */
        <>
          <section className="bg-[#101827] text-white border-b border-white/10">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-5">
              {/* Breadcrumb */}
              <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <Link to="/" className="hover:text-white">
                  Início
                </Link>
                <span>/</span>
                <Link to="/guia" className="hover:text-white">
                  Guias por Cidade
                </Link>
                <span>/</span>
                <span className="text-[#E6C684]">
                  {resolvedCity}/{resolvedUf} — {resolvedArea.label}
                </span>
              </nav>

              <div className="grid lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-8 space-y-3">
                  <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
                    <MapPin className="w-4 h-4" />
                    Guia Regional Educativo • {resolvedCity}/{resolvedUf}
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                    {resolvedArea.label} em{' '}
                    <span className="text-[#C6A15B]">
                      {resolvedCity}/{resolvedUf}
                    </span>
                    : dúvidas comuns e clareza imediata
                  </h1>
                  <p className="text-slate-300 text-base leading-relaxed max-w-2xl">
                    Está enfrentando problemas ligados a{' '}
                    <strong className="text-white">{resolvedArea.topics.slice(0, 3).join(', ')}</strong>{' '}
                    em {resolvedCity}? Selecione sua dor abaixo para receber um guia educativo com
                    documentos úteis e orientações iniciais de forma gratuita.
                  </p>
                </div>

                <div className="lg:col-span-4 flex flex-col gap-3">
                  <Link
                    to={buildTiraDuvidasHref(resolvedArea.topics[0])}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#C6A15B] hover:bg-[#b5914b] text-[#101827] font-bold text-sm transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    Tirar Dúvida Gratuita em {resolvedCity}
                  </Link>
                  <a
                    href={whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    Compartilhar este Guia no WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </section>

          <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
            {/* Specific Pain Topics Grid */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-xl font-bold flex items-center gap-2">
                    <Scale className="w-5 h-5 text-[#C6A15B]" />
                    Escolha o assunto específico da sua dúvida em {resolvedCity}/{resolvedUf}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Clique em qualquer situação abaixo para abrir o Tira-Dúvidas já configurado para
                    sua cidade.
                  </p>
                </div>
                <Link
                  to="/guia"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Trocar cidade ou estado
                </Link>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {resolvedArea.topics.map((topic) => (
                  <Link
                    key={topic}
                    to={buildTiraDuvidasHref(topic)}
                    className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 hover:border-[#C6A15B] rounded-xl p-5 shadow-sm transition-colors flex flex-col justify-between gap-4 group"
                  >
                    <div className="space-y-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#C6A15B]">
                        {resolvedCity}/{resolvedUf}
                      </span>
                      <h3 className="text-base font-bold text-[#101827] dark:text-white group-hover:text-[#172C49] dark:group-hover:text-[#E6C684]">
                        {topic}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        Receba clareza educativa sobre como organizar provas, documentos e perguntas
                        para uma avaliação profissional sobre {topic.toLowerCase()}.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#172C49] dark:text-[#C6A15B]">
                      <span>Abrir Tira-Dúvidas deste tema</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Educational Checklist + FAQ (Matched 1:1 with JSON-LD FAQPage) */}
            <section className="grid lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#C6A15B]" />
                  Como funciona o esclarecimento inicial
                </h2>
                <ul className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>1. Clareza Imediata:</strong> descreva sua dúvida e receba um resumo
                      educativo com os documentos normalmente solicitados.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>2. Triagem Voluntária (LGPD):</strong> se quiser falar com um
                      escritório, envie seu pedido com consentimento explícito.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>3. Ética Profissional:</strong> toda análise jurídica do seu caso em{' '}
                      {resolvedCity}/{resolvedUf} é feita exclusivamente por advogado(a) na OAB.
                    </span>
                  </li>
                </ul>

                <div className="pt-2">
                  <Link
                    to={buildTiraDuvidasHref()}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-sm font-bold"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Iniciar meu Tira-Dúvidas agora
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <h2 className="text-lg font-bold">
                  Perguntas Frequentes sobre {resolvedArea.label} em {resolvedCity}/{resolvedUf}
                </h2>
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {faqs.map((item, idx) => {
                    const isOpen = openFaqIdx === idx;
                    return (
                      <div key={idx} className="py-3.5">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                          className="w-full flex items-center justify-between gap-3 text-left text-sm font-semibold text-[#101827] dark:text-white cursor-pointer"
                        >
                          <span>{item.q}</span>
                          {isOpen ? (
                            <ChevronUp className="w-4 h-4 text-[#C6A15B] shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </button>
                        {isOpen && (
                          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {item.a}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Internal SEO Cross-Links: Other Areas in Same City + Neighboring Cities */}
            <section className="grid md:grid-cols-2 gap-6 border-t border-slate-200 dark:border-slate-800 pt-8">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#101827] dark:text-white">
                  Outras áreas jurídicas em {resolvedCity}/{resolvedUf}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {BROAD_LEGAL_AREAS.filter((a) => a.id !== resolvedArea.id).map((area) => (
                    <Link
                      key={area.id}
                      to={`/guia/${resolvedUf.toLowerCase()}/${slugify(resolvedCity)}/${area.id}${
                        paramOrgId ? `?org=${encodeURIComponent(paramOrgId)}` : ''
                      }`}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 hover:border-[#C6A15B] text-xs font-medium"
                    >
                      {area.label}
                    </Link>
                  ))}
                </div>
              </div>

              {neighborCities.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#101827] dark:text-white">
                    {resolvedArea.label} em outras cidades de {BRAZIL_STATES_CITIES[resolvedUf]?.name}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {neighborCities.map((c) => (
                      <Link
                        key={c}
                        to={`/guia/${resolvedUf.toLowerCase()}/${slugify(c)}/${resolvedArea.id}${
                          paramOrgId ? `?org=${encodeURIComponent(paramOrgId)}` : ''
                        }`}
                        className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 hover:border-[#C6A15B] text-xs font-medium"
                      >
                        {c}/{resolvedUf}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </section>

            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                Conteúdo estritamente informativo e educativo (Provimento OAB nº 205/2021). Não
                substitui consulta jurídica individualizada nem promete resultados processuais.
              </p>
            </div>
          </main>
        </>
      )}
    </div>
  );
};
