import React, { useState } from 'react';
import {
  ExternalLink,
  Eye,
  Globe,
  Layers,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { LandingPage, LandingTemplate, LegalSpecialty, slugify } from '../../types';

const TEMPLATE_PRESETS: Record<
  LandingTemplate,
  {
    label: string;
    specialty: LegalSpecialty;
    headline: string;
    subheadline: string;
    sections: { title: string; content: string }[];
  }
> = {
  previdenciario: {
    label: 'Página Informativa Previdenciária',
    specialty: 'previdenciario',
    headline: 'Informações essenciais sobre aposentadoria e benefícios do INSS',
    subheadline:
      'Entenda os documentos normalmente analisados em pedidos previdenciários e solicite contato administrativo com nossa equipe.',
    sections: [
      {
        title: 'Organização de documentos do CNIS',
        content:
          'Antes da análise jurídica individualizada, reunir carteira de trabalho, carnês e extrato do CNIS agiliza o atendimento.',
      },
      {
        title: 'Atendimento conforme o Código de Ética da OAB',
        content:
          'Esta página tem finalidade exclusivamente informativa e não representa promessa de concessão de benefício.',
      },
    ],
  },
  trabalhista: {
    label: 'Página Informativa Trabalhista',
    specialty: 'trabalhista',
    headline: 'Orientações gerais sobre verbas rescisórias e relações de trabalho',
    subheadline:
      'Tire dúvidas iniciais sobre organização de documentos trabalhistas e solicite agendamento com um advogado.',
    sections: [
      {
        title: 'Documentos habituais na entrevista inicial',
        content:
          'Termo de rescisão, holerites, extrato do FGTS e registros de ponto costumam auxiliar a avaliação técnica.',
      },
      {
        title: 'Análise privativa do advogado',
        content:
          'Cada vínculo possui particularidades que só podem ser avaliadas em consulta jurídica individualizada.',
      },
    ],
  },
  institucional: {
    label: 'Página Institucional do Escritório',
    specialty: 'outros',
    headline: 'Atuação jurídica técnica com atendimento transparente e ético',
    subheadline:
      'Conheça as áreas de atuação do escritório e solicite atendimento administrativo para agendar sua consulta.',
    sections: [
      {
        title: 'Nossa atuação',
        content: 'Atendimento especializado em Direito Previdenciário e Direito Trabalhista.',
      },
    ],
  },
  educativo: {
    label: 'Página de Conteúdo Educativo',
    specialty: 'previdenciario',
    headline: 'Guia informativo: prazos e etapas de requerimentos administrativos',
    subheadline:
      'Conteúdo educativo desenvolvido para esclarecer conceitos frequentes sem substituir a consultoria jurídica.',
    sections: [
      {
        title: 'Por que acompanhar protocolos administrativos',
        content: 'Manter protocolos e datas organizados evita perda de prazos importantes.',
      },
    ],
  },
};

export const LandingPagesPage: React.FC = () => {
  const {
    activeOrg,
    landingPages,
    activeMemberRole,
    createLandingPage,
    updateLandingPage,
    deleteLandingPage,
  } = useApp();

  const canManage = ['SUPER_ADMIN', 'AGENCY_ADMIN', 'OFFICE_ADMIN'].includes(activeMemberRole);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [editing, setEditing] = useState(false);

  const [form, setForm] = useState({
    title: 'Guia Informativo Previdenciário',
    slug: slugify(`${activeOrg?.slug || 'escritorio'}-previdenciario`),
    template: 'previdenciario' as LandingTemplate,
    specialty: 'previdenciario' as LegalSpecialty,
    headline: TEMPLATE_PRESETS.previdenciario.headline,
    subheadline: TEMPLATE_PRESETS.previdenciario.subheadline,
    officeName: activeOrg?.name || 'Escritório de Advocacia',
    privacyNotice:
      'Autorizo o uso destes dados exclusivamente para retorno administrativo do escritório, nos termos da LGPD (Lei nº 13.709/2018).',
    sections: TEMPLATE_PRESETS.previdenciario.sections,
    published: true,
  });

  const applyTemplate = (tpl: LandingTemplate) => {
    const preset = TEMPLATE_PRESETS[tpl];
    setForm((prev) => ({
      ...prev,
      template: tpl,
      specialty: preset.specialty,
      title: preset.label,
      slug: slugify(`${activeOrg?.slug || 'escritorio'}-${tpl}-${Date.now().toString(36).slice(-3)}`),
      headline: preset.headline,
      subheadline: preset.subheadline,
      sections: preset.sections,
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createLandingPage({
      ...form,
      officeName: form.officeName || activeOrg?.name || 'Escritório',
    });
    setEditing(false);
  };

  const handleTogglePublish = (lp: LandingPage) => {
    void updateLandingPage(lp, { published: !lp.published });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-[#C6A15B]" />
            Landing Page Builder
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Crie páginas informativas éticas (sem promessas de causa) com formulário LGPD integrado direto ao CRM.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b]"
          >
            <Plus className="w-4 h-4" />
            {editing ? 'Fechar construtor' : 'Nova Landing Page'}
          </button>
        )}
      </div>

      {/* Builder Editor + Live Preview */}
      {editing && (
        <div className="grid xl:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreate}
            className="xl:col-span-6 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-sm"
          >
            <h2 className="font-display text-base font-bold">Configurar Página Informativa</h2>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Modelo pronto</label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(TEMPLATE_PRESETS) as LandingTemplate[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyTemplate(key)}
                    className={`p-2.5 rounded-lg border text-left text-xs font-semibold ${
                      form.template === key
                        ? 'bg-[#101827] text-white border-[#C6A15B]'
                        : 'border-slate-200 dark:border-slate-700 hover:border-[#C6A15B]'
                    }`}
                  >
                    {TEMPLATE_PRESETS[key].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Título interno *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">URL amigável (/lp/slug) *</label>
                <input
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Nome do escritório exibido *</label>
                <input
                  type="text"
                  required
                  value={form.officeName}
                  onChange={(e) => setForm({ ...form, officeName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Especialidade</label>
                <select
                  value={form.specialty}
                  onChange={(e) => setForm({ ...form, specialty: e.target.value as LegalSpecialty })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
                >
                  <option value="previdenciario">Direito Previdenciário</option>
                  <option value="trabalhista">Direito Trabalhista</option>
                  <option value="outros">Institucional / Outros</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Headline principal *</label>
              <input
                type="text"
                required
                value={form.headline}
                onChange={(e) => setForm({ ...form, headline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Subheadline</label>
              <textarea
                rows={2}
                value={form.subheadline}
                onChange={(e) => setForm({ ...form, subheadline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Aviso de privacidade LGPD (obrigatório) *</label>
              <textarea
                rows={2}
                required
                minLength={10}
                value={form.privacyNotice}
                onChange={(e) => setForm({ ...form, privacyNotice: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
              />
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              <span>Publicar imediatamente em /lp/{form.slug}</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-bold"
              >
                Salvar e publicar
              </button>
            </div>
          </form>

          {/* Desktop / Mobile Live Preview */}
          <div className="xl:col-span-6 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <Eye className="w-4 h-4 text-[#C6A15B]" />
                Prévia ao vivo
              </span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewDevice('desktop')}
                  className={`p-1.5 rounded-md ${
                    previewDevice === 'desktop' ? 'bg-white dark:bg-[#101827] shadow-sm' : 'text-slate-500'
                  }`}
                  aria-label="Visualização desktop"
                >
                  <Monitor className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDevice('mobile')}
                  className={`p-1.5 rounded-md ${
                    previewDevice === 'mobile' ? 'bg-white dark:bg-[#101827] shadow-sm' : 'text-slate-500'
                  }`}
                  aria-label="Visualização mobile"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              className={`mx-auto rounded-xl border border-slate-200 overflow-hidden bg-[#F3F5F8] text-[#101827] transition-all ${
                previewDevice === 'mobile' ? 'max-w-[340px]' : 'w-full'
              }`}
            >
              <div className="bg-[#101827] text-white px-4 py-3 text-xs font-bold flex justify-between">
                <span>{form.officeName}</span>
                <span className="text-[#C6A15B]">Informativo</span>
              </div>
              <div className="p-5 space-y-4">
                <h3 className="font-display text-lg font-bold leading-snug">{form.headline}</h3>
                <p className="text-xs text-slate-600">{form.subheadline}</p>
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
                  <p className="font-bold">Formulário de contato informativo</p>
                  <div className="h-8 rounded bg-slate-100 border border-slate-200 px-2 flex items-center text-slate-400">
                    Nome completo
                  </div>
                  <div className="h-8 rounded bg-slate-100 border border-slate-200 px-2 flex items-center text-slate-400">
                    WhatsApp / Telefone
                  </div>
                  <p className="text-[10px] text-slate-500">{form.privacyNotice}</p>
                  <div className="py-2 rounded-lg bg-[#101827] text-white text-center font-semibold">
                    Enviar solicitação
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Existing Landing Pages List */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {landingPages.map((lp) => (
          <div
            key={lp.id}
            className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#9A7835] dark:text-[#E6C684] capitalize">
                  {lp.template}
                </span>
                <span className={lp.published ? 'text-emerald-600 font-semibold' : 'text-slate-400'}>
                  {lp.published ? 'Publicada' : 'Rascunho'}
                </span>
              </div>
              <h3 className="font-display text-base font-bold">{lp.title}</h3>
              <p className="text-xs text-slate-500 line-clamp-2">{lp.headline}</p>
              <p className="font-mono-tabular text-[11px] text-slate-400 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" />
                /lp/{lp.slug}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                {lp.published && (
                  <a
                    href={`/lp/${lp.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
                  >
                    Abrir
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
                {canManage && (
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(lp)}
                    className="font-semibold text-slate-600 dark:text-slate-300 hover:underline"
                  >
                    {lp.published ? 'Despublicar' : 'Publicar'}
                  </button>
                )}
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => void deleteLandingPage(lp)}
                  className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                  aria-label="Excluir página"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))}
        {landingPages.length === 0 && !editing && (
          <div className="md:col-span-2 lg:col-span-3 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
            <p className="text-sm text-slate-500">Nenhuma landing page criada para este escritório.</p>
            {canManage && (
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="px-4 py-2 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-bold"
              >
                Criar primeira Landing Page
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
