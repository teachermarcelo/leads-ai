import React, { useState } from 'react';
import { AlertCircle, Megaphone, MessageSquare, Plus, PlugZap, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  CampaignChannel,
  CampaignStatus,
  CHANNEL_LABELS,
  formatCurrencyBRL,
  LegalSpecialty,
} from '../../types';

const EXTERNAL_INTEGRATIONS = [
  {
    name: 'Google Ads',
    envKey: 'GOOGLE_ADS_CLIENT_ID',
    desc: 'Importação oficial de investimento, cliques e custo por contato.',
  },
  {
    name: 'Meta Ads',
    envKey: 'META_ADS_ACCESS_TOKEN',
    desc: 'Sincronização de campanhas informativas no Instagram e Facebook.',
  },
  {
    name: 'Google Analytics & Tag Manager',
    envKey: 'VITE_GA4_MEASUREMENT_ID',
    desc: 'Rastreamento de origem UTM e eventos de preenchimento com consentimento.',
  },
  {
    name: 'WhatsApp Business Platform Oficial',
    envKey: 'WHATSAPP_BUSINESS_TOKEN',
    desc: 'Mensagens institucionais aprovadas pela Meta, respeito a opt-out e proibição de disparo em massa não autorizado.',
  },
];

export const CampaignsPage: React.FC = () => {
  const { campaigns, activeMemberRole, createCampaign, updateCampaign } = useApp();
  const canManage = ['SUPER_ADMIN', 'AGENCY_ADMIN', 'OFFICE_ADMIN'].includes(activeMemberRole);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    channel: 'google_ads' as CampaignChannel,
    specialty: 'previdenciario' as LegalSpecialty,
    status: 'ativa' as CampaignStatus,
    budget: 1500,
    spent: 0,
    impressions: 0,
    clicks: 0,
    leadsCount: 0,
    appointmentsCount: 0,
    startDate: new Date().toISOString().slice(0, 10),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createCampaign({
      ...form,
      dataOrigin: 'manual',
    });
    setModalOpen(false);
    setForm({
      name: '',
      channel: 'google_ads',
      specialty: 'previdenciario',
      status: 'ativa',
      budget: 1500,
      spent: 0,
      impressions: 0,
      clicks: 0,
      leadsCount: 0,
      appointmentsCount: 0,
      startDate: new Date().toISOString().slice(0, 10),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Megaphone className="w-6 h-6 text-[#C6A15B]" />
            Campanhas & Integrações
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Controle de investimento com separação explícita entre dados manuais e integrações externas.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b]"
          >
            <Plus className="w-4 h-4" />
            Registrar Campanha Manual
          </button>
        )}
      </div>

      {/* Campaigns Table */}
      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4 font-semibold">Campanha</th>
              <th className="py-3 px-4 font-semibold">Canal / Origem dos Dados</th>
              <th className="py-3 px-4 font-semibold text-right">Investido</th>
              <th className="py-3 px-4 font-semibold text-right">Impressões / Cliques</th>
              <th className="py-3 px-4 font-semibold text-right">Contatos</th>
              <th className="py-3 px-4 font-semibold text-right">Custo / Contato</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {campaigns.map((c) => {
              const cpl = c.leadsCount > 0 ? c.spent / c.leadsCount : 0;
              return (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                  <td className="py-3 px-4">
                    <p className="font-bold">{c.name}</p>
                    <p className="text-slate-500 capitalize">{c.specialty}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{CHANNEL_LABELS[c.channel]}</p>
                    <p className="text-[11px] text-slate-500">
                      {c.dataOrigin === 'manual' ? 'Informado manualmente' : 'Importado via API'}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                    {formatCurrencyBRL(c.spent)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-slate-600 dark:text-slate-300">
                    {c.impressions.toLocaleString('pt-BR')} / {c.clicks.toLocaleString('pt-BR')}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-bold">
                    {c.leadsCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular">
                    {c.leadsCount > 0 ? formatCurrencyBRL(cpl) : '—'}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      disabled={!canManage}
                      value={c.status}
                      onChange={(e) =>
                        void updateCampaign(c.id, { status: e.target.value as CampaignStatus })
                      }
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                    >
                      <option value="planejada" className="bg-white dark:bg-[#101827]">Planejada</option>
                      <option value="ativa" className="bg-white dark:bg-[#101827]">Ativa</option>
                      <option value="pausada" className="bg-white dark:bg-[#101827]">Pausada</option>
                      <option value="encerrada" className="bg-white dark:bg-[#101827]">Encerrada</option>
                    </select>
                  </td>
                </tr>
              );
            })}
            {campaigns.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500">
                  Nenhuma campanha registrada. Cadastre dados manuais enquanto as integrações de anúncios não estão configuradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Honest Integration Status Cards */}
      <div className="space-y-3">
        <h2 className="font-display text-base font-bold flex items-center gap-2">
          <PlugZap className="w-5 h-5 text-[#C6A15B]" />
          Integrações Externas e WhatsApp Business Platform Oficial
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          {EXTERNAL_INTEGRATIONS.map((intg) => (
            <div
              key={intg.name}
              className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold flex items-center gap-2">
                  {intg.name.includes('WhatsApp') && <MessageSquare className="w-4 h-4 text-emerald-600" />}
                  {intg.name}
                </h3>
                <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                  Integração não configurada
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{intg.desc}</p>
              <p className="text-[11px] text-slate-400 font-mono-tabular">
                Variável de ambiente necessária no servidor: {intg.envKey}
              </p>
            </div>
          ))}
        </div>
        <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#172C49] dark:text-[#C6A15B]" />
          <span>
            A plataforma não simula integrações ativas e não utiliza automações não oficiais de WhatsApp.
            Mensagens futuras via WhatsApp Business Platform oficial exigem modelos aprovados, registro
            de consentimento e mecanismo de opt-out.
          </span>
        </div>
      </div>

      {/* Create Campaign Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Nova Campanha (Registro Manual)</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Nome da campanha *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Canal</label>
                  <select
                    value={form.channel}
                    onChange={(e) => setForm({ ...form, channel: e.target.value as CampaignChannel })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                  >
                    {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Especialidade</label>
                  <select
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value as LegalSpecialty })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                  >
                    <option value="previdenciario">Previdenciário</option>
                    <option value="trabalhista">Trabalhista</option>
                    <option value="outros">Outros</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Orçamento (R$)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Valor investido (R$)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.spent}
                    onChange={(e) => setForm({ ...form, spent: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Impressões</label>
                  <input
                    type="number"
                    min={0}
                    value={form.impressions}
                    onChange={(e) => setForm({ ...form, impressions: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cliques</label>
                  <input
                    type="number"
                    min={0}
                    value={form.clicks}
                    onChange={(e) => setForm({ ...form, clicks: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Contatos</label>
                  <input
                    type="number"
                    min={0}
                    value={form.leadsCount}
                    onChange={(e) => setForm({ ...form, leadsCount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold"
                >
                  Salvar campanha
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
