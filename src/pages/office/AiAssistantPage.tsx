import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, Cpu, History, Send, Sparkles } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { AssistantType, formatDateBR } from '../../types';

const PURPOSES: Record<AssistantType, string[]> = {
  previdenciario: [
    'Resumir respostas de formulário previdenciário',
    'Identificar campos ausentes na triagem INSS',
    'Classificar assunto administrativo previdenciário',
    'Sugerir perguntas complementares não invasivas',
    'Gerar resumo administrativo para o advogado',
  ],
  trabalhista: [
    'Resumir respostas de formulário trabalhista',
    'Identificar campos ausentes sobre vínculo e datas',
    'Classificar assunto administrativo trabalhista',
    'Sugerir perguntas complementares não invasivas',
    'Gerar resumo administrativo para o advogado',
  ],
  agencia: [
    'Produzir relatório administrativo do funil',
    'Sugerir tarefas operacionais prioritárias',
    'Identificar contatos sem acompanhamento recente',
    'Sugerir pauta de conteúdo educativo (OAB)',
  ],
  prompt_master_2: [
    'Diagnóstico jurídico preliminar em 15 seções (Prompt Master 2.0)',
  ],
};

export const AiAssistantPage: React.FC = () => {
  const {
    activeOrg,
    leads,
    tasks,
    campaigns,
    aiInteractions,
    recordAiInteraction,
    updateLead,
    notify,
  } = useApp();
  const [searchParams] = useSearchParams();

  const [assistantType, setAssistantType] = useState<AssistantType>('previdenciario');
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [purpose, setPurpose] = useState<string>(PURPOSES.previdenciario[0]);
  const [customPrompt, setCustomPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [latestResponse, setLatestResponse] = useState<{
    text: string;
    modelUsed: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const area = searchParams.get('area');
    const leadId = searchParams.get('leadId');
    if (area === 'previdenciario' || area === 'trabalhista' || area === 'agencia') {
      setAssistantType(area);
      setPurpose(PURPOSES[area][0]);
    }
    if (leadId) setSelectedLeadId(leadId);
  }, [searchParams]);

  const handleAssistantSwitch = (next: AssistantType) => {
    setAssistantType(next);
    setPurpose(PURPOSES[next][0]);
    setErrorMsg(null);
  };

  const quotaUsed = activeOrg?.aiUsedThisMonth || 0;
  const quotaMax = activeOrg?.aiQuotaMonthly || 50;
  const quotaReached = quotaUsed >= quotaMax;

  const selectedLead = leads.find((l) => l.id === selectedLeadId) || null;

  const handleRunAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quotaReached) {
      setErrorMsg('Limite mensal de utilizações de IA do plano atingido.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      let contextPayload: Record<string, unknown> = {};
      if (assistantType === 'agencia') {
        const staleLeads = leads.filter((l) => l.status === 'novo_contato' || l.status === 'aguardando_atendimento');
        contextPayload = {
          escritorio: activeOrg?.name,
          totalContatos: leads.length,
          contatosSemAcompanhamento: staleLeads.slice(0, 10).map((l) => ({
            nome: l.fullName,
            especialidade: l.specialty,
            etapa: l.status,
            origem: l.source,
          })),
          tarefasPendentes: tasks.filter((t) => t.status === 'pendente').length,
          campanhasAtivas: campaigns.filter((c) => c.status === 'ativa').map((c) => ({
            nome: c.name,
            canal: c.channel,
            investido: c.spent,
            contatos: c.leadsCount,
          })),
        };
      } else if (selectedLead) {
        contextPayload = {
          nome: selectedLead.fullName,
          especialidade: selectedLead.specialty,
          assunto: selectedLead.category,
          etapaAtual: selectedLead.status,
          origem: selectedLead.source,
          canalPreferido: selectedLead.preferredChannel || 'Não informado',
          pedidoINSS: selectedLead.inssRequested,
          statusINSS: selectedLead.inssStatus,
          contratoAtivo: selectedLead.employmentActive,
          periodoVinculo: selectedLead.employmentPeriod,
          processoExistente: selectedLead.hasLawsuit,
          resumoTriagem: selectedLead.triageSummary,
          observacoes: selectedLead.notes,
        };
      } else {
        contextPayload = {
          escritorio: activeOrg?.name,
          especialidadeSelecionada: assistantType,
          observacao: 'Nenhum contato específico selecionado; utilize a instrução do operador.',
        };
      }

      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assistantType,
          purpose,
          contextData: contextPayload,
          customPrompt,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao processar análise na IA.');
      }

      setLatestResponse({ text: data.text, modelUsed: data.modelUsed });
      await recordAiInteraction({
        assistantType,
        purpose,
        leadId: selectedLead?.id,
        promptSummary: customPrompt.trim() || `${purpose} (${selectedLead?.fullName || activeOrg?.name || 'Geral'})`,
        responseText: data.text,
        modelUsed: data.modelUsed,
      });
      notify('success', 'Análise administrativa gerada e auditada no histórico.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha na comunicação com o assistente de IA.';
      setErrorMsg(msg);
      notify('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveToLead = async () => {
    if (!selectedLead || !latestResponse) return;
    await updateLead(selectedLead.id, {
      triageSummary: latestResponse.text.slice(0, 2950),
    });
    notify('success', `Resumo salvo na ficha de ${selectedLead.fullName}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Cpu className="w-6 h-6 text-[#C6A15B]" />
            JURÍDICO AI ASSISTANT
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Assistentes administrativos especializados executados exclusivamente no backend com auditoria e cota por plano.
          </p>
        </div>

        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-xs">
          <span className="text-slate-500">Consumo mensal de IA: </span>
          <strong className="font-mono-tabular">
            {quotaUsed} / {quotaMax}
          </strong>
        </div>
      </div>

      {/* Mandatory OAB / Legal Review Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-200 flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
        <span>
          <strong>Revisão obrigatória por advogado(a):</strong> Os resultados produzidos pela IA têm
          finalidade estritamente organizacional e administrativa. A IA nunca substitui advogado, não
          emite parecer jurídico definitivo, não calcula elegibilidade a benefícios e não compartilha
          dados entre escritórios.
        </span>
      </div>

      {/* Assistant Selector Tabs */}
      <div className="grid sm:grid-cols-3 gap-3">
        {(
          [
            ['previdenciario', 'PREVIDENCIÁRIO AI', 'Triagem administrativa INSS, resumo e campos ausentes'],
            ['trabalhista', 'TRABALHISTA AI', 'Organização de fatos trabalhistas e preparo de consulta'],
            ['agencia', 'AGÊNCIA AI', 'Relatórios de funil, contatos sem retorno e tarefas'],
          ] as [AssistantType, string, string][]
        ).map(([id, label, desc]) => (
          <button
            key={id}
            type="button"
            onClick={() => handleAssistantSwitch(id)}
            className={`text-left p-4 rounded-xl border transition-colors ${
              assistantType === id
                ? 'bg-[#101827] text-white border-[#C6A15B]'
                : 'bg-white dark:bg-[#101827] border-slate-200 dark:border-slate-800 hover:border-[#C6A15B]'
            }`}
          >
            <p className={`text-xs font-bold ${assistantType === id ? 'text-[#C6A15B]' : ''}`}>{label}</p>
            <p className={`text-xs mt-1 ${assistantType === id ? 'text-slate-300' : 'text-slate-500'}`}>
              {desc}
            </p>
          </button>
        ))}
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Prompt Controls */}
        <form
          onSubmit={handleRunAssistant}
          className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-sm"
        >
          {assistantType !== 'agencia' && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Selecionar contato do CRM</label>
              <select
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
              >
                <option value="">Usar apenas texto livre abaixo</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.fullName} — {l.category} ({l.specialty})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold mb-1.5">Finalidade administrativa</label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
            >
              {PURPOSES[assistantType].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">
              Contexto adicional ou notas da triagem (opcional)
            </label>
            <textarea
              rows={5}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Descreva o que deseja organizar administrativamente..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>

          {errorMsg && (
            <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || quotaReached}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b] disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {loading ? 'Processando no servidor...' : 'Executar análise administrativa'}
          </button>
        </form>

        {/* AI Output + History */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#C6A15B]" />
                Resultado da IA
              </h2>
              {latestResponse && selectedLead && (
                <button
                  type="button"
                  onClick={handleSaveToLead}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <Check className="w-3.5 h-3.5" />
                  Salvar resumo na ficha do contato
                </button>
              )}
            </div>

            {latestResponse ? (
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-sm whitespace-pre-wrap leading-relaxed">
                  {latestResponse.text}
                </div>
                <p className="text-[11px] text-slate-500">
                  Modelo: <span className="font-mono-tabular">{latestResponse.modelUsed}</span> ·
                  Registrado na trilha de auditoria do escritório.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-10 text-center">
                Selecione um contato ou finalidade à esquerda e clique em executar para gerar um resumo administrativo.
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              Histórico Auditado ({aiInteractions.length})
            </h2>
            {aiInteractions.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Nenhuma interação registrada neste escritório ainda.
              </p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {aiInteractions.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold uppercase text-[#9A7835] dark:text-[#E6C684]">
                        {item.assistantType} AI · {item.purpose}
                      </span>
                      <span className="text-slate-400 font-mono-tabular">
                        {formatDateBR(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-slate-500">
                      Solicitante: {item.userName} · Modelo: {item.modelUsed}
                    </p>
                    <p className="text-slate-700 dark:text-slate-300 line-clamp-3 whitespace-pre-wrap">
                      {item.responseText}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
