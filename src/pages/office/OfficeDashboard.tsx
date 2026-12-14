import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  FileCheck2,
  Headphones,
  Layers,
  Megaphone,
  Plus,
  Users,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { formatCurrencyBRL, PIPELINE_STAGES } from '../../types';

type DateRangeKey = 'today' | '7d' | '30d' | 'month' | 'all';

export const OfficeDashboard: React.FC = () => {
  const { activeOrg, leads, tasks, campaigns, updateTask, dataLoading } = useApp();
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<DateRangeKey>('30d');

  const filteredLeads = useMemo(() => {
    if (dateRange === 'all') return leads;
    const now = new Date();
    const start = new Date();
    if (dateRange === 'today') {
      start.setHours(0, 0, 0, 0);
    } else if (dateRange === '7d') {
      start.setDate(now.getDate() - 7);
    } else if (dateRange === '30d') {
      start.setDate(now.getDate() - 30);
    } else if (dateRange === 'month') {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
    }
    return leads.filter((l) => {
      if (!l.createdAt) return true;
      return l.createdAt.toDate() >= start;
    });
  }, [leads, dateRange]);

  // Real KPI calculations strictly from Firestore data
  const kpis = useMemo(() => {
    const total = filteredLeads.length;
    const novos = filteredLeads.filter((l) => l.status === 'novo_contato').length;
    const emAtendimento = filteredLeads.filter((l) => l.status === 'em_atendimento').length;
    const aguardandoAnalise = filteredLeads.filter((l) => l.status === 'aguardando_analise').length;
    const consultasAgendadas = tasks.filter((t) => t.type === 'consulta' && t.status === 'pendente').length;
    const atendimentosRealizados = filteredLeads.filter((l) => l.status === 'consulta_realizada').length;
    const contratacoes = filteredLeads.filter((l) => l.status === 'contratacao_registrada').length;
    const encerrados = filteredLeads.filter((l) => l.status === 'encerrado').length;
    return {
      total,
      novos,
      emAtendimento,
      aguardandoAnalise,
      consultasAgendadas,
      atendimentosRealizados,
      contratacoes,
      encerrados,
    };
  }, [filteredLeads, tasks]);

  // Specialty Donut Data
  const specialtyData = useMemo(() => {
    const prev = filteredLeads.filter((l) => l.specialty === 'previdenciario').length;
    const trab = filteredLeads.filter((l) => l.specialty === 'trabalhista').length;
    const outros = filteredLeads.filter((l) => l.specialty === 'outros').length;
    const items = [
      { name: 'Previdenciário', value: prev, color: '#1D4ED8' },
      { name: 'Trabalhista', value: trab, color: '#C6A15B' },
    ];
    if (outros > 0) items.push({ name: 'Outros', value: outros, color: '#64748B' });
    return items;
  }, [filteredLeads]);

  // Daily Evolution Area Chart Data
  const evolutionData = useMemo(() => {
    const map = new Map<string, number>();
    filteredLeads.forEach((l) => {
      const dateStr = l.createdAt
        ? l.createdAt.toDate().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
        : 'Hoje';
      map.set(dateStr, (map.get(dateStr) || 0) + 1);
    });
    return Array.from(map.entries()).map(([date, count]) => ({ date, contatos: count }));
  }, [filteredLeads]);

  // Source Distribution Data
  const sourceData = useMemo(() => {
    const map = new Map<string, number>();
    filteredLeads.forEach((l) => {
      const key = l.source || 'Não informado';
      map.set(key, (map.get(key) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([origem, quantidade]) => ({ origem, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 6);
  }, [filteredLeads]);

  // Funnel Conversion by Stage
  const funnelData = useMemo(
    () =>
      PIPELINE_STAGES.slice(0, 6).map((st) => ({
        etapa: st.label.split(' ').slice(0, 2).join(' '),
        total: filteredLeads.filter((l) => l.status === st.id).length,
      })),
    [filteredLeads]
  );

  // Campaign Investment Data
  const campaignSpendData = useMemo(
    () =>
      campaigns.slice(0, 6).map((c) => ({
        campanha: c.name.slice(0, 18),
        investido: c.spent,
        contatos: c.leadsCount,
      })),
    [campaigns]
  );

  const pendingTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'cancelada').slice(0, 6),
    [tasks]
  );

  const toggleTaskDone = (taskId: string, current: string) => {
    void updateTask(taskId, { status: current === 'concluida' ? 'pendente' : 'concluida' });
  };

  return (
    <div className="space-y-6">
      {/* Page Header & Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Dashboard do Escritório
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Visão operacional em tempo real de <strong>{activeOrg?.name}</strong> (dados reais do Firebase).
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 self-start">
          {(
            [
              ['today', 'Hoje'],
              ['7d', '7 dias'],
              ['30d', '30 dias'],
              ['month', 'Mês atual'],
              ['all', 'Tudo'],
            ] as [DateRangeKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setDateRange(key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                dateRange === key
                  ? 'bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827]'
                  : 'text-slate-600 dark:text-slate-300 hover:text-[#101827] dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Left 9 cols + Right 3 cols Quick Actions & Today Tasks (matching attached layout) */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-9 space-y-6">
          {/* Primary 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Contatos Recebidos</span>
                <Users className="w-4 h-4 text-[#1D4ED8]" />
              </div>
              <p className="font-mono-tabular text-3xl font-bold">{kpis.total}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {kpis.novos} novo(s) aguardando triagem
              </p>
            </div>

            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Em Atendimento</span>
                <Headphones className="w-4 h-4 text-[#C6A15B]" />
              </div>
              <p className="font-mono-tabular text-3xl font-bold">{kpis.emAtendimento}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {kpis.aguardandoAnalise} aguardando análise
              </p>
            </div>

            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Consultas Agendadas</span>
                <Calendar className="w-4 h-4 text-sky-600" />
              </div>
              <p className="font-mono-tabular text-3xl font-bold">{kpis.consultasAgendadas}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {kpis.atendimentosRealizados} consulta(s) realizada(s)
              </p>
            </div>

            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>Contratações Registradas</span>
                <FileCheck2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="font-mono-tabular text-3xl font-bold">{kpis.contratacoes}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {kpis.encerrados} encerrado(s) no período
              </p>
            </div>
          </div>

          {/* Charts Row 1: Specialty Donut + Evolution Area */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold">Contatos por Especialidade</h2>
                <span className="text-xs text-slate-500 tabular-nums">{kpis.total} total</span>
              </div>
              {kpis.total === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-center text-xs text-slate-500 space-y-2">
                  <p>Nenhum contato registrado neste período.</p>
                  <button
                    type="button"
                    onClick={() => navigate('/app/contatos')}
                    className="px-3 py-1.5 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] font-semibold"
                  >
                    Cadastrar primeiro contato
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-12 items-center gap-4">
                  <div className="col-span-7 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={specialtyData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={56}
                          outerRadius={84}
                          paddingAngle={3}
                        >
                          {specialtyData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="col-span-5 space-y-3 text-xs">
                    {specialtyData.map((item) => {
                      const pct = kpis.total > 0 ? Math.round((item.value / kpis.total) * 100) : 0;
                      return (
                        <div key={item.name} className="space-y-0.5">
                          <div className="flex items-center gap-2 font-semibold">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span>{item.name}</span>
                          </div>
                          <p className="text-slate-500 dark:text-slate-400 pl-4 font-mono-tabular">
                            {pct}% ({item.value})
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold">Evolução de Contatos</h2>
                <span className="text-xs text-slate-500">Por data de entrada</span>
              </div>
              {evolutionData.length === 0 ? (
                <div className="h-56 flex items-center justify-center text-xs text-slate-500">
                  Aguardando registros para montar a série histórica.
                </div>
              ) : (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={evolutionData}>
                      <defs>
                        <linearGradient id="leadAreaGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1D4ED8" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#1D4ED8" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="contatos"
                        stroke="#1D4ED8"
                        strokeWidth={2.5}
                        fill="url(#leadAreaGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Charts Row 2: Source Origin + Funnel Stage + Campaign Spend */}
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold">Origem dos Contatos</h3>
              {sourceData.length === 0 ? (
                <p className="text-xs text-slate-500 py-10 text-center">Sem dados de origem.</p>
              ) : (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={sourceData} layout="vertical">
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                      <YAxis type="category" dataKey="origem" width={90} tick={{ fontSize: 10 }} />
                      <Tooltip />
                      <Bar dataKey="quantidade" fill="#172C49" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <h3 className="font-display text-sm font-bold">Distribuição por Etapa</h3>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnelData}>
                    <XAxis dataKey="etapa" tick={{ fontSize: 9 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="total" fill="#C6A15B" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold">Investimento por Campanha</h3>
                <span className="text-[11px] text-slate-500">Manual</span>
              </div>
              {campaignSpendData.length === 0 ? (
                <p className="text-xs text-slate-500 py-10 text-center">
                  Nenhuma campanha registrada. Cadastre em Campanhas.
                </p>
              ) : (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={campaignSpendData}>
                      <XAxis dataKey="campanha" tick={{ fontSize: 9 }} />
                      <YAxis tick={{ fontSize: 10 }} />
                      <Tooltip formatter={(val: unknown) => formatCurrencyBRL(Number(val))} />
                      <Bar dataKey="investido" fill="#16A34A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar Column: Quick Actions + Today's Tasks */}
        <div className="xl:col-span-3 space-y-6">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-base font-bold">Ações Rápidas</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/app/contatos?novo=1')}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b] transition-colors"
              >
                <Plus className="w-4 h-4" />
                Novo Contato
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/tarefas?nova=1')}
                className="w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Calendar className="w-4 h-4 text-[#172C49] dark:text-[#C6A15B]" />
                Agendar Atendimento
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/campanhas')}
                className="w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Megaphone className="w-4 h-4 text-[#172C49] dark:text-[#C6A15B]" />
                Criar Campanha
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/landing-pages')}
                className="w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Layers className="w-4 h-4 text-[#172C49] dark:text-[#C6A15B]" />
                Nova Landing Page
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/relatorios')}
                className="w-full flex items-center gap-2.5 py-2.5 px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <BarChart3 className="w-4 h-4 text-[#172C49] dark:text-[#C6A15B]" />
                Gerar Relatório CSV / PDF
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">
                Tarefas ({pendingTasks.filter((t) => t.status === 'pendente').length})
              </h2>
              <Link to="/app/tarefas" className="text-xs font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline">
                Ver agenda
              </Link>
            </div>
            {pendingTasks.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                Nenhuma tarefa cadastrada.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {pendingTasks.map((task) => {
                  const done = task.status === 'concluida';
                  return (
                    <li
                      key={task.id}
                      className="flex items-start justify-between gap-2 text-xs pb-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0 last:pb-0"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTaskDone(task.id, task.status)}
                        className="flex items-start gap-2 text-left group"
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 group-hover:text-[#C6A15B] shrink-0 mt-0.5" />
                        )}
                        <span className={done ? 'line-through text-slate-400' : 'font-medium'}>
                          {task.title}
                        </span>
                      </button>
                      <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {task.dueTime || task.dueDate.slice(5)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Pipeline Kanban Preview */}
      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-bold">Pipeline de Atendimento</h2>
            <p className="text-xs text-slate-500">
              Classificação exclusivamente administrativa · {kpis.total} contato(s) no período
            </p>
          </div>
          <Link
            to="/app/contatos"
            className="text-xs font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
          >
            Abrir Kanban completo
          </Link>
        </div>

        {dataLoading ? (
          <p className="text-xs text-slate-500 py-8 text-center">Carregando pipeline do Firebase...</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {PIPELINE_STAGES.slice(0, 6).map((stage) => {
              const stageLeads = filteredLeads.filter((l) => l.status === stage.id);
              return (
                <div
                  key={stage.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50/70 dark:bg-[#0B111D]/70 flex flex-col"
                >
                  <div className={`px-3 py-2.5 ${stage.headerBg} ${stage.headerText}`}>
                    <p className="text-[11px] font-semibold truncate">{stage.label}</p>
                    <p className="font-mono-tabular text-xl font-bold">{stageLeads.length}</p>
                  </div>
                  <div className="p-2.5 space-y-2 flex-1">
                    {stageLeads.slice(0, 2).map((lead) => (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => navigate('/app/contatos')}
                        className="w-full text-left p-2.5 rounded-lg bg-white dark:bg-[#101827] border border-slate-200/80 dark:border-slate-800 hover:border-[#C6A15B] transition-colors"
                      >
                        <p className="text-xs font-bold truncate">{lead.fullName}</p>
                        <p className="text-[11px] text-slate-500 truncate mt-0.5">
                          {lead.specialty === 'previdenciario'
                            ? 'Previdenciário'
                            : lead.specialty === 'trabalhista'
                            ? 'Trabalhista'
                            : 'Outros'}{' '}
                          · {lead.category}
                        </p>
                      </button>
                    ))}
                    {stageLeads.length === 0 && (
                      <p className="text-[11px] text-slate-400 text-center py-4">Vazio</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
