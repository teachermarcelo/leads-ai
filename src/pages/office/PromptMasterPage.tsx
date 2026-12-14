import React, { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileSearch,
  FileText,
  Globe,
  History,
  Loader2,
  MessageCircle,
  Scale,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { AiInteraction, formatDateBR, Lead } from '../../types';

interface WebSource {
  title: string;
  uri: string;
}

interface PromptMasterResult {
  reportText: string;
  hasUrgentAlert: boolean;
  partnerMessage: string;
  webSources: WebSource[];
  modelUsed: string;
  webSearchUsed: boolean;
  generatedAt: string;
  caseLabel: string;
  leadId?: string;
}

interface GuidedAnamnesis {
  initials: string;
  cityState: string;
  suspectedArea: string;
  factsChronology: string;
  documentsInfo: string;
  witnessesInfo: string;
  financialValues: string;
  deadlinesAndProcesses: string;
  clientGoal: string;
}

const EMPTY_GUIDED: GuidedAnamnesis = {
  initials: '',
  cityState: '',
  suspectedArea: '',
  factsChronology: '',
  documentsInfo: '',
  witnessesInfo: '',
  financialValues: '',
  deadlinesAndProcesses: '',
  clientGoal: '',
};

const SAMPLE_ANAMNESIS = `FICHA DE ANAMNESE JURÍDICA (EXEMPLO DE TRIAGEM)
Interessado (anonimizado): R.M.S., 46 anos, auxiliar de logística.
Cidade/UF: Campinas/SP.
Área informada inicialmente: Trabalhista / Previdenciário.

RELATO DOS FATOS:
- Admitido em 10/03/2018 na empresa Translog Sudeste Ltda., com salário registrado de R$ 2.650,00, mais "por fora" R$ 600,00/mês pagos via Pix pela conta pessoal do sócio.
- Fazia jornada habitual das 07h às 19h30 de segunda a sexta e sábados alternados das 07h às 13h, com apenas 30 minutos de almoço, sem receber horas extras integrais.
- Em 14/08/2023 sofreu acidente ao carregar palete sem cinta ergonômica nem treinamento (hérnia de disco lombar L4-L5). A empresa se recusou a emitir CAT e orientou a pedir auxílio comum (B31).
- Ficou afastado pelo INSS de 01/09/2023 até 20/05/2024 (benefício espécie 31). Retornou em 22/05/2024 ainda com dores e limitação; foi demitido sem justa causa em 12/06/2024 (menos de 30 dias após a alta).
- Não recebeu multa de 40% do FGTS corretamente pois a empresa não depositou os últimos 14 meses de FGTS.
- Em 18/06/2024 solicitou prorrogação/novo benefício no INSS, indeferido em perícia administrativa realizada há 18 dias (alegou capacidade laboral, apesar de laudo ortopédico particular indicando incapacidade parcial e necessidade de cirurgia).

PROVAS E DOCUMENTOS:
- Apresentados: CTPS digital, TRCT de 12/06/2024, carta de indeferimento do INSS, ressonância magnética de maio/2024, laudo ortopédico particular.
- Mencionados, mas ainda não enviados: extratos bancários com Pix do sócio, extrato analítico do FGTS, CNIS completo, conversas de WhatsApp com encarregado sobre o acidente e recusa da CAT, espelhos de ponto.

TESTEMUNHAS:
- 2 ex-colegas de setor (A.C. e M.F.) que presenciaram o acidente no galpão e a jornada diária.

PRAZOS E PROCESSOS:
- Ainda não ajuizou ação trabalhista nem recurso administrativo no CRPS/INSS. Teme perder o prazo de recurso do INSS e o prazo trabalhista.

OBJETIVO DO INTERESSADO:
- Saber todos os direitos possíveis (reintegração ou indenização da estabilidade acidentária, diferenças salariais/horas extras/FGTS, conversão do benefício para B91 ou auxílio-acidente/restabelecimento no INSS) e se há urgência imediata.`;

const SECTION_SHORT_LABELS: { num: string; label: string }[] = [
  { num: '01', label: 'Resumo' },
  { num: '02', label: 'Alertas' },
  { num: '03', label: 'Enquadramento' },
  { num: '04', label: 'Partes' },
  { num: '05', label: 'Fundamentação' },
  { num: '06', label: 'Provas' },
  { num: '07', label: 'Cronologia' },
  { num: '08', label: 'Prazos' },
  { num: '09', label: 'Financeiro' },
  { num: '10', label: 'Viabilidade' },
  { num: '11', label: 'Estratégia' },
  { num: '12', label: 'Responsabilidades' },
  { num: '13', label: 'Lacunas' },
  { num: '14', label: 'Conclusão' },
  { num: '15', label: 'Parceiro' },
];

function anonymizeNameToInitials(fullName: string): string {
  const parts = fullName
    .trim()
    .split(/\s+/)
    .filter((p) => p.length > 0 && !['de', 'da', 'do', 'dos', 'das', 'e'].includes(p.toLowerCase()));
  if (parts.length === 0) return 'NÃO INFORMADO';
  return parts.map((p) => `${p[0].toUpperCase()}.`).join('');
}

function extractPartnerMessage(reportText: string): string {
  const match = reportText.match(
    /(?:^|\n)#{2,4}\s*15\.\s*MENSAGEM PARA O ESCRIT[ÓO]RIO PARCEIRO[^\n]*\n([\s\S]*)$/i
  );
  return match?.[1]?.trim() || '';
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      const inner = token.slice(2, -2);
      const isUrgent = /ALERTA JUR[ÍI]DICO URGENTE/i.test(inner);
      return (
        <strong
          key={idx}
          className={
            isUrgent
              ? 'font-bold text-red-700 dark:text-red-400'
              : 'font-semibold text-[#101827] dark:text-white'
          }
        >
          {inner}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[12px] font-mono text-[#172C49] dark:text-[#E6C684]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function statusCellBadge(cellText: string): React.ReactNode {
  const upper = cellText.trim().toUpperCase();
  if (upper.includes('POSSIVELMENTE PRESCRITO') || upper.includes('PRAZO PRÓXIMO')) {
    return (
      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300">
        {cellText.trim()}
      </span>
    );
  }
  if (upper.includes('DENTRO DO PRAZO')) {
    return (
      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
        {cellText.trim()}
      </span>
    );
  }
  if (upper.includes('REQUER CÁLCULO') || upper.includes('INDEFINIDO') || upper.includes('FUNDAMENTO A CONFIRMAR')) {
    return (
      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
        {cellText.trim()}
      </span>
    );
  }
  return renderInlineFormatting(cellText);
}

interface ReportMarkdownViewProps {
  markdown: string;
}

const ReportMarkdownView: React.FC<ReportMarkdownViewProps> = ({ markdown }) => {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const blocks = useMemo(() => {
    const lines = markdown.replace(/\r\n/g, '\n').split('\n');
    const result: Array<
      | { type: 'heading'; level: number; text: string; sectionNum?: string }
      | { type: 'table'; headers: string[]; rows: string[][] }
      | { type: 'checklist'; items: { id: string; text: string; defaultChecked: boolean }[] }
      | { type: 'ul'; items: string[] }
      | { type: 'ol'; items: string[] }
      | { type: 'paragraph'; text: string }
    > = [];

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed || /^---+$/.test(trimmed)) {
        i += 1;
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const text = headingMatch[2].replace(/\*\*/g, '').trim();
        const numMatch = text.match(/^(\d{2})\.\s+/);
        result.push({ type: 'heading', level, text, sectionNum: numMatch?.[1] });
        i += 1;
        continue;
      }

      // Pipe table
      if (
        trimmed.startsWith('|') &&
        i + 1 < lines.length &&
        /^\s*\|?[\s:-]+\|[\s|:-]+$/.test(lines[i + 1].trim())
      ) {
        const parseRow = (raw: string) =>
          raw
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((c) => c.trim());

        const headers = parseRow(trimmed);
        i += 2; // skip header + separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(parseRow(lines[i]));
          i += 1;
        }
        result.push({ type: 'table', headers, rows });
        continue;
      }

      // Checklist items (- [ ] or * [ ])
      if (/^[-*]\s+\[[ xX]\]\s+/.test(trimmed)) {
        const items: { id: string; text: string; defaultChecked: boolean }[] = [];
        while (i < lines.length && /^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())) {
          const itemLine = lines[i].trim();
          const defaultChecked = /^[-*]\s+\[[xX]\]/.test(itemLine);
          const text = itemLine.replace(/^[-*]\s+\[[ xX]\]\s+/, '').trim();
          items.push({ id: `chk-${i}-${text.slice(0, 20)}`, text, defaultChecked });
          i += 1;
        }
        result.push({ type: 'checklist', items });
        continue;
      }

      // Unordered list
      if (/^[-*•]\s+/.test(trimmed)) {
        const items: string[] = [];
        while (
          i < lines.length &&
          /^[-*•]\s+/.test(lines[i].trim()) &&
          !/^[-*]\s+\[[ xX]\]\s+/.test(lines[i].trim())
        ) {
          items.push(lines[i].trim().replace(/^[-*•]\s+/, '').trim());
          i += 1;
        }
        result.push({ type: 'ul', items });
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(trimmed)) {
        const items: string[] = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(lines[i].trim().replace(/^\d+\.\s+/, '').trim());
          i += 1;
        }
        result.push({ type: 'ol', items });
        continue;
      }

      // Paragraph
      const paraLines: string[] = [trimmed];
      i += 1;
      while (
        i < lines.length &&
        lines[i].trim() !== '' &&
        !/^(#{1,4})\s+/.test(lines[i].trim()) &&
        !/^[-*•]\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim()) &&
        !lines[i].trim().startsWith('|') &&
        !/^---+$/.test(lines[i].trim())
      ) {
        paraLines.push(lines[i].trim());
        i += 1;
      }
      result.push({ type: 'paragraph', text: paraLines.join(' ') });
    }

    return result;
  }, [markdown]);

  return (
    <div className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.sectionNum) {
            return (
              <div
                key={idx}
                id={`pm-sec-${block.sectionNum}`}
                className="scroll-mt-24 pt-5 first:pt-0 border-t first:border-t-0 border-slate-200 dark:border-slate-800"
              >
                <h3 className="flex items-center gap-2.5 font-display text-base font-bold text-[#101827] dark:text-white">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-[#E6C684] dark:text-[#101827] text-xs font-bold shrink-0 tabular-nums">
                    {block.sectionNum}
                  </span>
                  <span>{block.text.replace(/^\d{2}\.\s+/, '')}</span>
                </h3>
              </div>
            );
          }
          return (
            <h4
              key={idx}
              className="font-display text-sm font-bold text-[#172C49] dark:text-[#E6C684] pt-2"
            >
              {block.text}
            </h4>
          );
        }

        if (block.type === 'table') {
          return (
            <div
              key={idx}
              className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700"
            >
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#101827] text-white">
                    {block.headers.map((h, hIdx) => (
                      <th key={hIdx} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {block.rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="bg-white dark:bg-[#101827]/70 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      {block.headers.map((_, cIdx) => (
                        <td key={cIdx} className="px-3.5 py-2.5 align-top">
                          {statusCellBadge(row[cIdx] ?? '—')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (block.type === 'checklist') {
          return (
            <div key={idx} className="space-y-2">
              {block.items.map((item) => {
                const isChecked =
                  checkedItems[item.id] !== undefined ? checkedItems[item.id] : item.defaultChecked;
                return (
                  <label
                    key={item.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 cursor-pointer hover:border-[#C6A15B]"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        setCheckedItems((prev) => ({ ...prev, [item.id]: !isChecked }))
                      }
                      className="mt-1 rounded border-slate-400 text-[#101827] focus:ring-[#C6A15B]"
                    />
                    <span className={isChecked ? 'line-through text-slate-400' : ''}>
                      {renderInlineFormatting(item.text)}
                    </span>
                  </label>
                );
              })}
            </div>
          );
        }

        if (block.type === 'ul') {
          return (
            <ul key={idx} className="list-disc pl-5 space-y-1.5">
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
        }

        if (block.type === 'ol') {
          return (
            <ol key={idx} className="list-decimal pl-5 space-y-1.5">
              {block.items.map((item, iIdx) => (
                <li key={iIdx}>{renderInlineFormatting(item)}</li>
              ))}
            </ol>
          );
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderInlineFormatting(block.text)}
          </p>
        );
      })}
    </div>
  );
};

export const PromptMasterPage: React.FC = () => {
  const { activeOrg, leads, aiInteractions, recordAiInteraction, updateLead, notify } = useApp();

  const [inputMode, setInputMode] = useState<'guided' | 'free'>('free');
  const [guided, setGuided] = useState<GuidedAnamnesis>(EMPTY_GUIDED);
  const [freeText, setFreeText] = useState('');
  const [caseLabel, setCaseLabel] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [loading, setLoading] = useState(false);
  const [savingToCrm, setSavingToCrm] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [result, setResult] = useState<PromptMasterResult | null>(null);

  const masterHistory = useMemo(
    () => aiInteractions.filter((item) => item.assistantType === 'prompt_master_2'),
    [aiInteractions]
  );

  const selectedLead: Lead | undefined = useMemo(
    () => leads.find((l) => l.id === selectedLeadId),
    [leads, selectedLeadId]
  );

  const handleImportLead = (leadId: string) => {
    setSelectedLeadId(leadId);
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;

    const initials = anonymizeNameToInitials(lead.fullName);
    const cityUf = [lead.city, lead.state].filter(Boolean).join('/') || 'NÃO INFORMADO';
    const areaText =
      lead.specialty === 'previdenciario'
        ? `Direito Previdenciário (${lead.category})`
        : `Direito Trabalhista (${lead.category})`;

    const extraDetails = [
      lead.inssRequested ? `Pedido no INSS: ${lead.inssRequested}` : null,
      lead.inssStatus ? `Status INSS: ${lead.inssStatus}` : null,
      lead.employmentActive ? `Vínculo ativo: ${lead.employmentActive}` : null,
      lead.employmentPeriod ? `Período trabalhado: ${lead.employmentPeriod}` : null,
      lead.hasLawsuit ? `Processo anterior: ${lead.hasLawsuit}` : null,
    ].filter(Boolean);

    const factsMerged = [lead.notes, lead.triageSummary, ...extraDetails].filter(Boolean).join('\n');

    setCaseLabel(`${initials} — ${lead.category}`);
    setGuided({
      initials,
      cityState: cityUf,
      suspectedArea: areaText,
      factsChronology: factsMerged,
      documentsInfo: 'NÃO INFORMADO (confirmar documentos no atendimento)',
      witnessesInfo: 'NÃO INFORMADO',
      financialValues: 'NÃO INFORMADO',
      deadlinesAndProcesses: lead.hasLawsuit ? `Processo informado: ${lead.hasLawsuit}` : 'NÃO INFORMADO',
      clientGoal: `Avaliar enquadramento jurídico e medidas cabíveis para ${lead.category}.`,
    });

    const formattedFree = `FICHA DE ANAMNESE JURÍDICA (IMPORTADA DO CRM — ANONIMIZADA)
Interessado (iniciais): ${initials}
Cidade/UF: ${cityUf}
Área/Assunto inicial: ${areaText}
Origem do contato: ${lead.source}${lead.utmCampaign ? ` (${lead.utmCampaign})` : ''}

RELATO E ANOTAÇÕES DA TRIAGEM:
${factsMerged || 'NÃO INFORMADO — completar relato fático antes da análise.'}

DOCUMENTOS APRESENTADOS OU MENCIONADOS:
NÃO INFORMADO (detalhar aqui o que o interessado já enviou ou mencionou)

PRAZOS, INTIMAÇÕES OU PROCESSOS:
${lead.hasLawsuit ? `Processo informado: ${lead.hasLawsuit}` : 'NÃO INFORMADO'}`;

    setFreeText(formattedFree);
    notify('info', `Dados anonimizados de ${initials} carregados do CRM. Complemente os fatos se necessário.`);
  };

  const buildAnamnesisPayload = (): string => {
    if (inputMode === 'free') {
      return freeText.trim();
    }
    const parts = [
      `IDENTIFICAÇÃO ANONIMIZADA: ${guided.initials.trim() || 'NÃO INFORMADO'}`,
      `CIDADE/UF: ${guided.cityState.trim() || 'NÃO INFORMADO'}`,
      `ÁREA SUSPEITA INICIAL: ${guided.suspectedArea.trim() || 'NÃO INFORMADO'}`,
      `\nRELATO CRONOLÓGICO DOS FATOS:\n${guided.factsChronology.trim() || 'NÃO INFORMADO'}`,
      `\nPROVAS E DOCUMENTOS (APRESENTADOS E MENCIONADOS):\n${guided.documentsInfo.trim() || 'NÃO INFORMADO'}`,
      `\nTESTEMUNHAS:\n${guided.witnessesInfo.trim() || 'NÃO INFORMADO'}`,
      `\nVALORES ENVOLVIDOS:\n${guided.financialValues.trim() || 'NÃO INFORMADO'}`,
      `\nPRAZOS, INTIMAÇÕES OU PROCESSOS EXISTENTES:\n${guided.deadlinesAndProcesses.trim() || 'NÃO INFORMADO'}`,
      `\nOBJETIVO PRETENDIDO PELO INTERESSADO:\n${guided.clientGoal.trim() || 'NÃO INFORMADO'}`,
    ];
    return parts.join('\n');
  };

  const handleRunAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = buildAnamnesisPayload();

    if (payload.length < 30 || (inputMode === 'guided' && guided.factsChronology.trim().length < 15)) {
      notify('error', 'Preencha ao menos o relato principal da ficha de anamnese antes de analisar.');
      return;
    }

    if (activeOrg && activeOrg.aiUsedThisMonth >= activeOrg.aiQuotaMonthly) {
      notify('error', 'Cota mensal de consultas de IA atingida para o plano atual.');
      return;
    }

    setLoading(true);
    try {
      const label =
        caseLabel.trim() ||
        (inputMode === 'guided' && guided.initials.trim()
          ? `${guided.initials.trim()} — ${guided.suspectedArea.trim() || 'Triagem Jurídica'}`
          : payload.slice(0, 90).replace(/\s+/g, ' '));

      const response = await fetch('/api/ai/prompt-master-2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          anamnesisText: payload,
          useWebSearch,
          caseLabel: label,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Falha ao executar o Prompt Master 2.0.');
      }

      const nextResult: PromptMasterResult = {
        reportText: data.reportText,
        hasUrgentAlert: Boolean(data.hasUrgentAlert),
        partnerMessage: data.partnerMessage || extractPartnerMessage(data.reportText),
        webSources: Array.isArray(data.webSources) ? data.webSources : [],
        modelUsed: data.modelUsed || 'gemini-4-hydrogen',
        webSearchUsed: Boolean(data.webSearchUsed),
        generatedAt: data.generatedAt || new Date().toISOString(),
        caseLabel: label,
        leadId: selectedLeadId || undefined,
      };

      setResult(nextResult);

      await recordAiInteraction({
        assistantType: 'prompt_master_2',
        purpose: `Prompt Master 2.0 — ${label.slice(0, 110)}`,
        leadId: selectedLeadId || undefined,
        promptSummary: payload.slice(0, 380),
        responseText: data.reportText,
        modelUsed: nextResult.modelUsed,
      });

      notify(
        'success',
        nextResult.hasUrgentAlert
          ? 'Diagnóstico concluído com ALERTA JURÍDICO URGENTE. Acione o advogado responsável.'
          : 'Relatório jurídico completo (15 seções) gerado e salvo no histórico.'
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao executar Prompt Master 2.0.';
      notify('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (key: string, text: string, successLabel: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      notify('success', successLabel);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      notify('error', 'Não foi possível copiar automaticamente.');
    }
  };

  const handleExportPdf = () => {
    if (!result) return;
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const marginX = 44;
    const maxWidth = pageWidth - marginX * 2;

    // Header Bar
    pdf.setFillColor(16, 24, 39);
    pdf.rect(0, 0, pageWidth, 72, 'F');
    pdf.setTextColor(198, 161, 91);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text('JURÍDICO LEADS AI — PROMPT MASTER 2.0', marginX, 30);
    pdf.setTextColor(255, 255, 255);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.text(
      `Escritório: ${activeOrg?.name || 'Ambiente Jurídico'} | Caso: ${result.caseLabel.slice(0, 65)}`,
      marginX,
      48
    );
    pdf.text(
      `Gerado em: ${new Date(result.generatedAt).toLocaleString('pt-BR')} | Apoio técnico preliminar — sujeito à validação OAB`,
      marginX,
      61
    );

    let y = 96;
    const cleanLines = result.reportText
      .replace(/\*\*/g, '')
      .replace(/#{2,4}\s*/g, '')
      .split('\n');

    pdf.setTextColor(25, 35, 52);

    for (const rawLine of cleanLines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        y += 6;
        continue;
      }

      const isSectionHeader = /^\d{2}\.\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(trimmed);
      pdf.setFont('helvetica', isSectionHeader ? 'bold' : 'normal');
      pdf.setFontSize(isSectionHeader ? 10.5 : 9);

      if (isSectionHeader) {
        y += 6;
      }

      const wrapped = pdf.splitTextToSize(trimmed, maxWidth);
      for (const line of wrapped) {
        if (y > pageHeight - 48) {
          pdf.addPage();
          y = 48;
        }
        pdf.text(line, marginX, y);
        y += isSectionHeader ? 15 : 13;
      }
    }

    const safeFile = result.caseLabel
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 40);
    pdf.save(`triagem-prompt-master-2-${safeFile || 'relatorio'}.pdf`);
    notify('success', 'Relatório exportado em PDF.');
  };

  const handleSaveToLead = async () => {
    if (!result || !selectedLeadId) return;
    setSavingToCrm(true);
    try {
      const summaryExcerpt = result.partnerMessage
        ? `[Prompt Master 2.0 — ${new Date(result.generatedAt).toLocaleDateString('pt-BR')}]\n${result.partnerMessage}`
        : `[Prompt Master 2.0 — ${new Date(result.generatedAt).toLocaleDateString('pt-BR')}]\n${result.reportText.slice(0, 1200)}`;
      await updateLead(selectedLeadId, { triageSummary: summaryExcerpt.slice(0, 1800) });
      notify('success', 'Diagnóstico salvo no resumo de triagem do contato no CRM.');
    } finally {
      setSavingToCrm(false);
    }
  };

  const handleLoadFromHistory = (item: AiInteraction) => {
    const partnerMessage = extractPartnerMessage(item.responseText);
    setResult({
      reportText: item.responseText,
      hasUrgentAlert: /ALERTA JUR[ÍI]DICO URGENTE/i.test(item.responseText),
      partnerMessage,
      webSources: [],
      modelUsed: item.modelUsed,
      webSearchUsed: false,
      generatedAt: item.createdAt ? item.createdAt.toDate().toISOString() : new Date().toISOString(),
      caseLabel: item.purpose.replace(/^Prompt Master 2\.0 — /i, ''),
      leadId: item.leadId,
    });
    if (item.leadId) setSelectedLeadId(item.leadId);
    notify('info', 'Relatório anterior restaurado na área de leitura.');
  };

  const quotaUsed = activeOrg?.aiUsedThisMonth ?? 0;
  const quotaMax = activeOrg?.aiQuotaMonthly ?? 100;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#101827] text-white rounded-2xl p-6 border border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#E6C684] uppercase tracking-wider">
              <FileSearch className="w-4 h-4" />
              <span>Sistema de Triagem, Inteligência e Enquadramento Jurídico</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Prompt Master 2.0
            </h1>
            <p className="text-sm text-slate-300 max-w-3xl">
              Transforme fichas de anamnese em diagnósticos técnicos preliminares de 15 seções — com
              detecção de urgências, direitos ocultos, tabela legal, prazos prescricionais, divisão
              OAB e mensagem anonimizada pronta para o escritório parceiro.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-[#172C49] border border-white/10 rounded-xl px-4 py-2.5 text-right">
              <p className="text-[11px] text-slate-300">Cota mensal de IA</p>
              <p className="font-display text-lg font-bold text-[#E6C684] tabular-nums">
                {quotaUsed} / {quotaMax}
              </p>
            </div>
          </div>
        </div>

        {/* Governance / OAB / LGPD strip */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-[#C6A15B]" />
            Apoio técnico ao bacharel/assistente sob supervisão de advogado OAB (Lei 8.906/1994)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[#C6A15B]" />
            Sem invenção de leis, datas ou jurisprudência · LGPD com anonimização automática
          </span>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Anamnesis Input Studio */}
        <section className="xl:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 xl:sticky xl:top-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#C6A15B]" />
              Ficha de Anamnese Jurídica
            </h2>
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setInputMode('free')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  inputMode === 'free'
                    ? 'bg-[#101827] text-white dark:bg-[#C6A15B] dark:text-[#101827]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Colar Ficha
              </button>
              <button
                type="button"
                onClick={() => setInputMode('guided')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                  inputMode === 'guided'
                    ? 'bg-[#101827] text-white dark:bg-[#C6A15B] dark:text-[#101827]'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Ficha Guiada
              </button>
            </div>
          </div>

          {/* 1-Click CRM Lead Import */}
          <div className="p-3 rounded-xl bg-[#F3F5F8] dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Vincular / Importar contato do CRM (opcional — anonimiza nome)
            </label>
            <select
              value={selectedLeadId}
              onChange={(e) => handleImportLead(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-xs sm:text-sm"
            >
              <option value="">— Preencher nova ficha sem vínculo CRM —</option>
              {leads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.fullName} · {lead.category} ({lead.specialty})
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleRunAnalysis} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Identificação interna do caso (anonimizada)
              </label>
              <input
                type="text"
                value={caseLabel}
                onChange={(e) => setCaseLabel(e.target.value)}
                placeholder="Ex.: R.M.S. — Acidente de trabalho + Benefício INSS"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:border-[#C6A15B]"
              />
            </div>

            {inputMode === 'free' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold">
                    Conteúdo completo da ficha de anamnese *
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFreeText(SAMPLE_ANAMNESIS);
                        setCaseLabel('R.M.S. — Acidente Laboral, Estabilidade e INSS');
                        notify('info', 'Ficha de exemplo carregada. Clique em Executar Protocolo.');
                      }}
                      className="text-xs font-semibold text-[#9A7835] dark:text-[#E6C684] hover:underline"
                    >
                      Carregar Ficha Exemplo
                    </button>
                    {freeText && (
                      <button
                        type="button"
                        onClick={() => {
                          setFreeText('');
                          setCaseLabel('');
                        }}
                        className="text-xs text-slate-500 hover:text-red-600 inline-flex items-center gap-0.5"
                      >
                        <Trash2 className="w-3 h-3" /> Limpar
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  rows={13}
                  maxLength={15000}
                  value={freeText}
                  onChange={(e) => setFreeText(e.target.value)}
                  placeholder="Cole aqui a ficha de anamnese jurídica completa (fatos, datas, partes, documentos apresentados/mencionados, valores, testemunhas, prazos e objetivo). Evite CPF/RG/endereço completo (LGPD)."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent text-sm leading-relaxed focus:outline-none focus:border-[#C6A15B]"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Não inventa dados: lacunas serão sinalizadas como NÃO INFORMADO.</span>
                  <span className="tabular-nums">{freeText.length.toLocaleString('pt-BR')} / 15.000</span>
                </div>
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Iniciais do interessado</label>
                    <input
                      type="text"
                      value={guided.initials}
                      onChange={(e) => setGuided({ ...guided, initials: e.target.value })}
                      placeholder="Ex.: J.P.S."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Cidade / UF</label>
                    <input
                      type="text"
                      value={guided.cityState}
                      onChange={(e) => setGuided({ ...guided, cityState: e.target.value })}
                      placeholder="Ex.: Belo Horizonte/MG"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Área jurídica suspeita</label>
                  <input
                    type="text"
                    value={guided.suspectedArea}
                    onChange={(e) => setGuided({ ...guided, suspectedArea: e.target.value })}
                    placeholder="Ex.: Trabalhista, Previdenciário, Consumidor, Cível, Família..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Relato cronológico dos fatos *
                  </label>
                  <textarea
                    rows={4}
                    value={guided.factsChronology}
                    onChange={(e) => setGuided({ ...guided, factsChronology: e.target.value })}
                    placeholder="Descreva os acontecimentos com datas aproximadas ou exatas, pessoas/empresas envolvidas e o problema central..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Documentos apresentados e mencionados
                  </label>
                  <textarea
                    rows={2}
                    value={guided.documentsInfo}
                    onChange={(e) => setGuided({ ...guided, documentsInfo: e.target.value })}
                    placeholder="Separe o que já foi entregue do que o cliente apenas mencionou possuir..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Testemunhas</label>
                    <input
                      type="text"
                      value={guided.witnessesInfo}
                      onChange={(e) => setGuided({ ...guided, witnessesInfo: e.target.value })}
                      placeholder="Ex.: 2 colegas que presenciaram"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Valores envolvidos</label>
                    <input
                      type="text"
                      value={guided.financialValues}
                      onChange={(e) => setGuided({ ...guided, financialValues: e.target.value })}
                      placeholder="Ex.: Salário R$ 3.200; cobrança R$ 8.500"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Prazos, intimações ou processos existentes
                  </label>
                  <input
                    type="text"
                    value={guided.deadlinesAndProcesses}
                    onChange={(e) => setGuided({ ...guided, deadlinesAndProcesses: e.target.value })}
                    placeholder="Ex.: Indeferimento INSS há 15 dias; audiência marcada; sem processo"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Objetivo pretendido</label>
                  <input
                    type="text"
                    value={guided.clientGoal}
                    onChange={(e) => setGuided({ ...guided, clientGoal: e.target.value })}
                    placeholder="O que a pessoa busca resolver ou obter?"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
            )}

            {/* Web Search Legislative Grounding Toggle */}
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 cursor-pointer">
              <input
                type="checkbox"
                checked={useWebSearch}
                onChange={(e) => setUseWebSearch(e.target.checked)}
                className="mt-0.5 rounded border-slate-400 text-[#101827] focus:ring-[#C6A15B]"
              />
              <span className="text-xs leading-snug">
                <span className="font-semibold text-[#101827] dark:text-white flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#C6A15B]" />
                  Verificar legislação atualizada na web (Planalto / Tribunais)
                </span>
                <span className="text-slate-500 dark:text-slate-400 block mt-0.5">
                  Usa pesquisa em tempo real para conferir artigos de lei na Seção 05 e listar fontes oficiais.
                </span>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-[#101827] hover:bg-[#172C49] dark:bg-[#C6A15B] dark:hover:bg-[#b5914d] text-white dark:text-[#101827] font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Executando protocolo de 10 etapas e 15 seções...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Executar Protocolo Prompt Master 2.0
                </>
              )}
            </button>
          </form>
        </section>

        {/* Right Column: Interactive 15-Section Intelligence Report */}
        <section className="xl:col-span-7 space-y-5">
          {!result ? (
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-6">
              <div className="space-y-1.5">
                <h2 className="font-display text-lg font-bold text-[#101827] dark:text-white">
                  Arquitetura do Diagnóstico Preliminar (15 Seções Obrigatórias)
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Antes de emitir qualquer conclusão, o motor aplica o protocolo de 10 etapas
                  (cronologia, separação de fatos vs. alegações, checagem de prescrição, urgências,
                  suficiência probatória e contradições) e gera o relatório completo na ordem exata:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  '01. Resumo Executivo (até 5 linhas)',
                  '02. Alertas Críticos & Urgências',
                  '03. Enquadramento & Teses Ocultas',
                  '04. Partes e Legitimidade',
                  '05. Fundamentação Legal (Tabela)',
                  '06. Análise das Provas + Checklist',
                  '07. Cronologia dos Fatos (Tabela)',
                  '08. Prazos e Prescrição (Tabela)',
                  '09. Análise Financeira (5 Níveis)',
                  '10. Viabilidade + 3 Defesas Contrárias',
                  '11. Estratégia em 7 Passos + Foro',
                  '12. Divisão Assistente x Advogado OAB',
                  '13. Lacunas (Alta / Média / Baixa)',
                  '14. Conclusão (7 Perguntas + A–E)',
                  '15. Mensagem Anonimizada Parceiro',
                ].map((title) => (
                  <div
                    key={title}
                    className="px-3 py-2.5 rounded-xl bg-[#F3F5F8] dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 text-xs font-medium text-[#101827] dark:text-slate-200"
                  >
                    {title}
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  Dica rápida de teste
                </p>
                <p>
                  Clique em <strong>&ldquo;Carregar Ficha Exemplo&rdquo;</strong> ao lado ou importe um
                  contato do seu CRM para testar imediatamente a detecção de direitos ocultos, tabela
                  de prazos e mensagem pronta para o advogado parceiro.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Urgent Alert Banner */}
              {result.hasUrgentAlert && (
                <div className="rounded-2xl bg-red-600 text-white p-4 sm:p-5 shadow-lg flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-display text-sm sm:text-base font-bold uppercase tracking-wide">
                      ALERTA JURÍDICO URGENTE — NECESSIDADE DE ANÁLISE IMEDIATA PELO ADVOGADO RESPONSÁVEL
                    </p>
                    <p className="text-xs sm:text-sm text-red-100">
                      Foram identificados indícios de prazo crítico, risco de prescrição/decadência ou
                      medida urgente na Seção 02. Encaminhe imediatamente ao advogado inscrito na OAB.
                    </p>
                  </div>
                </div>
              )}

              {/* Report Container */}
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                {/* Report Toolbar */}
                <div className="px-5 py-4 bg-[#F3F5F8] dark:bg-[#172C49]/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-display text-sm sm:text-base font-bold text-[#101827] dark:text-white truncate">
                      {result.caseLabel}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-300">
                      Gerado em {new Date(result.generatedAt).toLocaleString('pt-BR')} ·{' '}
                      {result.webSearchUsed ? 'Legislação verificada na web' : 'Análise documental interna'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy('full', result.reportText, 'Relatório completo copiado!')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101827] text-xs font-semibold hover:border-[#C6A15B]"
                    >
                      {copiedKey === 'full' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <ClipboardCopy className="w-3.5 h-3.5" />
                      )}
                      Copiar Relatório
                    </button>

                    <button
                      type="button"
                      onClick={handleExportPdf}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-semibold hover:opacity-90"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Exportar PDF
                    </button>

                    {selectedLead && (
                      <button
                        type="button"
                        disabled={savingToCrm}
                        onClick={handleSaveToLead}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        {savingToCrm ? 'Salvando...' : 'Salvar no CRM'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Section Quick-Jump Bar */}
                <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101827] overflow-x-auto">
                  <div className="flex items-center gap-1.5 min-w-max">
                    {SECTION_SHORT_LABELS.map((sec) => (
                      <a
                        key={sec.num}
                        href={`#pm-sec-${sec.num}`}
                        className="px-2 py-1 rounded-md text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-[#101827] hover:text-white dark:hover:bg-[#C6A15B] dark:hover:text-[#101827] transition-colors tabular-nums"
                      >
                        {sec.num}. {sec.label}
                      </a>
                    ))}
                  </div>
                </div>

                {/* Rendered 15-Section Body */}
                <div className="p-5 sm:p-6">
                  <ReportMarkdownView markdown={result.reportText} />
                </div>
              </div>

              {/* Dedicated Section 15 Partner Dispatch Card */}
              {result.partnerMessage && (
                <div className="bg-[#101827] text-white rounded-2xl p-5 border border-[#C6A15B]/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-[#C6A15B]" />
                      <h3 className="font-display text-sm sm:text-base font-bold">
                        Seção 15 — Mensagem Pronta para o Escritório Parceiro (Anonimizada)
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            'partner',
                            result.partnerMessage,
                            'Mensagem para o escritório parceiro copiada!'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold hover:opacity-90"
                      >
                        {copiedKey === 'partner' ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <ClipboardCopy className="w-3.5 h-3.5" />
                        )}
                        Copiar Mensagem
                      </button>
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(result.partnerMessage)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        Enviar no WhatsApp
                      </a>
                    </div>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-200 bg-white/5 border border-white/10 rounded-xl p-4 leading-relaxed">
                    {result.partnerMessage}
                  </pre>
                </div>
              )}

              {/* Consulted Web Sources */}
              {result.webSources.length > 0 && (
                <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
                  <h3 className="font-display text-sm font-bold flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#C6A15B]" />
                    Fontes Legislativas / Web Consultadas ({result.webSources.length})
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {result.webSources.map((src) => (
                      <a
                        key={src.uri}
                        href={src.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#C6A15B] text-xs"
                      >
                        <span className="truncate font-medium text-[#172C49] dark:text-slate-200">
                          {src.title}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Persisted History */}
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm sm:text-base font-bold flex items-center gap-2">
                <History className="w-4 h-4 text-[#C6A15B]" />
                Histórico de Triagens Prompt Master 2.0 ({masterHistory.length})
              </h3>
              <span className="text-[11px] text-slate-500">Salvo com isolamento por escritório</span>
            </div>

            {masterHistory.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                Nenhuma triagem Prompt Master 2.0 registrada ainda neste escritório. Execute sua
                primeira ficha de anamnese para arquivar automaticamente o diagnóstico aqui.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {masterHistory.slice(0, 10).map((item) => {
                  const urgent = /ALERTA JUR[ÍI]DICO URGENTE/i.test(item.responseText);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleLoadFromHistory(item)}
                      className="w-full text-left py-3 first:pt-1 last:pb-1 flex items-start justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-lg transition-colors"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs sm:text-sm font-semibold text-[#101827] dark:text-white truncate">
                            {item.purpose}
                          </span>
                          {urgent && (
                            <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-[10px] font-bold shrink-0">
                              URGENTE
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {item.promptSummary}
                        </p>
                      </div>
                      <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                        {formatDateBR(item.createdAt)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
