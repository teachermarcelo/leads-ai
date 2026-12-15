import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Globe,
  MapPin,
  Newspaper,
  Search,
  TrendingUp,
} from 'lucide-react';
import { slugify } from '../types';

export interface DiscoveredKeyword {
  term: string;
  intent: 'Busca Local' | 'Dúvida / Dor Real' | 'Alta Intenção';
  googleSearchUrl: string;
}

export interface SeoBlueprint {
  seoTitle: string;
  metaDescription: string;
  h1Suggestion: string;
  gbpPostDraft: string;
  googleCompetitionUrl: string;
  googleMapsCompetitionUrl: string;
}

export interface RegionalNewsItem {
  title: string;
  uri: string;
  pubDate?: string;
}

interface GoogleSeoLeadEngineCardProps {
  locationLabel: string;
  city: string;
  uf: string;
  areaId: string;
  orgId?: string;
  keywords: DiscoveredKeyword[];
  seoBlueprint?: SeoBlueprint;
  regionalNews?: RegionalNewsItem[];
  onNotify?: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const GoogleSeoLeadEngineCard: React.FC<GoogleSeoLeadEngineCardProps> = ({
  locationLabel,
  city,
  uf,
  areaId,
  orgId,
  keywords,
  seoBlueprint,
  regionalNews = [],
  onNotify,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const cityClean = city.replace(/\([^)]*\)/g, '').trim() || 'São Paulo';
  const citySlug = slugify(cityClean) || 'sao-paulo';
  const safeAreaId = areaId === 'outra' ? 'civel' : areaId;
  const seoGuidePath = `/guia/${uf.toLowerCase()}/${citySlug}/${safeAreaId}${
    orgId ? `?org=${encodeURIComponent(orgId)}` : ''
  }`;
  const seoGuideFullUrl = `${window.location.origin}${seoGuidePath}`;

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify?.('success', label);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      onNotify?.('error', 'Não foi possível copiar automaticamente.');
    }
  };

  return (
    <div className="space-y-4">
      {/* A. Live Google Autocomplete Keywords (100% Free API) */}
      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              API Gratuita Google Autocomplete • Sinais Reais Agora
            </p>
            <h3 className="text-sm font-bold text-[#101827] dark:text-white mt-0.5">
              O que as pessoas estão digitando no Google ({locationLabel})
            </h3>
          </div>
          {keywords.length > 0 && (
            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  keywords.map((k) => k.term).join('\n'),
                  'all_kw',
                  'Palavras-chave do Google copiadas!'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:border-[#C6A15B] cursor-pointer"
            >
              {copiedKey === 'all_kw' ? (
                <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              Copiar {keywords.length} Termos
            </button>
          )}
        </div>

        {keywords.length === 0 ? (
          <p className="text-xs text-slate-500">
            Nenhuma sugestão automática exata encontrada para esse termo longo — tente um assunto
            mais curto no campo complementar para ampliar as variações do Google.
          </p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-2">
            {keywords.map((kw, idx) => (
              <a
                key={`${kw.term}-${idx}`}
                href={kw.googleSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F3F5F8] dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-[#C6A15B] transition-colors group"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#101827] dark:text-slate-100 truncate">
                    {kw.term}
                  </p>
                  <span
                    className={`inline-block text-[10px] font-bold mt-0.5 ${
                      kw.intent === 'Busca Local'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : kw.intent === 'Alta Intenção'
                        ? 'text-[#9A7835] dark:text-[#E6C684]'
                        : 'text-sky-700 dark:text-sky-400'
                    }`}
                  >
                    {kw.intent}
                  </span>
                </div>
                <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#C6A15B] shrink-0" />
              </a>
            ))}
          </div>
        )}
      </div>

      {/* B. Free Google Top-3 Local SEO & Google Business Profile Kit */}
      {seoBlueprint && (
        <div className="bg-[#101827] text-white border border-[#C6A15B]/35 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#E6C684] flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5" />
                Acelerador Gratuito de Posição no Google (SEO Local + Google Meu Negócio)
              </p>
              <h3 className="text-sm sm:text-base font-bold mt-0.5">
                Como subir para o topo das buscas em {locationLabel}
              </h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={seoBlueprint.googleCompetitionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold"
              >
                <Search className="w-3.5 h-3.5 text-[#E6C684]" />
                Ver Top Google
              </a>
              <a
                href={seoBlueprint.googleMapsCompetitionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold"
              >
                <MapPin className="w-3.5 h-3.5 text-[#E6C684]" />
                Ver Google Maps
              </a>
            </div>
          </div>

          {/* Step 1: Indexable Local SEO Page */}
          <div className="p-3.5 rounded-lg bg-white/5 border border-white/10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#E6C684]">
                1. Página Local Pronta para Indexar no Google Search Console
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      seoGuideFullUrl,
                      'seo_page_url',
                      'URL da página SEO local copiada! Cole em Inspeção de URL no Google Search Console.'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#C6A15B] text-[#101827] text-[11px] font-bold cursor-pointer"
                >
                  {copiedKey === 'seo_page_url' ? (
                    <ClipboardCheck className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  Copiar URL
                </button>
                <Link
                  to={seoGuidePath}
                  target="_blank"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/15 text-white text-[11px] font-semibold"
                >
                  <BookOpen className="w-3 h-3" />
                  Abrir Página
                </Link>
              </div>
            </div>
            <p className="text-[11px] font-mono text-slate-300 truncate">{seoGuideFullUrl}</p>
            <div className="grid sm:grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="bg-black/25 rounded p-2">
                <span className="text-slate-400 block">Título SEO (otimizado):</span>
                <span className="text-slate-100 font-medium">{seoBlueprint.seoTitle}</span>
              </div>
              <div className="bg-black/25 rounded p-2">
                <span className="text-slate-400 block">Meta Description:</span>
                <span className="text-slate-200">{seoBlueprint.metaDescription}</span>
              </div>
            </div>
          </div>

          {/* Step 2: Google Business Profile Post */}
          <div className="p-3.5 rounded-lg bg-white/5 border border-white/10 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#E6C684] flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" />
                2. Post Pronto para Google Perfil da Empresa (Aparecer no Topo do Mapa)
              </span>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    seoBlueprint.gbpPostDraft,
                    'gbp_post',
                    'Texto pronto para publicar no Google Perfil da Empresa copiado!'
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
              >
                {copiedKey === 'gbp_post' ? (
                  <ClipboardCheck className="w-3 h-3" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                Copiar Post
              </button>
            </div>
            <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">
              {seoBlueprint.gbpPostDraft}
            </p>
          </div>

          {/* Direct Free Google Tools Shortcuts */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href="https://search.google.com/search-console"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C6A15B] hover:bg-[#b5914b] text-[#101827] text-xs font-bold"
            >
              Indexar no Google Search Console
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <a
              href="https://business.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold"
            >
              Google Perfil da Empresa (Grátis)
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/20 text-slate-200 hover:bg-white/10 text-[11px] font-mono"
            >
              /sitemap.xml
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/20 text-slate-200 hover:bg-white/10 text-[11px] font-mono"
            >
              /robots.txt
            </a>
          </div>
        </div>
      )}

      {/* C. Live Regional News Signals (Google News RSS — 100% Free) */}
      {regionalNews.length > 0 && (
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold flex items-center gap-2 text-[#101827] dark:text-white">
              <Newspaper className="w-4 h-4 text-[#C6A15B]" />
              Ocorrências & Notícias Regionais Ao Vivo ({regionalNews.length})
            </h3>
            <span className="text-[11px] text-slate-500">Google Notícias RSS (Gratuito)</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {regionalNews.map((item, idx) => (
              <a
                key={`${item.uri}-${idx}`}
                href={item.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 hover:text-[#9A7835] dark:hover:text-[#E6C684] transition-colors"
              >
                <span className="text-xs font-medium leading-snug">{item.title}</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
