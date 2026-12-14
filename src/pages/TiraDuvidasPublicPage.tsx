import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileText,
  HelpCircle,
  Loader2,
  MapPin,
  MessageCircle,
  Scale,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { BrandLogo } from '../components/BrandLogo';
import { BRAZIL_STATES_CITIES, BROAD_LEGAL_AREAS } from '../types';

interface ClarityResult {
  overview: string;
  documents: string[];
  attentionPoints: string[];
  lawyerQuestions: string[];
  viralWhatsappText: string;
  oabNotice: string;
}

export const TiraDuvidasPublicPage: React.FC = () => {
  const [searchParams] = useSearchParams();

  const paramOrgId = (searchParams.get('org') || '').trim().slice(0, 128);
  const paramUf = (searchParams.get('uf') || 'SP').trim().toUpperCase();
  const initialUf = BRAZIL_STATES_CITIES[paramUf] ? paramUf : 'SP';
  const paramCity = (searchParams.get('cidade') || '').trim();
  const paramArea = (searchParams.get('area') || '').trim();
  const paramTopic = (searchParams.get('assunto') || '').trim();
  const paramRef = (searchParams.get('ref') || '').trim().slice(0, 100);
  const paramUtm = (searchParams.get('utm_source') || '').trim().slice(0, 100);

  const initialAreaObj =
    BROAD_LEGAL_AREAS.find(
      (a) =>
        a.id === paramArea.toLowerCase() ||
        a.label.toLowerCase() === paramArea.toLowerCase()
    ) || BROAD_LEGAL_AREAS[0];

  const [stateUf, setStateUf] = useState(initialUf);
  const [city, setCity] = useState(paramCity || BRAZIL_STATES_CITIES[initialUf].cities[0]);
  const [customCity, setCustomCity] = useState(
    paramCity && !BRAZIL_STATES_CITIES[initialUf].cities.includes(paramCity) ? paramCity : ''
  );
  const [selectedAreaId, setSelectedAreaId] = useState(initialAreaObj.id);
  const [selectedTopic, setSelectedTopic] = useState(
    paramTopic || initialAreaObj.topics[0]
  );
  const [question, setQuestion] = useState('');

  const [loadingClarity, setLoadingClarity] = useState(false);
  const [clarityError, setClarityError] = useState('');
  const [clarity, setClarity] = useState<ClarityResult | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Opt-in request form state
  const [fullName, setFullName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [email, setEmail] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [requestSaved, setRequestSaved] = useState(false);
  const [requestError, setRequestError] = useState('');

  const currentArea = useMemo(
    () => BROAD_LEGAL_AREAS.find((a) => a.id === selectedAreaId) || BROAD_LEGAL_AREAS[0],
    [selectedAreaId]
  );

  const activeCity = (customCity.trim() || city).trim() || 'São Paulo';

  const handleStateChange = (nextUf: string) => {
    setStateUf(nextUf);
    const list = BRAZIL_STATES_CITIES[nextUf]?.cities || [];
    setCity(list[0] || '');
    setCustomCity('');
  };

  const handleAreaChange = (areaId: string) => {
    setSelectedAreaId(areaId);
    const areaObj = BROAD_LEGAL_AREAS.find((a) => a.id === areaId);
    if (areaObj) {
      setSelectedTopic(areaObj.topics[0]);
    }
  };

  const buildShareableUrl = (refTag = 'wa_viral') => {
    const url = new URL('/tira-duvidas', window.location.origin);
    if (paramOrgId) url.searchParams.set('org', paramOrgId);
    url.searchParams.set('uf', stateUf);
    url.searchParams.set('cidade', activeCity);
    url.searchParams.set('area', currentArea.id);
    url.searchParams.set('assunto', selectedTopic);
    url.searchParams.set('ref', refTag);
    return url.toString();
  };

  const handleGenerateClarity = async (e: React.FormEvent) => {
    e.preventDefault();
    setClarityError('');
    if (question.trim().length < 8) {
      setClarityError('Descreva brevemente sua dúvida ou situação (mínimo de 8 caracteres).');
      return;
    }

    setLoadingClarity(true);
    try {
      const res = await fetch('/api/ai/tira-duvidas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          legalArea: currentArea.label,
          topic: selectedTopic,
          city: activeCity,
          state: stateUf,
          question: question.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClarityError(data.error || 'Não foi possível gerar a explicação educativa agora.');
      } else {
        setClarity(data.clarity);
      }
    } catch {
      setClarityError('Erro de conexão ao consultar o guia educativo. Tente novamente.');
    } finally {
      setLoadingClarity(false);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(buildShareableUrl('link_direto'));
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2600);
    } catch {
      setCopiedLink(false);
    }
  };

  const whatsappShareHref = useMemo(() => {
    const shareUrl = buildShareableUrl('wa_viral');
    const hookText =
      clarity?.viralWhatsappText ||
      `Olha esse Tira-Dúvidas Jurídico gratuito sobre ${selectedTopic} em ${activeCity}/${stateUf} — explica os documentos e direitos de forma clara:`;
    return `https://wa.me/?text=${encodeURIComponent(`${hookText}\n\n${shareUrl}`)}`;
  }, [clarity, selectedTopic, activeCity, stateUf, currentArea.id, paramOrgId]);

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestError('');

    if (fullName.trim().length < 2) {
      setRequestError('Informe seu nome completo.');
      return;
    }
    const cleanWhatsapp = whatsapp.trim();
    if (cleanWhatsapp.replace(/\D/g, '').length < 10) {
      setRequestError('Informe um número de WhatsApp válido com DDD.');
      return;
    }
    if (!consentAccepted) {
      setRequestError('É obrigatório confirmar o consentimento LGPD para enviar seu pedido.');
      return;
    }

    setSubmittingRequest(true);
    const inquiryId = `inq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const questionText =
      question.trim() || `Solicitação de clareza educativa sobre ${selectedTopic} em ${activeCity}/${stateUf}.`;
    const claritySummary = clarity
      ? `${clarity.overview}\n\nDocumentos sugeridos: ${clarity.documents.join('; ')}`.slice(0, 2000)
      : undefined;

    try {
      await setDoc(doc(db, 'publicInquiries', inquiryId), {
        ...(paramOrgId ? { orgId: paramOrgId } : {}),
        fullName: fullName.trim().slice(0, 160),
        whatsapp: cleanWhatsapp.slice(0, 40),
        ...(email.trim() ? { email: email.trim().slice(0, 200) } : {}),
        city: activeCity.slice(0, 100),
        state: stateUf.slice(0, 4),
        legalArea: currentArea.label.slice(0, 100),
        topic: selectedTopic.slice(0, 140),
        question: questionText.slice(0, 1500),
        ...(claritySummary ? { aiClaritySummary: claritySummary } : {}),
        sourceChannel: paramRef ? 'tira_duvidas_viral' : 'busca_regional',
        ...(paramRef ? { referralCode: paramRef } : {}),
        ...(paramUtm ? { utmSource: paramUtm } : {}),
        consentAccepted: true,
        status: 'novo',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // If accessed via a specific law firm's tracked URL (?org=...), also create the lead in that tenant's isolated CRM
      if (paramOrgId) {
        const leadId = `lead_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
        await setDoc(doc(db, 'organizations', paramOrgId, 'leads', leadId), {
          orgId: paramOrgId,
          fullName: fullName.trim().slice(0, 160),
          phone: cleanWhatsapp.slice(0, 40),
          ...(email.trim() ? { email: email.trim().slice(0, 200) } : {}),
          specialty: currentArea.specialty,
          category: `${currentArea.label} — ${selectedTopic}`.slice(0, 120),
          status: 'novo_contato',
          source: `Tira-Dúvidas (${activeCity}/${stateUf})`,
          city: activeCity.slice(0, 100),
          state: stateUf.slice(0, 4),
          inboundChannel: 'tira_duvidas',
          ...(paramRef ? { whatsappRef: paramRef } : {}),
          ...(paramUtm ? { utmSource: paramUtm } : {}),
          preferredChannel: 'WhatsApp',
          notes: `Dúvida enviada pelo Tira-Dúvidas: ${questionText}`.slice(0, 2900),
          ...(claritySummary ? { triageSummary: claritySummary } : {}),
          consentAccepted: true,
          createdBy: 'public_landing_page',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => undefined);
      }

      setRequestSaved(true);
    } catch {
      setRequestError('Não foi possível registrar seu pedido agora. Tente novamente em instantes.');
    } finally {
      setSubmittingRequest(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F3F5F8] dark:bg-[#0B1220] text-[#101827] dark:text-slate-100">
      {/* Top Bar */}
      <header className="bg-[#101827] border-b border-white/10 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link
              to="/guia"
              className="hidden sm:inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              Guias por Cidade
            </Link>
            <Link
              to="/"
              className="hidden md:inline-flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar ao início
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

      {/* Hero Band */}
      <section className="bg-[#101827] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase text-[#C6A15B]">
              <HelpCircle className="w-4 h-4" />
              Central Educativa Tira-Dúvidas • Brasil ({activeCity}/{stateUf})
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
              Entenda seu problema jurídico com{' '}
              <span className="text-[#C6A15B]">clareza imediata</span> na sua cidade.
            </h1>
            <p className="text-slate-300 text-base max-w-2xl leading-relaxed">
              Escolha sua cidade e o assunto que está tirando seu sono. Receba um guia educativo
              organizado com documentos importantes, pontos de atenção e, se desejar, solicite uma
              triagem administrativa voluntária.
            </p>
          </div>
          <div className="lg:col-span-4 bg-[#172C49]/80 border border-white/10 rounded-xl p-5 space-y-2.5 text-sm">
            <div className="flex items-center gap-2 font-semibold text-[#C6A15B]">
              <ShieldCheck className="w-4 h-4" />
              100% Ético, Informativo e LGPD
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">
              Ferramenta educativa de esclarecimento inicial (Provimento OAB 205/2021). Não garante
              resultados e não substitui consulta individual com advogado(a) habilitado(a).
            </p>
          </div>
        </div>
      </section>

      {/* Main Two-Column Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 grid lg:grid-cols-12 gap-8 items-start">
        {/* Left: Interactive Clarity Wizard + Result */}
        <div className="lg:col-span-7 space-y-6">
          <form
            onSubmit={handleGenerateClarity}
            className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-5"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#C6A15B]" />
                  1. Escolha sua Cidade e o Assunto da Dúvida
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Personalizamos a explicação educativa para sua realidade e região.
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Estado (UF)
                </label>
                <select
                  value={stateUf}
                  onChange={(e) => handleStateChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {Object.entries(BRAZIL_STATES_CITIES).map(([uf, info]) => (
                    <option key={uf} value={uf}>
                      {uf} — {info.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Cidade Principal
                </label>
                <select
                  value={city}
                  onChange={(e) => {
                    setCity(e.target.value);
                    setCustomCity('');
                  }}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {(BRAZIL_STATES_CITIES[stateUf]?.cities || []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Ou digite outra cidade
                </label>
                <input
                  type="text"
                  value={customCity}
                  onChange={(e) => setCustomCity(e.target.value)}
                  placeholder="Ex: Jundiaí"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Área Jurídica
                </label>
                <select
                  value={selectedAreaId}
                  onChange={(e) => handleAreaChange(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {BROAD_LEGAL_AREAS.map((area) => (
                    <option key={area.id} value={area.id}>
                      {area.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Assunto / Problema Específico
                </label>
                <select
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                >
                  {currentArea.topics.map((topic) => (
                    <option key={topic} value={topic}>
                      {topic}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Conte em poucas palavras sua dúvida ou problema
                </label>
                <button
                  type="button"
                  onClick={() => setQuestion(currentArea.samplePain)}
                  className="text-xs font-medium text-[#172C49] dark:text-[#C6A15B] hover:underline"
                >
                  Usar exemplo deste tema
                </button>
              </div>
              <textarea
                rows={4}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={`Ex: ${currentArea.samplePain}`}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#C6A15B]"
              />
            </div>

            {clarityError && (
              <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {clarityError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={loadingClarity}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] font-semibold text-sm hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
              >
                {loadingClarity ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Gerando guia educativo...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Obter Clareza Educativa Agora
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <ClipboardCheck className="w-4 h-4 text-emerald-600" />
                    Link copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copiar link para {activeCity}
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Educational AI Clarity Output */}
          {clarity && (
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#C6A15B]">
                    Guia Educativo • {activeCity}/{stateUf}
                  </span>
                  <h3 className="text-xl font-bold mt-0.5">{selectedTopic}</h3>
                </div>
                <a
                  href={whatsappShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
                >
                  <Share2 className="w-4 h-4" />
                  Compartilhar no WhatsApp
                </a>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-bold flex items-center gap-2 text-[#172C49] dark:text-slate-200">
                  <Scale className="w-4 h-4 text-[#C6A15B]" />
                  Explicação Clara do Assunto
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {clarity.overview}
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-[#F3F5F8] dark:bg-slate-900/70 rounded-lg p-4 space-y-2.5">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#C6A15B]" />
                    Documentos Úteis para Reunir
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {clarity.documents.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-[#F3F5F8] dark:bg-slate-900/70 rounded-lg p-4 space-y-2.5">
                  <h4 className="text-sm font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    Pontos de Atenção
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {clarity.attentionPoints.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B] shrink-0 mt-1.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
                <h4 className="text-sm font-bold">
                  Perguntas inteligentes para levar a um advogado em {activeCity}/{stateUf}
                </h4>
                <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 dark:text-slate-300">
                  {clarity.lawyerQuestions.map((q, idx) => (
                    <li key={idx}>{q}</li>
                  ))}
                </ol>
              </div>

              <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200">
                {clarity.oabNotice}
              </div>
            </div>
          )}
        </div>

        {/* Right: Opt-In Request Intake + Viral WhatsApp Share Card */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4 mb-5">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-emerald-600" />
                2. Solicitar Triagem / Enviar Pedido
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Quer que um escritório analise sua situação em <strong>{activeCity}/{stateUf}</strong>?
                Envie seu pedido voluntariamente com registro LGPD.
              </p>
            </div>

            {requestSaved ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-bold">Pedido registrado com sucesso!</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Sua dúvida sobre <strong>{selectedTopic}</strong> ({activeCity}/{stateUf}) foi
                    encaminhada com rastreamento e registro de consentimento LGPD para triagem administrativa.
                  </p>
                </div>
                <div className="pt-2 flex flex-col gap-2">
                  <a
                    href={whatsappShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    Ajudar alguém no WhatsApp com este Tira-Dúvidas
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setRequestSaved(false);
                      setFullName('');
                      setWhatsapp('');
                      setEmail('');
                      setConsentAccepted(false);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
                  >
                    Registrar outra dúvida
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitRequest} className="space-y-4">
                <div className="p-3 rounded-lg bg-[#F3F5F8] dark:bg-slate-900 text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Localidade:</span>
                    <span className="font-semibold">{activeCity}/{stateUf}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Assunto:</span>
                    <span className="font-semibold text-right">{selectedTopic}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Seu nome completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ex: Maria Aparecida Silva"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    WhatsApp com DDD *
                  </label>
                  <input
                    type="tel"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    E-mail (opcional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-[#101827] focus:ring-[#C6A15B]"
                  />
                  <span>
                    Autorizo o uso dos dados informados exclusivamente para triagem administrativa e
                    retorno de atendimento conforme a LGPD (Lei nº 13.709/2018).
                  </span>
                </label>

                {requestError && (
                  <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 text-xs">
                    {requestError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingRequest}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#C6A15B] hover:bg-[#b5914b] text-[#101827] font-bold text-sm transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submittingRequest ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Registrando pedido...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Enviar Pedido de Triagem
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Viral WhatsApp Educational Share Box */}
          <div className="bg-[#101827] text-white rounded-xl p-6 space-y-3 border border-white/10">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#C6A15B]" />
              Conhece alguém com essa mesma dúvida?
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Compartilhe este Tira-Dúvidas educativo no WhatsApp. Quem abrir pelo seu link já cai
              direto no assunto <strong>{selectedTopic}</strong> em <strong>{activeCity}/{stateUf}</strong>.
            </p>
            <a
              href={whatsappShareHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Compartilhar no WhatsApp
            </a>
          </div>
        </aside>
      </main>
    </div>
  );
};
