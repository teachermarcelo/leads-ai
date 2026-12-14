import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Circle, Clock, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { TaskPriority, TaskStatus, TaskType } from '../../types';

export const TasksPage: React.FC = () => {
  const { tasks, leads, activeMemberRole, createTask, updateTask, deleteTask } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const canWrite = activeMemberRole !== 'VIEWER';

  const [filterType, setFilterType] = useState<'all' | TaskType>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | TaskStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    title: '',
    type: 'consulta' as TaskType,
    leadId: '',
    dueDate: new Date().toISOString().slice(0, 10),
    dueTime: '10:00',
    priority: 'media' as TaskPriority,
    description: '',
  });

  useEffect(() => {
    if (searchParams.get('nova') === '1') {
      setModalOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  const filtered = tasks.filter((t) => {
    if (filterType !== 'all' && t.type !== filterType) return false;
    if (filterStatus !== 'all' && t.status !== filterStatus) return false;
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const linked = leads.find((l) => l.id === form.leadId);
    await createTask({
      title: form.title,
      type: form.type,
      leadId: linked?.id,
      leadName: linked?.fullName,
      dueDate: form.dueDate,
      dueTime: form.dueTime,
      priority: form.priority,
      status: 'pendente',
      description: form.description,
    });
    setModalOpen(false);
    setForm({
      title: '',
      type: 'consulta',
      leadId: '',
      dueDate: new Date().toISOString().slice(0, 10),
      dueTime: '10:00',
      priority: 'media',
      description: '',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Calendar className="w-6 h-6 text-[#C6A15B]" />
            Agenda, Consultas e Tarefas
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Controle de agendamentos, retornos e tarefas operacionais vinculadas aos contatos.
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b]"
          >
            <Plus className="w-4 h-4" />
            Nova Atividade / Consulta
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 text-xs">
          {(['all', 'consulta', 'tarefa', 'lembrete'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setFilterType(tp)}
              className={`px-3 py-1.5 rounded-md font-semibold capitalize ${
                filterType === tp
                  ? 'bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tp === 'all' ? 'Todos os tipos' : tp}
            </button>
          ))}
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as 'all' | TaskStatus)}
          className="px-3 py-2 rounded-lg bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 text-xs font-semibold"
        >
          <option value="all">Todos os status</option>
          <option value="pendente">Pendentes</option>
          <option value="concluida">Concluídas</option>
          <option value="cancelada">Canceladas</option>
        </select>
      </div>

      {/* Tasks List */}
      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
        {filtered.map((task) => {
          const done = task.status === 'concluida';
          return (
            <div key={task.id} className="p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  disabled={!canWrite}
                  onClick={() =>
                    void updateTask(task.id, { status: done ? 'pendente' : 'concluida' })
                  }
                  className="mt-0.5 text-slate-400 hover:text-[#C6A15B]"
                >
                  {done ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div className="space-y-1">
                  <p className={`text-sm font-bold ${done ? 'line-through text-slate-400' : ''}`}>
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    Tipo: <span className="capitalize font-medium">{task.type}</span> · Prioridade:{' '}
                    <span className="capitalize font-medium">{task.priority}</span>
                    {task.leadName ? ` · Contato: ${task.leadName}` : ''}
                  </p>
                  {task.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">{task.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono-tabular text-xs text-slate-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {task.dueDate} {task.dueTime || ''}
                </span>
                {(activeMemberRole === 'OFFICE_ADMIN' || activeMemberRole === 'SUPER_ADMIN') && (
                  <button
                    type="button"
                    onClick={() => void deleteTask(task.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg"
                    aria-label="Excluir tarefa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <p className="py-12 text-center text-xs text-slate-500">
            Nenhuma atividade encontrada para os filtros selecionados.
          </p>
        )}
      </div>

      {/* Create Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Nova Atividade ou Agendamento</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Título *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Ex.: Consulta inicial previdenciária"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Tipo</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as TaskType })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                  >
                    <option value="consulta">Consulta agendada</option>
                    <option value="tarefa">Tarefa operacional</option>
                    <option value="lembrete">Lembrete de retorno</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Prioridade</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                  >
                    <option value="baixa">Baixa</option>
                    <option value="media">Média</option>
                    <option value="alta">Alta</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Data *</label>
                  <input
                    type="date"
                    required
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Horário</label>
                  <input
                    type="time"
                    value={form.dueTime}
                    onChange={(e) => setForm({ ...form, dueTime: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Vincular a um contato (opcional)</label>
                <select
                  value={form.leadId}
                  onChange={(e) => setForm({ ...form, leadId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                >
                  <option value="">Nenhum contato vinculado</option>
                  {leads.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.fullName} — {l.category}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Descrição</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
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
                  Salvar na agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
