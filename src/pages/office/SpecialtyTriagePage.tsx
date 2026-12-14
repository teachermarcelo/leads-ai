import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Briefcase, Cpu, ShieldCheck } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  formatDateBR,
  PIPELINE_STAGES,
  PREVIDENCIARIO_CATEGORIES,
  TRABALHISTA_CATEGORIES,
} from '../../types';

interface Props {
  specialty: 'previdenciario' | 'trabalhista';
}

export const SpecialtyTriagePage: React.FC<Props> = ({ specialty }) => {
  const { leads, createLead, activeMemberRole, notify } = useApp();
  const navigate = useNavigate();

  const isPrev = specialty === 'previdenciario';
  const categories = isPrev ? PREVIDENCIARIO_CATEGORIES : TRABALHISTA_CATEGORIES;
  const canWrite = activeMemberRole !== 'VIEWER';

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    category: categories[0] as string,
    preferredChannel: 'WhatsApp',
    inssRequested: 'Não',
    inssStatus: 'Não se aplica',
    employmentActive: 'Não',
    employmentPeriod: '',
    hasLawsuit: 'Não',
    wantsOfficeContact: 'Sim',
    notes: '',
    consentAccepted: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const areaLeads = useMemo(
    () => leads.filter((l) => l.specialty === specialty),
    [leads, specialty]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      notify('error', 'Perfil Visualizador não pode registrar formulários.');
      return;
    }
    if (!form.consentAccepted) {
      notify('error', 'Registre o consentimento LGPD do titular antes de salvar.');
      return;
    }
    setSubmitting(true);
    try {
      const summary = isPrev
        ? `Assunto: ${form.category}. Pedido prévio no INSS: ${form.inssRequested} (${form.inssStatus}). Deseja contato: ${form.wantsOfficeContact} via ${form.preferredChannel}.`
        : `Assunto: ${form.category}. Contrato ativo: ${form.employmentActive}. Período aproximado: ${form.employmentPeriod || 'Não informado'}. Processo judicial existente: ${form.hasLawsuit}. Deseja contato: ${form.wantsOfficeContact}.`;

      await createLead({
        fullName: form.fullName,
        phone: form.phone,
        email: form.email,
        specialty,
        category: form.category,
        status: 'novo_contato',
        source: isPrev ? 'Formulário Previdenciário' : 'Formulário Trabalhista',
        preferredChannel: form.preferredChannel,
        consentAccepted: true,
        triageSummary: summary,
        notes: form.notes,
        ...(isPrev
          ? { inssRequested: form.inssRequested, inssStatus: form.inssStatus }
          : {
              employmentActive: form.employmentActive,
              employmentPeriod: form.employmentPeriod,
              hasLawsuit: form.hasLawsuit,
            }),
      });

      setForm({
        fullName: '',
        phone: '',
        email: '',
        category: categories[0],
        preferredChannel: 'WhatsApp',
        inssRequested: 'Não',
        inssStatus: 'Não se aplica',
        employmentActive: 'Não',
        employmentPeriod: '',
        hasLawsuit: 'Não',
        wantsOfficeContact: 'Sim',
        notes: '',
        consentAccepted: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
            {isPrev ? (
              <ShieldCheck className="w-6 h-6 text-[#1D4ED8]" />
            ) : (
              <Briefcase className="w-6 h-6 text-[#C6A15B]" />
            )}
            {isPrev ? 'Módulo Previdenciário' : 'Módulo Trabalhista'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {isPrev
              ? 'Triagem administrativa para demandas do INSS. Não calcula direito a benefícios nem garante elegibilidade.'
              : 'Triagem administrativa para demandas trabalhistas. Não emite conclusões jurídicas automáticas.'}
          </p>
        </div>
      </div>

      {/* Mandatory Ethical & LGPD Notice */}
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
        <span>
          <strong>Diretriz OAB e LGPD:</strong> Colete apenas informações iniciais necessárias para
          organizar o atendimento administrativo. Dados sensíveis de saúde ou documentos só devem ser
          solicitados posteriormente pelo advogado com base legal adequada.
        </span>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Intake Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-sm"
        >
          <h2 className="font-display text-base font-bold">
            Formulário de Triagem Inicial ({isPrev ? 'Previdenciário' : 'Trabalhista'})
          </h2>

          <div>
            <label className="block text-xs font-semibold mb-1">Nome completo do interessado *</label>
            <input
              type="text"
              required
              minLength={2}
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Telefone / WhatsApp *</label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">E-mail</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">
              {isPrev ? '1. Qual assunto deseja consultar? *' : '1. Qual assunto deseja entender? *'}
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {isPrev ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    2. Já realizou algum pedido no INSS?
                  </label>
                  <select
                    value={form.inssRequested}
                    onChange={(e) => setForm({ ...form, inssRequested: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
                  >
                    <option value="Não">Não</option>
                    <option value="Sim">Sim</option>
                    <option value="Não sabe informar">Não sabe informar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    3. Situação do pedido no INSS
                  </label>
                  <select
                    value={form.inssStatus}
                    onChange={(e) => setForm({ ...form, inssStatus: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
                  >
                    <option value="Não se aplica">Não se aplica</option>
                    <option value="Aguardando análise">Aguardando análise</option>
                    <option value="Aprovado">Aprovado</option>
                    <option value="Negado">Negado</option>
                  </select>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    2. O contrato de trabalho está ativo?
                  </label>
                  <select
                    value={form.employmentActive}
                    onChange={(e) => setForm({ ...form, employmentActive: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
                  >
                    <option value="Sim">Sim, ativo</option>
                    <option value="Não">Não, encerrado</option>
                    <option value="Sem registro formal">Sem registro formal</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    4. Já existe processo judicial?
                  </label>
                  <select
                    value={form.hasLawsuit}
                    onChange={(e) => setForm({ ...form, hasLawsuit: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
                  >
                    <option value="Não">Não</option>
                    <option value="Sim">Sim</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  3. Qual o período aproximado do vínculo?
                </label>
                <input
                  type="text"
                  value={form.employmentPeriod}
                  onChange={(e) => setForm({ ...form, employmentPeriod: e.target.value })}
                  placeholder="Ex.: Março/2022 a Outubro/2026"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                {isPrev ? '4. Deseja contato do escritório?' : '5. Deseja contato do escritório?'}
              </label>
              <select
                value={form.wantsOfficeContact}
                onChange={(e) => setForm({ ...form, wantsOfficeContact: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
              >
                <option value="Sim">Sim</option>
                <option value="Somente informações gerais">Somente informações gerais</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Canal preferido</label>
              <select
                value={form.preferredChannel}
                onChange={(e) => setForm({ ...form, preferredChannel: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
              >
                <option value="WhatsApp">WhatsApp</option>
                <option value="Telefone">Telefone</option>
                <option value="E-mail">E-mail</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Observações iniciais (opcional)</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Informações administrativas complementares..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={form.consentAccepted}
              onChange={(e) => setForm({ ...form, consentAccepted: e.target.checked })}
              className="mt-0.5"
            />
            <span>
              Confirmo que o titular concordou com o aviso de privacidade e o tratamento destes dados
              para triagem administrativa (LGPD).
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting || !canWrite}
            className="w-full py-2.5 px-4 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-sm font-bold hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Registrando triagem...' : 'Registrar triagem no CRM'}
          </button>
        </form>

        {/* Triage History Table */}
        <div className="lg:col-span-7 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold">
              Histórico de Triagens ({areaLeads.length})
            </h2>
            <span className="text-xs text-slate-500">Sincronizado em tempo real</span>
          </div>

          {areaLeads.length === 0 ? (
            <p className="text-xs text-slate-500 py-12 text-center">
              Nenhuma triagem de {isPrev ? 'Direito Previdenciário' : 'Direito Trabalhista'} registrada ainda.
            </p>
          ) : (
            <div className="space-y-3">
              {areaLeads.map((lead) => {
                const stageLabel =
                  PIPELINE_STAGES.find((s) => s.id === lead.status)?.label || lead.status;
                return (
                  <div
                    key={lead.id}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">{lead.fullName}</p>
                        <p className="text-xs text-slate-500">
                          {lead.category} · {lead.source} · {formatDateBR(lead.createdAt)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#172C49] dark:text-[#E6C684]">
                        {stageLabel}
                      </span>
                    </div>

                    {lead.triageSummary && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {lead.triageSummary}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                      <span className="text-slate-500">
                        {lead.phone || lead.email || 'Sem canal'} · Consentimento LGPD:{' '}
                        {lead.consentAccepted ? 'Registrado' : 'Pendente'}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/app/ia?leadId=${lead.id}&area=${specialty}`)}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
                      >
                        <Cpu className="w-3.5 h-3.5" />
                        Analisar com {isPrev ? 'PREVIDENCIÁRIO AI' : 'TRABALHISTA AI'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
