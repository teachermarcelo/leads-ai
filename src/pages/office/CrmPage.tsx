import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Cpu,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  formatDateBR,
  Lead,
  LeadStage,
  LegalSpecialty,
  PIPELINE_STAGES,
  PREVIDENCIARIO_CATEGORIES,
  TRABALHISTA_CATEGORIES,
} from '../../types';

export const CrmPage: React.FC = () => {
  const {
    leads,
    members,
    activeMemberRole,
    createLead,
    updateLead,
    updateLeadStage,
    deleteLead,
    createTask,
    notify,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [newOpen, setNewOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    specialty: 'previdenciario' as LegalSpecialty,
    category: PREVIDENCIARIO_CATEGORIES[0] as string,
    status: 'novo_contato' as LeadStage,
    source: 'Cadastro manual',
    preferredChannel: 'WhatsApp',
    city: '',
    state: 'SP',
    assigneeName: '',
    tagsRaw: '',
    notes: '',
    consentAccepted: true,
  });

  useEffect(() => {
    if (searchParams.get('novo') === '1') {
      setNewOpen(true);
      setSearchParams({});
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (selectedLead) {
      const updated = leads.find((l) => l.id === selectedLead.id);
      if (updated) {
        setSelectedLead(updated);
        setNotesDraft(updated.notes || '');
      }
    }
  }, [leads, selectedLead?.id]);

  const canWrite = activeMemberRole !== 'VIEWER';

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (specialtyFilter !== 'all' && l.specialty !== specialtyFilter) return false;
      if (stageFilter !== 'all' && l.status !== stageFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const match =
          l.fullName.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          (l.phone || '').toLowerCase().includes(q) ||
          (l.source || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [leads, specialtyFilter, stageFilter, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) {
      notify('error', 'Perfil Visualizador não possui permissão de edição.');
      return;
    }
    const tags = form.tagsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);
    await createLead({
      fullName: form.fullName,
      phone: form.phone,
      email: form.email,
      specialty: form.specialty,
      category: form.category,
      status: form.status,
      source: form.source,
      city: form.city || undefined,
      state: form.state || undefined,
      inboundChannel: 'manual',
      preferredChannel: form.preferredChannel,
      assigneeName: form.assigneeName || undefined,
      tags,
      notes: form.notes,
      consentAccepted: form.consentAccepted,
    });
    setForm({
      fullName: '',
      phone: '',
      email: '',
      specialty: 'previdenciario',
      category: PREVIDENCIARIO_CATEGORIES[0],
      status: 'novo_contato',
      source: 'Cadastro manual',
      preferredChannel: 'WhatsApp',
      city: '',
      state: 'SP',
      assigneeName: '',
      tagsRaw: '',
      notes: '',
      consentAccepted: true,
    });
    setNewOpen(false);
  };

  const handleDropOnStage = async (targetStage: LeadStage) => {
    if (!draggedId || !canWrite) return;
    const current = leads.find((l) => l.id === draggedId);
    setDraggedId(null);
    if (!current || current.status === targetStage) return;
    await updateLeadStage(current.id, targetStage);
    notify('success', `Contato movido para "${PIPELINE_STAGES.find((s) => s.id === targetStage)?.label}".`);
  };

  const handleSaveNotes = async () => {
    if (!selectedLead || !canWrite) return;
    setSavingNotes(true);
    try {
      await updateLead(selectedLead.id, { notes: notesDraft });
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddQuickTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !quickTaskTitle.trim()) return;
    await createTask({
      leadId: selectedLead.id,
      leadName: selectedLead.fullName,
      title: quickTaskTitle.trim(),
      type: 'lembrete',
      dueDate: new Date().toISOString().slice(0, 10),
      status: 'pendente',
      priority: 'media',
    });
    setQuickTaskTitle('');
  };

  const categoriesForSelectedSpecialty =
    form.specialty === 'trabalhista'
      ? TRABALHISTA_CATEGORIES
      : form.specialty === 'previdenciario'
      ? PREVIDENCIARIO_CATEGORIES
      : ['Assunto geral'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">CRM Jurídico</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Pipeline administrativo de 7 etapas persistido no Firebase. Classificação estritamente
            operacional — a avaliação jurídica compete exclusivamente ao advogado.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
                viewMode === 'kanban'
                  ? 'bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold ${
                viewMode === 'table'
                  ? 'bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827]'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              Tabela
            </button>
          </div>

          {canWrite && (
            <button
              type="button"
              onClick={() => setNewOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Novo Contato
            </button>
          )}
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nome, telefone, assunto ou origem..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-sm focus:outline-none focus:border-[#172C49]"
          />
        </div>
        <select
          value={specialtyFilter}
          onChange={(e) => setSpecialtyFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172C49] text-xs font-medium"
        >
          <option value="all">Todas as especialidades</option>
          <option value="previdenciario">Direito Previdenciário</option>
          <option value="trabalhista">Direito Trabalhista</option>
          <option value="outros">Outros</option>
        </select>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#172C49] text-xs font-medium"
        >
          <option value="all">Todas as etapas</option>
          {PIPELINE_STAGES.map((st) => (
            <option key={st.id} value={st.id}>
              {st.label}
            </option>
          ))}
        </select>
        <span className="text-xs text-slate-500 font-mono-tabular ml-auto">
          {filtered.length} contato(s)
        </span>
      </div>

      {/* Kanban View */}
      {viewMode === 'kanban' ? (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-cols-7 gap-3 min-w-[1380px]">
            {PIPELINE_STAGES.map((stage) => {
              const items = filtered.filter((l) => l.status === stage.id);
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => void handleDropOnStage(stage.id)}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1422] flex flex-col min-h-[480px]"
                >
                  <div className={`px-3 py-3 rounded-t-xl ${stage.headerBg} ${stage.headerText}`}>
                    <p className="text-xs font-bold leading-snug">{stage.label}</p>
                    <p className="font-mono-tabular text-lg font-bold mt-0.5">{items.length}</p>
                  </div>

                  <div className="p-2.5 space-y-2.5 flex-1">
                    {items.map((lead) => (
                      <div
                        key={lead.id}
                        draggable={canWrite}
                        onDragStart={() => setDraggedId(lead.id)}
                        onClick={() => {
                          setSelectedLead(lead);
                          setNotesDraft(lead.notes || '');
                        }}
                        className="p-3 rounded-lg bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 hover:border-[#C6A15B] cursor-pointer space-y-1.5 transition-colors"
                      >
                        <p className="text-xs font-bold leading-snug">{lead.fullName}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {lead.specialty === 'previdenciario'
                            ? 'Previdenciário'
                            : lead.specialty === 'trabalhista'
                            ? 'Trabalhista'
                            : 'Outros'}{' '}
                          · {lead.category}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          Origem: {lead.source}
                        </p>
                        {lead.assigneeName && (
                          <p className="text-[11px] text-[#9A7835] dark:text-[#E6C684] truncate">
                            Resp.: {lead.assigneeName}
                          </p>
                        )}
                      </div>
                    ))}
                    {items.length === 0 && (
                      <p className="text-[11px] text-slate-400 text-center py-8">
                        Arraste um contato para cá
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Table View */
        <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="py-3 px-4 font-semibold">Contato</th>
                <th className="py-3 px-4 font-semibold">Especialidade / Assunto</th>
                <th className="py-3 px-4 font-semibold">Origem</th>
                <th className="py-3 px-4 font-semibold">Etapa Administrativa</th>
                <th className="py-3 px-4 font-semibold">Entrada</th>
                <th className="py-3 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filtered.map((lead) => (
                <tr
                  key={lead.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-900/40"
                >
                  <td className="py-3 px-4">
                    <p className="font-bold">{lead.fullName}</p>
                    <p className="text-slate-500">{lead.phone || lead.email || '—'}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium capitalize">{lead.specialty}</p>
                    <p className="text-slate-500">{lead.category}</p>
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{lead.source}</td>
                  <td className="py-3 px-4">
                    <select
                      disabled={!canWrite}
                      value={lead.status}
                      onChange={(e) => void updateLeadStage(lead.id, e.target.value as LeadStage)}
                      className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                    >
                      {PIPELINE_STAGES.map((st) => (
                        <option key={st.id} value={st.id} className="bg-white dark:bg-[#101827]">
                          {st.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 font-mono-tabular text-slate-500">
                    {formatDateBR(lead.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLead(lead);
                        setNotesDraft(lead.notes || '');
                      }}
                      className="text-xs font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
                    >
                      Detalhes
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    Nenhum contato encontrado com os filtros aplicados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* New Contact Modal */}
      {newOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Cadastrar novo contato no CRM</h2>
              <button type="button" onClick={() => setNewOpen(false)} className="p-1.5 rounded-lg text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Nome completo *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Telefone / WhatsApp</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">E-mail</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Cidade</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Ex.: Campinas"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">UF</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value.toUpperCase() })}
                    placeholder="SP"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Especialidade *</label>
                  <select
                    value={form.specialty}
                    onChange={(e) => {
                      const nextSpec = e.target.value as LegalSpecialty;
                      const nextCat =
                        nextSpec === 'trabalhista'
                          ? TRABALHISTA_CATEGORIES[0]
                          : nextSpec === 'previdenciario'
                          ? PREVIDENCIARIO_CATEGORIES[0]
                          : 'Assunto geral';
                      setForm({ ...form, specialty: nextSpec, category: nextCat });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                  >
                    <option value="previdenciario">Direito Previdenciário</option>
                    <option value="trabalhista">Direito Trabalhista</option>
                    <option value="outros">Outros</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Assunto administrativo *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                  >
                    {categoriesForSelectedSpecialty.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Origem do contato *</label>
                  <input
                    type="text"
                    required
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    placeholder="Ex.: Google Ads, Indicação, LP"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Responsável</label>
                  <select
                    value={form.assigneeName}
                    onChange={(e) => setForm({ ...form, assigneeName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                  >
                    <option value="">Sem responsável atribuído</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.displayName}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tags (separadas por vírgula)</label>
                <input
                  type="text"
                  value={form.tagsRaw}
                  onChange={(e) => setForm({ ...form, tagsRaw: e.target.value })}
                  placeholder="Ex.: prioridade-agenda, retorno-manha"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Observações administrativas autorizadas</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentAccepted}
                  onChange={(e) => setForm({ ...form, consentAccepted: e.target.checked })}
                  className="mt-0.5"
                />
                <span>Consentimento LGPD registrado para contato e triagem administrativa.</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold"
                >
                  Salvar contato
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Slide-over Drawer */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-black/50 flex justify-end">
          <div className="bg-white dark:bg-[#101827] w-full max-w-lg h-full overflow-y-auto p-6 space-y-6 shadow-2xl border-l border-slate-200 dark:border-slate-800">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  {selectedLead.specialty} · Entrada em {formatDateBR(selectedLead.createdAt)}
                </p>
                <h2 className="font-display text-xl font-bold mt-0.5">{selectedLead.fullName}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  {selectedLead.phone || 'Sem telefone'} · {selectedLead.email || 'Sem e-mail'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Etapa do Pipeline</label>
                <select
                  disabled={!canWrite}
                  value={selectedLead.status}
                  onChange={(e) => void updateLeadStage(selectedLead.id, e.target.value as LeadStage)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                >
                  {PIPELINE_STAGES.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Responsável</label>
                <select
                  disabled={!canWrite}
                  value={selectedLead.assigneeName || ''}
                  onChange={(e) =>
                    void updateLead(selectedLead.id, { assigneeName: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                >
                  <option value="">Não atribuído</option>
                  {members.map((m) => (
                    <option key={m.id} value={m.displayName}>
                      {m.displayName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Triage Data Summary */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
              <p className="font-bold">Dados de Triagem Administrativa</p>
              <p>Assunto: <strong>{selectedLead.category}</strong></p>
              {(selectedLead.city || selectedLead.state) && (
                <p>Localidade: <strong>{selectedLead.city || '—'}{selectedLead.state ? `/${selectedLead.state}` : ''}</strong></p>
              )}
              <p>Origem: {selectedLead.source} · Canal preferido: {selectedLead.preferredChannel || 'Não informado'}</p>
              {(selectedLead.whatsappRef || selectedLead.utmSource) && (
                <p className="font-mono text-[11px] text-slate-500">
                  Rastreamento: {[selectedLead.whatsappRef && `ref:${selectedLead.whatsappRef}`, selectedLead.utmSource && `utm:${selectedLead.utmSource}`].filter(Boolean).join(' · ')}
                </p>
              )}
              {selectedLead.inssRequested && (
                <p>Pedido no INSS: {selectedLead.inssRequested} ({selectedLead.inssStatus || 'Sem status'})</p>
              )}
              {selectedLead.employmentActive && (
                <p>Contrato ativo: {selectedLead.employmentActive} · Período: {selectedLead.employmentPeriod || '—'} · Processo: {selectedLead.hasLawsuit || '—'}</p>
              )}
              <p>Consentimento LGPD: {selectedLead.consentAccepted ? 'Confirmado' : 'Pendente'}</p>
            </div>

            {/* AI Summary Shortcut */}
            <button
              type="button"
              onClick={() => {
                setSelectedLead(null);
                navigate(`/app/ia?leadId=${selectedLead.id}&area=${selectedLead.specialty}`);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-bold"
            >
              <Cpu className="w-4 h-4" />
              Gerar resumo administrativo com IA Jurídica
            </button>

            {/* Notes Editor */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold">Observações autorizadas</label>
              <textarea
                rows={4}
                disabled={!canWrite}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
              />
              {canWrite && (
                <button
                  type="button"
                  disabled={savingNotes}
                  onClick={handleSaveNotes}
                  className="px-4 py-1.5 rounded-lg bg-[#172C49] text-white text-xs font-semibold"
                >
                  {savingNotes ? 'Salvando...' : 'Salvar observações'}
                </button>
              )}
            </div>

            {/* Quick Reminder / Task */}
            {canWrite && (
              <form onSubmit={handleAddQuickTask} className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <label className="block text-xs font-semibold">Criar lembrete ou tarefa para este contato</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={quickTaskTitle}
                    onChange={(e) => setQuickTaskTitle(e.target.value)}
                    placeholder="Ex.: Confirmar documentos do CNIS"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold"
                  >
                    Adicionar
                  </button>
                </div>
              </form>
            )}

            {/* Delete */}
            {(activeMemberRole === 'OFFICE_ADMIN' || activeMemberRole === 'SUPER_ADMIN') && (
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    void deleteLead(selectedLead.id);
                    setSelectedLead(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Excluir contato
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
