import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Film,
  Globe,
  Hash,
  Loader2,
  MapPin,
  MessageSquareText,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BRAZIL_STATES_CITIES, BROAD_LEGAL_AREAS, slugify } from '../types';

interface ViralScriptKit {
  reelsScript: {
    hook3s: string;
    body: string;
    cta: string;
    visualTip: string;
  };
  whatsappStatusSlides: string[];
  localGroupPost: string;
  captionAndHashtags: string;
  oabComplianceNote: string;
}

const TONE_OPTIONS = [
  'Educativo direto e claro',
  'Acolhedor e empático',
  'Alerta de utilidade pública',
] as const;

export const ViralScriptsSeoStudio: React.FC<{
  initialUf?: string;
  initialCity?: string;
  initialAreaId?: string;
  initialTopic?: string;
}> = ({ initialUf, initialCity, initialAreaId, initialTopic }) => {
  const { activeOrg, trackedLinks, notify } = useApp();

  const defaultUf = initialUf || activeOrg?.state || 'SP';
  const [uf, setUf] = useState(BRAZIL_STATES_CITIES[defaultUf] ? defaultUf : 'SP');
  const [city, setCity] = useState(
    initialCity ||
      activeOrg?.city ||
      BRAZIL_STATES_CITIES[defaultUf]?.cities[0] ||
      'São Paulo'
  );
  const [customCity, setCustomCity] = useState('');
  const [areaId, setAreaId] = useState(initialAreaId || BROAD_LEGAL_AREAS[0].id);
  const [topic, setTopic] = useState(initialTopic || BROAD_LEGAL_AREAS[0].topics[0]);
  const [tone, setTone] = useState<string>(TONE_OPTIONS[0]);
  const [ctaMode, setCtaMode] = useState<string>('tira_duvidas');

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [kit, setKit] = useState<ViralScriptKit | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const currentArea = useMemo(
    () => BROAD_LEGAL_AREAS.find((a) => a.id === areaId) || BROAD_LEGAL_AREAS[0],
    [areaId]
  );

  const activeCity = (customCity.trim() || city).trim() || 'São Paulo';
  const citySlug = slugify(activeCity) || 'sao-paulo';

  const regionalSeoPath = `/guia/${uf.toLowerCase()}/${citySlug}/${currentArea.id}${
    activeOrg?.id ? `?org=${encodeURIComponent(activeOrg.id)}` : ''
  }`;
  const regionalSeoFullUrl = `${window.location.origin}${regionalSeoPath}`;

  const regionalTiraDuvidasUrl = useMemo(() => {
    const url = new URL('/tira-duvidas', window.location.origin);
    if (activeOrg?.id) url.searchParams.set('org', activeOrg.id);
    url.searchParams.set('uf', uf);
    url.searchParams.set('cidade', activeCity);
    url.searchParams.set('area', currentArea.id);
    url.searchParams.set('assunto', topic);
    url.searchParams.set('ref', `viral_${citySlug}`);
    return url.toString();
  }, [activeOrg?.id, uf, activeCity, currentArea.id, topic, citySlug]);

  const selectedTrackedUrl = useMemo(() => {
    if (ctaMode === 'tira_duvidas') return regionalTiraDuvidasUrl;
    if (ctaMode === 'seo_guia') return regionalSeoFullUrl;
    const found = trackedLinks.find((l) => l.code === ctaMode);
    if (found) return `${window.location.origin}/w/${found.code}`;
    return regionalTiraDuvidasUrl;
  }, [ctaMode, trackedLinks, regionalTiraDuvidasUrl, regionalSeoFullUrl]);

  const copyText = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      notify('success', 'Texto copiado para a área de transferência.');
      window.setTimeout(() => setCopiedId(null), 2200);
    } catch {
      notify('error', 'Não foi possível copiar.');
    }
  };

  const handleGenerateScripts = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setGenerating(true);
    try {
      const res = await fetch('/api/ai/roteiros-virais', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          legalArea: currentArea.label,
          topic,
          city: activeCity,
          state: uf,
          trackedLinkUrl: selectedTrackedUrl,
          officeName: activeOrg?.name || '',
          tone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Falha ao gerar o kit viral.');
      } else {
        setKit(data.kit);
        notify('success', `Kit viral gerado para ${activeCity}/${uf}!`);
      }
    } catch {
      setError('Erro de conexão ao gerar os roteiros.');
    } finally {
      setGenerating(false);
    }
  };

  const fullReelsText = kit
    ? `GANCHO (0-3s):\n${kit.reelsScript.hook3s}\n\nDESENVOLVIMENTO (30-45s):\n${kit.reelsScript.body}\n\nCTA:\n${kit.reelsScript.cta}\n\nDICA VISUAL:\n${kit.reelsScript.visualTip}`
    : '';

  return (
    <div className="space-y-6">
      {/* Top Banner: SEO Regional Guide Generator */}
      <div className="bg-[#101827] text-white rounded-xl p-6 border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
            <Globe className="w-4 h-4" />
            Páginas SEO Indexáveis pelo Google (Por Cidade + Assunto)
          </div>
          <h2 className="text-lg font-bold">
            Página Regional Pronta: {currentArea.label} em {activeCity}/{uf}
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Cada página gera título otimizado, meta description, OpenGraph e Schema.org{' '}
            <code className="text-[#E6C684]">FAQPage</code> para aparecer no Google e converter
            visitantes direto para seu Tira-Dúvidas rastreado.
          </p>
          <p className="text-xs font-mono text-[#E6C684] truncate pt-1">{regionalSeoFullUrl}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void copyText(regionalSeoFullUrl, 'seo_url')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C6A15B] hover:bg-[#b5914b] text-[#101827] text-xs font-bold cursor-pointer"
          >
            {copiedId === 'seo_url' ? (
              <ClipboardCheck className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            Copiar URL SEO
          </button>
          <Link
            to={regionalSeoPath}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#C6A15B]" />
            Visualizar Página
            <ExternalLink className="w-3 h-3" />
          </Link>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/20 text-slate-200 hover:bg-white/10 text-xs font-medium"
          >
            sitemap.xml
          </a>
        </div>
      </div>

      {/* Main Split: Config Form + Generated Viral Content Cards */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleGenerateScripts}
          className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-4"
        >
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Film className="w-5 h-5 text-[#C6A15B]" />
              Gerador de Roteiros Virais (Reels, TikTok & Status)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Cria roteiro de vídeo curto, sequência de Status do WhatsApp, post para grupos da
              cidade e legenda com hashtags já embutindo seu link rastreado.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Estado (UF)</label>
              <select
                value={uf}
                onChange={(e) => {
                  const next = e.target.value;
                  setUf(next);
                  setCity(BRAZIL_STATES_CITIES[next]?.cities[0] || '');
                  setCustomCity('');
                }}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {Object.entries(BRAZIL_STATES_CITIES).map(([k, info]) => (
                  <option key={k} value={k}>
                    {k} — {info.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Cidade</label>
              <select
                value={city}
                onChange={(e) => {
                  setCity(e.target.value);
                  setCustomCity('');
                }}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
              >
                {(BRAZIL_STATES_CITIES[uf]?.cities || []).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Outra cidade (opcional)</label>
            <input
              type="text"
              value={customCity}
              onChange={(e) => setCustomCity(e.target.value)}
              placeholder="Ex: Jundiaí, Maringá, Contagem..."
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Área Jurídica</label>
            <select
              value={areaId}
              onChange={(e) => {
                const next = e.target.value;
                setAreaId(next);
                const found = BROAD_LEGAL_AREAS.find((a) => a.id === next);
                if (found) setTopic(found.topics[0]);
              }}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {BROAD_LEGAL_AREAS.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Dor / Assunto Específico</label>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {currentArea.topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              Link Rastreado para o CTA (Gancho)
            </label>
            <select
              value={ctaMode}
              onChange={(e) => setCtaMode(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              <option value="tira_duvidas">
                Link Tira-Dúvidas Regional ({activeCity}/{uf})
              </option>
              <option value="seo_guia">
                Página Guia SEO ({activeCity}/{uf})
              </option>
              {trackedLinks.map((tl) => (
                <option key={tl.code} value={tl.code}>
                  WhatsApp /w/{tl.code} — {tl.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Tom da Comunicação</label>
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={generating}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] font-bold text-sm hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Criando roteiros virais...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Gerar Kit Viral para {activeCity}/{uf}
              </>
            )}
          </button>
        </form>

        {/* Right: Output Cards */}
        <div className="lg:col-span-7 space-y-4">
          {!kit ? (
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#101827] text-[#C6A15B] mx-auto flex items-center justify-center">
                <Film className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold">Pronto para criar sua isca de conteúdo viral</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                Escolha a cidade, o assunto e o link rastreado ao lado. Em segundos você terá o
                roteiro de Reels/TikTok, 3 telas de Status do WhatsApp, post para grupos locais e
                legenda com hashtags regionais — 100% ético na OAB.
              </p>
            </div>
          ) : (
            <>
              {/* Card 1: Reels / TikTok / Shorts Script */}
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <Film className="w-4 h-4 text-[#C6A15B]" />
                    Roteiro Reels / TikTok / Shorts (30–45s)
                  </h4>
                  <button
                    type="button"
                    onClick={() => void copyText(fullReelsText, 'reels')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    {copiedId === 'reels' ? (
                      <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Copiar
                  </button>
                </div>

                <div className="space-y-2.5 text-xs leading-relaxed">
                  <div className="p-3 rounded-lg bg-[#F3F5F8] dark:bg-slate-900">
                    <span className="font-bold text-[#172C49] dark:text-[#C6A15B] block mb-0.5">
                      Gancho (0–3 segundos):
                    </span>
                    <p className="text-slate-800 dark:text-slate-200">{kit.reelsScript.hook3s}</p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                      Desenvolvimento Falado:
                    </span>
                    <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line">
                      {kit.reelsScript.body}
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-slate-700 dark:text-slate-300 block mb-0.5">
                      Chamada para Ação (CTA):
                    </span>
                    <p className="text-slate-700 dark:text-slate-300">{kit.reelsScript.cta}</p>
                  </div>
                  <div className="text-[11px] text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-2">
                    <strong>Direção visual / Texto na tela:</strong> {kit.reelsScript.visualTip}
                  </div>
                </div>
              </div>

              {/* Card 2: WhatsApp Status 3-Slide Sequence */}
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <MessageSquareText className="w-4 h-4 text-emerald-600" />
                    Sequência de Status do WhatsApp (3 Telas)
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        kit.whatsappStatusSlides
                          .map((s, i) => `TELA ${i + 1}:\n${s}`)
                          .join('\n\n'),
                        'status'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    {copiedId === 'status' ? (
                      <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Copiar Telas
                  </button>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {kit.whatsappStatusSlides.map((slide, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-lg bg-[#101827] text-white space-y-1.5 flex flex-col justify-between"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#C6A15B]">
                        Tela {idx + 1}
                      </span>
                      <p className="text-xs leading-relaxed text-slate-100 break-words">{slide}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Card 3: Local Groups Post + WhatsApp Share */}
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#C6A15B]" />
                    Post para Grupos Locais ({activeCity}/{uf})
                  </h4>
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(kit.localGroupPost)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => void copyText(kit.localGroupPost, 'group')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      {copiedId === 'group' ? (
                        <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copiar
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                  {kit.localGroupPost}
                </p>
              </div>

              {/* Card 4: Caption & Regional Hashtags */}
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <Hash className="w-4 h-4 text-[#C6A15B]" />
                    Legenda + Hashtags Regionais
                  </h4>
                  <button
                    type="button"
                    onClick={() => void copyText(kit.captionAndHashtags, 'caption')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    {copiedId === 'caption' ? (
                      <ClipboardCheck className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Copiar
                  </button>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                  {kit.captionAndHashtags}
                </p>
                <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{kit.oabComplianceNote}</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
