import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Check,
  Cpu,
  FileText,
  Layers,
  Lock,
  Megaphone,
  Menu,
  Scale,
  ShieldCheck,
  Target,
  Users,
  X,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { useApp } from '../contexts/AppContext';
import { BrandLogo } from '../components/BrandLogo';
import { formatCurrencyBRL } from '../types';

export const LandingSite: React.FC = () => {
  const { plans, user, platformSettings, notify } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<'terms' | 'privacy' | null>(null);
  const [imgError, setImgError] = useState(false);

  const [demoForm, setDemoForm] = useState({
    fullName: '',
    officeName: '',
    email: '',
    phone: '',
    specialty: 'Previdenciário e Trabalhista',
    consentAccepted: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoForm.consentAccepted) {
      notify('error', 'Confirme o aviso de privacidade (LGPD) antes de enviar.');
      return;
    }
    setSubmitting(true);
    try {
      const reqId = `demo_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
      await setDoc(doc(db, 'demoRequests', reqId), {
        fullName: demoForm.fullName.trim().slice(0, 140),
        officeName: demoForm.officeName.trim().slice(0, 160),
        email: demoForm.email.trim().toLowerCase().slice(0, 200),
        phone: demoForm.phone.trim().slice(0, 40),
        specialty: demoForm.specialty.slice(0, 80),
        consentAccepted: true,
        status: 'novo',
        createdAt: serverTimestamp(),
      });
      setSubmitted(true);
      setDemoForm({
        fullName: '',
        officeName: '',
        email: '',
        phone: '',
        specialty: 'Previdenciário e Trabalhista',
        consentAccepted: false,
      });
      notify('success', 'Solicitação de demonstração registrada com sucesso.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao registrar solicitação.';
      notify('error', `Não foi possível enviar: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  };

  const capabilities = [
    { icon: Target, title: 'Gestão de Contatos (CRM)', desc: 'Funil Kanban de 7 etapas com histórico e triagem administrativa.' },
    { icon: Megaphone, title: 'Campanhas e Resultados', desc: 'Registro transparente de investimento e origem de cada contato.' },
    { icon: Layers, title: 'Landing Pages Profissionais', desc: 'Páginas informativas responsivas com aviso de privacidade LGPD.' },
    { icon: Cpu, title: 'Inteligência Artificial Jurídica', desc: 'Resumos administrativos separados para Previdenciário, Trabalhista e Agência.' },
    { icon: BarChart3, title: 'Relatórios e Indicadores', desc: 'Métricas reais calculadas do banco com exportação em CSV e PDF.' },
    { icon: Users, title: 'Operação para seu Escritório', desc: 'Isolamento multiempresa, papéis RBAC e trilha completa de auditoria.' },
  ];

  const steps = [
    {
      num: '01.',
      title: 'Centralize origens e formulários informativos',
      body: 'Publique páginas educativas para Direito Previdenciário e Trabalhista com registro automático de consentimento LGPD e origem de campanha.',
    },
    {
      num: '02.',
      title: 'Organize a triagem administrativa no CRM',
      body: 'Acompanhe cada contato do primeiro registro até o agendamento da consulta, sem prometer resultados nem automatizar pareceres jurídicos.',
    },
    {
      num: '03.',
      title: 'Apoie a equipe com IA administrativa auditada',
      body: 'Resuma formulários, identifique campos ausentes e prepare pautas objetivas para a análise privativa do advogado responsável.',
    },
    {
      num: '04.',
      title: 'Decida com indicadores reais do escritório',
      body: 'Acompanhe evolução mensal, distribuição por especialidade, tempo de atendimento e relatórios exportáveis em CSV e PDF.',
    },
  ];

  return (
    <div className="min-h-screen bg-white text-[#101827] flex flex-col">
      {/* Top Bar — Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-[#101827]/95 backdrop-blur border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link to="/" className="shrink-0">
            <BrandLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a href="#plataforma" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Plataforma
            </a>
            <a href="#recursos" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Recursos
            </a>
            <a href="#como-funciona" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Como funciona
            </a>
            <a href="#planos" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Planos
            </a>
            <a href="#contato" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
              Contato
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={user ? '/app' : '/login'}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-semibold hover:bg-[#d4b06b] transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Acessar Painel' : 'Entrar'}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Abrir menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#101827] border-t border-white/10 px-6 py-4 flex flex-col gap-3 text-sm text-slate-200">
            <a href="#plataforma" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Plataforma</a>
            <a href="#recursos" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Recursos</a>
            <a href="#como-funciona" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Como funciona</a>
            <a href="#planos" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Planos</a>
            <a href="#contato" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Contato</a>
            <Link
              to={user ? '/app' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-lg bg-[#C6A15B] text-[#101827] font-semibold"
            >
              {user ? 'Acessar Painel' : 'Entrar na plataforma'}
            </Link>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="plataforma" className="bg-[#101827] text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-medium tracking-wide text-[#E6C684]">
              Marketing Jurídico · CRM Multiempresa · Inteligência Artificial
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight leading-[1.1] text-balance">
              Inteligência e tecnologia para organizar o{' '}
              <span className="text-[#C6A15B]">marketing jurídico.</span>
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              Centralize contatos, organize atendimentos, acompanhe campanhas e utilize inteligência
              artificial para otimizar a gestão administrativa do seu escritório.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to={user ? '/app' : '/login'}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C6A15B] text-[#101827] font-semibold text-sm hover:bg-[#d4b06b] transition-colors whitespace-nowrap"
              >
                Conhecer a plataforma
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/tira-duvidas"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-[#C6A15B]/60 text-[#E6C684] font-semibold text-sm hover:bg-[#C6A15B]/10 transition-colors whitespace-nowrap"
              >
                Tira-Dúvidas por Cidade
              </Link>
              <a
                href="#contato"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg border border-white/25 text-white font-medium text-sm hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Solicitar demonstração
              </a>
            </div>

            <div className="pt-6 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#C6A15B] shrink-0" />
                <span>Conformidade com a LGPD</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Lock className="w-4 h-4 text-[#C6A15B] shrink-0" />
                <span>Ambiente seguro e multiempresa</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Scale className="w-4 h-4 text-[#C6A15B] shrink-0" />
                <span>Foco em Previdenciário e Trabalhista</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-white/15 bg-[#172C49] p-3 shadow-2xl">
              <div className="flex items-center justify-between px-3 py-2 border-b border-white/10 text-xs text-slate-300">
                <span className="font-medium text-white">Painel do Escritório — Visão Operacional</span>
                <span className="font-mono-tabular text-[#E6C684]">app.juridicoleads.ai</span>
              </div>
              <div className="mt-2 rounded-xl overflow-hidden bg-[#0D1524] aspect-[16/10] flex items-center justify-center">
                {!imgError ? (
                  <img
                    src="/assets/aistudio/file_000000004d08820ebe150c505bbca311_c1bc3324.png"
                    alt="Prévia do Dashboard do Escritório na plataforma JURÍDICO LEADS AI"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <div className="p-8 text-center space-y-2">
                    <Scale className="w-10 h-10 text-[#C6A15B] mx-auto" />
                    <p className="text-sm font-semibold text-white">Dashboard Multiempresa</p>
                    <p className="text-xs text-slate-400">CRM Kanban, Previdenciário, Trabalhista e Relatórios</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capability Strip (6-Column Horizontal Strip matching Reference Design) */}
      <section id="recursos" className="bg-[#F3F5F8] border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col items-center text-center space-y-2.5 px-2"
                >
                  <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 text-[#101827] flex items-center justify-center shadow-xs">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-sm font-bold text-[#101827] leading-snug">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed hidden sm:block">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Specialized Legal Areas & How It Works */}
      <section id="como-funciona" className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-6 space-y-16">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold text-[#9A7835]">Para Escritórios de Advocacia</p>
              <h2 className="font-display text-3xl font-bold text-[#101827] tracking-tight text-balance">
                Estrutura dedicada para Direito Previdenciário e Trabalhista.
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                O {platformSettings.platformName} é uma ferramenta tecnológica e administrativa.
                Não promete resultados jurídicos, não garante contratações e não realiza captação
                irregular de clientela. A análise jurídica e a contratação são prerrogativas exclusivas
                do advogado.
              </p>
              <div className="pt-2 space-y-3">
                <div className="p-4 rounded-xl bg-[#F3F5F8] border border-slate-200 space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#101827]">
                    <ShieldCheck className="w-4 h-4 text-[#172C49]" />
                    Módulo Previdenciário
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Formulários para aposentadorias, BPC/LOAS, incapacidade, pensão e revisões, com registro de situação no INSS e consentimento LGPD.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-[#F3F5F8] border border-slate-200 space-y-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#101827]">
                    <Briefcase className="w-4 h-4 text-[#172C49]" />
                    Módulo Trabalhista
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Triagem administrativa para rescisão, verbas rescisórias, horas extras, FGTS, vínculo e acidente de trabalho, sem conclusões automáticas.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-6">
              {steps.map((s) => (
                <div key={s.num} className="p-6 rounded-xl border border-slate-200 bg-white space-y-2.5">
                  <span className="font-mono-tabular text-sm font-semibold text-[#C6A15B]">{s.num}</span>
                  <h3 className="font-display text-base font-bold text-[#101827]">{s.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Plans Section */}
      <section id="planos" className="bg-[#F3F5F8] py-20 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold text-[#9A7835]">Assinaturas SaaS</p>
            <h2 className="font-display text-3xl font-bold text-[#101827] tracking-tight">
              Planos transparentes para o porte do seu escritório.
            </h2>
            <p className="text-sm text-slate-600">
              Cada plano define limites claros de usuários, contatos, armazenamento e utilização mensal de IA administrativa.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const featured = plan.id === 'pro';
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-8 flex flex-col justify-between border ${
                    featured
                      ? 'bg-[#101827] text-white border-[#C6A15B]'
                      : 'bg-white text-[#101827] border-slate-200'
                  }`}
                >
                  <div className="space-y-6">
                    <div className="space-y-1">
                      <p className={`text-xs font-semibold ${featured ? 'text-[#C6A15B]' : 'text-slate-500'}`}>
                        {plan.id === 'starter'
                          ? 'Para escritórios em estruturação'
                          : plan.id === 'pro'
                          ? 'Mais escolhido por bancas ativas'
                          : 'Para operações completas e agências'}
                      </p>
                      <h3 className="font-display text-2xl font-bold">{plan.name}</h3>
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="font-mono-tabular text-3xl font-bold">
                        {formatCurrencyBRL(plan.priceMonthly)}
                      </span>
                      <span className={`text-xs ${featured ? 'text-slate-300' : 'text-slate-500'}`}>
                        /mês
                      </span>
                    </div>

                    <ul className="space-y-3 text-sm pt-2 border-t border-current/10">
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#C6A15B] shrink-0" />
                        <span>Até <strong className="tabular-nums">{plan.maxUsers}</strong> usuários com RBAC</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#C6A15B] shrink-0" />
                        <span>Até <strong className="tabular-nums">{plan.maxLeads.toLocaleString('pt-BR')}</strong> contatos no CRM</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#C6A15B] shrink-0" />
                        <span><strong className="tabular-nums">{plan.aiQuotaMonthly}</strong> análises mensais de IA Jurídica</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#C6A15B] shrink-0" />
                        <span><strong className="tabular-nums">{(plan.storageMb / 1024).toFixed(0)} GB</strong> de armazenamento documental</span>
                      </li>
                      <li className="flex items-center gap-2.5">
                        <Check className="w-4 h-4 text-[#C6A15B] shrink-0" />
                        <span>Isolamento multiempresa + relatórios CSV e PDF</span>
                      </li>
                    </ul>
                  </div>

                  <a
                    href="#contato"
                    className={`mt-8 w-full inline-flex justify-center items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                      featured
                        ? 'bg-[#C6A15B] text-[#101827] hover:bg-[#d4b06b]'
                        : 'bg-[#101827] text-white hover:bg-[#172C49]'
                    }`}
                  >
                    Solicitar plano {plan.name}
                  </a>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Demo Request / Contact Section */}
      <section id="contato" className="bg-white py-20 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-semibold text-[#9A7835]">Demonstração Técnica</p>
            <h2 className="font-display text-3xl font-bold text-[#101827] tracking-tight text-balance">
              Agende uma apresentação para o seu escritório.
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Conheça na prática o CRM Kanban, os formulários de triagem Previdenciário e Trabalhista,
              o Landing Page Builder e os controles de segurança e LGPD.
            </p>
            <div className="pt-4 space-y-2 text-xs text-slate-500">
              <p className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#172C49]" />
                Atendimento para escritórios individuais, sociedades e agências jurídicas.
              </p>
              <p className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#172C49]" />
                Os dados informados serão usados exclusivamente para responder ao seu pedido de demonstração.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {submitted ? (
              <div className="p-8 rounded-2xl bg-[#F3F5F8] border border-emerald-200 space-y-4">
                <h3 className="font-display text-xl font-bold text-[#101827]">
                  Solicitação registrada com sucesso
                </h3>
                <p className="text-sm text-slate-600">
                  Recebemos o contato do seu escritório no banco de dados da plataforma. Nossa equipe
                  entrará em contato pelo canal informado.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="px-4 py-2 rounded-lg bg-[#101827] text-white text-sm font-medium"
                >
                  Enviar nova solicitação
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleDemoSubmit}
                className="p-8 rounded-2xl bg-[#F3F5F8] border border-slate-200 space-y-4"
              >
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nome completo *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={140}
                      value={demoForm.fullName}
                      onChange={(e) => setDemoForm({ ...demoForm, fullName: e.target.value })}
                      placeholder="Ex.: Dra. Camila Ferreira"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-[#172C49]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Nome do escritório *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={160}
                      value={demoForm.officeName}
                      onChange={(e) => setDemoForm({ ...demoForm, officeName: e.target.value })}
                      placeholder="Ex.: Ferreira & Associados Advocacia"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-[#172C49]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      E-mail profissional *
                    </label>
                    <input
                      type="email"
                      required
                      value={demoForm.email}
                      onChange={(e) => setDemoForm({ ...demoForm, email: e.target.value })}
                      placeholder="contato@escritorio.adv.br"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-[#172C49]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Telefone / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      required
                      minLength={8}
                      value={demoForm.phone}
                      onChange={(e) => setDemoForm({ ...demoForm, phone: e.target.value })}
                      placeholder="(11) 99999-0000"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-[#172C49]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Área principal de atuação
                  </label>
                  <select
                    value={demoForm.specialty}
                    onChange={(e) => setDemoForm({ ...demoForm, specialty: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:border-[#172C49]"
                  >
                    <option value="Previdenciário e Trabalhista">Previdenciário e Trabalhista</option>
                    <option value="Direito Previdenciário">Direito Previdenciário</option>
                    <option value="Direito Trabalhista">Direito Trabalhista</option>
                    <option value="Agência de Marketing Jurídico">Agência de Marketing Jurídico</option>
                  </select>
                </div>

                <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={demoForm.consentAccepted}
                    onChange={(e) => setDemoForm({ ...demoForm, consentAccepted: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300"
                  />
                  <span>
                    Autorizo o tratamento destes dados para agendamento da demonstração, em conformidade
                    com a Política de Privacidade e a LGPD (Lei nº 13.709/2018).
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto px-6 py-3 rounded-lg bg-[#101827] text-white text-sm font-semibold hover:bg-[#172C49] disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Registrando solicitação...' : 'Solicitar demonstração'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Corporate Footer */}
      <footer className="bg-[#101827] text-slate-400 border-t border-white/10 mt-auto">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <BrandLogo variant="dark" size="sm" />
            <p className="text-xs text-slate-400 max-w-md">
              {platformSettings.slogan} Ferramenta tecnológica e administrativa; não presta consultoria jurídica.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs">
            <button type="button" onClick={() => setLegalModal('terms')} className="hover:text-white transition-colors">
              Termos de Uso
            </button>
            <button type="button" onClick={() => setLegalModal('privacy')} className="hover:text-white transition-colors">
              Política de Privacidade (LGPD)
            </button>
            <Link to="/tira-duvidas" className="hover:text-white transition-colors">
              Central Tira-Dúvidas
            </Link>
            <Link to="/guia" className="hover:text-white transition-colors">
              Guias por Cidade
            </Link>
            <Link to="/login" className="hover:text-white transition-colors">
              Acesso Escritório
            </Link>
            <Link to="/admin" className="text-[#E6C684] hover:text-white transition-colors font-medium">
              Painel Master (/admin)
            </Link>
          </div>
        </div>
      </footer>

      {/* Legal Documents Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#101827]">
                {legalModal === 'terms' ? 'Termos de Uso' : 'Política de Privacidade e LGPD'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {legalModal === 'terms' ? platformSettings.termsOfUse : platformSettings.privacyPolicy}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-4 py-2 rounded-lg bg-[#101827] text-white text-sm font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
