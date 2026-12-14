import React, { useMemo } from 'react';
import { jsPDF } from 'jspdf';
import { BarChart3, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { formatCurrencyBRL, formatDateBR, PIPELINE_STAGES } from '../../types';

export const ReportsPage: React.FC = () => {
  const { activeOrg, leads, campaigns, tasks, notify } = useApp();

  const summary = useMemo(() => {
    const totalLeads = leads.length;
    const prevCount = leads.filter((l) => l.specialty === 'previdenciario').length;
    const trabCount = leads.filter((l) => l.specialty === 'trabalhista').length;
    const consultationsDone = leads.filter((l) => l.status === 'consulta_realizada').length;
    const contracts = leads.filter((l) => l.status === 'contratacao_registrada').length;
    const totalSpent = campaigns.reduce((acc, c) => acc + (c.spent || 0), 0);
    const cpl = totalLeads > 0 && totalSpent > 0 ? totalSpent / totalLeads : 0;
    const conversionRate = totalLeads > 0 ? ((contracts / totalLeads) * 100).toFixed(1) : '0.0';

    const bySource = new Map<string, number>();
    leads.forEach((l) => {
      bySource.set(l.source || 'Não informado', (bySource.get(l.source || 'Não informado') || 0) + 1);
    });

    const byStage = PIPELINE_STAGES.map((st) => ({
      label: st.label,
      count: leads.filter((l) => l.status === st.id).length,
    }));

    return {
      totalLeads,
      prevCount,
      trabCount,
      consultationsDone,
      contracts,
      totalSpent,
      cpl,
      conversionRate,
      bySource: Array.from(bySource.entries()),
      byStage,
      completedTasks: tasks.filter((t) => t.status === 'concluida').length,
    };
  }, [leads, campaigns, tasks]);

  const exportCsv = () => {
    const headers = ['Nome', 'Especialidade', 'Assunto', 'Etapa', 'Origem', 'Telefone', 'E-mail', 'Data'];
    const rows = leads.map((l) => [
      l.fullName,
      l.specialty,
      l.category,
      PIPELINE_STAGES.find((s) => s.id === l.status)?.label || l.status,
      l.source,
      l.phone || '',
      l.email || '',
      formatDateBR(l.createdAt),
    ]);
    const csvContent = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(';'))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-${activeOrg?.slug || 'escritorio'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('success', 'Relatório CSV exportado.');
  };

  const exportPdf = () => {
    const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.text('JURIDICO LEADS AI — Relatorio Administrativo', 40, 50);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(`Escritorio: ${activeOrg?.name || ''}`, 40, 72);
    pdf.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 40, 88);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('Indicadores Consolidados', 40, 120);

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const lines = [
      `Total de contatos registrados: ${summary.totalLeads}`,
      `Direito Previdenciario: ${summary.prevCount} | Direito Trabalhista: ${summary.trabCount}`,
      `Consultas realizadas: ${summary.consultationsDone} | Contratacoes registradas: ${summary.contracts}`,
      `Taxa administrativa de contratacao: ${summary.conversionRate}%`,
      `Investimento manual em campanhas: ${formatCurrencyBRL(summary.totalSpent)}`,
      `Custo medio por contato: ${summary.cpl > 0 ? formatCurrencyBRL(summary.cpl) : 'Nao aplicavel'}`,
    ];
    lines.forEach((line, idx) => pdf.text(line, 40, 142 + idx * 18));

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('Distribuicao por Etapa do Pipeline', 40, 270);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    summary.byStage.forEach((st, idx) => {
      pdf.text(`${st.label}: ${st.count}`, 40, 292 + idx * 16);
    });

    pdf.setFontSize(8);
    pdf.text(
      'Relatorio administrativo gerado a partir de dados reais do banco do escritorio. Sem promessa de resultados juridicos.',
      40,
      790
    );

    pdf.save(`relatorio-${activeOrg?.slug || 'escritorio'}.pdf`);
    notify('success', 'Relatório PDF gerado com sucesso.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-[#C6A15B]" />
            Relatórios & Inteligência Comercial
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Indicadores reais calculados exclusivamente para <strong>{activeOrg?.name}</strong>.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#101827] text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={exportPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-bold hover:opacity-90"
          >
            <FileText className="w-4 h-4" />
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500">Contatos Totais</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">{summary.totalLeads}</p>
        </div>
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500">Conversão Administrativa</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">{summary.conversionRate}%</p>
        </div>
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500">Investimento Registrado</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">
            {formatCurrencyBRL(summary.totalSpent)}
          </p>
        </div>
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs text-slate-500">Custo Médio / Contato</p>
          <p className="font-mono-tabular text-2xl font-bold mt-1">
            {summary.cpl > 0 ? formatCurrencyBRL(summary.cpl) : '—'}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold">Pipeline por Etapa</h2>
          <div className="space-y-3">
            {summary.byStage.map((st) => {
              const pct = summary.totalLeads > 0 ? (st.count / summary.totalLeads) * 100 : 0;
              return (
                <div key={st.label} className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium">{st.label}</span>
                    <span className="font-mono-tabular font-bold">
                      {st.count} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-[#172C49] dark:bg-[#C6A15B] rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold">Contatos por Origem</h2>
          {summary.bySource.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">Sem registros no momento.</p>
          ) : (
            <table className="w-full text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 text-left">Origem</th>
                  <th className="py-2 text-right">Contatos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {summary.bySource.map(([src, cnt]) => (
                  <tr key={src}>
                    <td className="py-2.5 font-medium">{src}</td>
                    <td className="py-2.5 text-right font-mono-tabular font-bold">{cnt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex items-center justify-between text-xs">
        <span className="text-slate-600 dark:text-slate-300">
          Deseja baixar os dados brutos de contatos deste escritório?
        </span>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 font-bold text-[#172C49] dark:text-[#C6A15B] hover:underline"
        >
          <Download className="w-4 h-4" />
          Baixar CSV completo
        </button>
      </div>
    </div>
  );
};
