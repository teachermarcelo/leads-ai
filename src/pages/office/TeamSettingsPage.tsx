import React, { useState } from 'react';
import { Lock, Plus, Settings, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { formatDateBR, LgpdRequestType, MemberRole, ROLE_LABELS } from '../../types';

export const TeamPage: React.FC = () => {
  const { members, activeMemberRole, addMember, updateMember } = useApp();
  const canManage = ['SUPER_ADMIN', 'AGENCY_ADMIN', 'OFFICE_ADMIN'].includes(activeMemberRole);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    displayName: '',
    email: '',
    role: 'LAWYER' as MemberRole,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addMember(form);
    setModalOpen(false);
    setForm({ displayName: '', email: '', role: 'LAWYER' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <UserCheck className="w-6 h-6 text-[#C6A15B]" />
            Usuários & Permissões (RBAC)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Controle de acesso por organização. A suspensão de um usuário revoga imediatamente o acesso nas regras de segurança.
          </p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b]"
          >
            <Plus className="w-4 h-4" />
            Adicionar Membro
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th className="py-3 px-4 font-semibold">Usuário</th>
              <th className="py-3 px-4 font-semibold">E-mail</th>
              <th className="py-3 px-4 font-semibold">Perfil (RBAC)</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="py-3 px-4 font-bold">{m.displayName}</td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{m.email}</td>
                <td className="py-3 px-4">
                  <select
                    disabled={!canManage}
                    value={m.role}
                    onChange={(e) => void updateMember(m.id, { role: e.target.value as MemberRole })}
                    className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                  >
                    {(['OFFICE_ADMIN', 'LAWYER', 'ASSISTANT', 'VIEWER'] as MemberRole[]).map((r) => (
                      <option key={r} value={r} className="bg-white dark:bg-[#101827]">
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-4">
                  <span
                    className={
                      m.status === 'active'
                        ? 'text-emerald-600 font-semibold'
                        : 'text-red-600 font-semibold'
                    }
                  >
                    {m.status === 'active' ? 'Ativo' : 'Suspenso'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  {canManage && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateMember(m.id, {
                          status: m.status === 'active' ? 'suspended' : 'active',
                        })
                      }
                      className="font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
                    >
                      {m.status === 'active' ? 'Suspender acesso' : 'Reativar acesso'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Adicionar Usuário ao Escritório</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-500">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Nome completo *</label>
                <input
                  type="text"
                  required
                  value={form.displayName}
                  onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">E-mail *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Perfil de permissão</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as MemberRole })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                >
                  <option value="OFFICE_ADMIN">Admin do Escritório</option>
                  <option value="LAWYER">Advogado</option>
                  <option value="ASSISTANT">Assistente</option>
                  <option value="VIEWER">Visualizador (somente relatórios)</option>
                </select>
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
                  Cadastrar membro
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export const OfficeSettingsPage: React.FC = () => {
  const {
    activeOrg,
    consents,
    auditLogs,
    activeMemberRole,
    updateOrganization,
    recordConsent,
    updateConsent,
  } = useApp();

  const canManage = ['SUPER_ADMIN', 'AGENCY_ADMIN', 'OFFICE_ADMIN'].includes(activeMemberRole);

  const [orgForm, setOrgForm] = useState({
    name: activeOrg?.name || '',
    cnpj: activeOrg?.cnpj || '',
    oabSection: activeOrg?.oabSection || '',
    email: activeOrg?.email || '',
    phone: activeOrg?.phone || '',
    city: activeOrg?.city || '',
    state: activeOrg?.state || '',
  });

  const [lgpdForm, setLgpdForm] = useState({
    subjectName: '',
    subjectEmail: '',
    requestType: 'acesso' as LgpdRequestType,
    legalBasis: 'Atendimento a direito do titular (Art. 18 LGPD)',
    notes: '',
  });

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg) return;
    await updateOrganization(activeOrg.id, orgForm);
  };

  const handleSaveLgpd = async (e: React.FormEvent) => {
    e.preventDefault();
    await recordConsent({
      ...lgpdForm,
      status: 'registrado',
    });
    setLgpdForm({
      subjectName: '',
      subjectEmail: '',
      requestType: 'acesso',
      legalBasis: 'Atendimento a direito do titular (Art. 18 LGPD)',
      notes: '',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <Settings className="w-6 h-6 text-[#C6A15B]" />
          Configurações do Escritório, LGPD e Auditoria
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Gestão cadastral, registro de consentimentos, solicitações de titulares e trilha imutável de auditoria.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Office Data */}
        <form
          onSubmit={handleSaveOrg}
          className="lg:col-span-6 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-sm"
        >
          <h2 className="font-display text-base font-bold">Dados Institucionais do Escritório</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Nome do escritório</label>
            <input
              type="text"
              disabled={!canManage}
              value={orgForm.name}
              onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">CNPJ</label>
              <input
                type="text"
                disabled={!canManage}
                value={orgForm.cnpj}
                onChange={(e) => setOrgForm({ ...orgForm, cnpj: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Inscrição OAB</label>
              <input
                type="text"
                disabled={!canManage}
                value={orgForm.oabSection}
                onChange={(e) => setOrgForm({ ...orgForm, oabSection: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">E-mail institucional</label>
              <input
                type="email"
                disabled={!canManage}
                value={orgForm.email}
                onChange={(e) => setOrgForm({ ...orgForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Telefone</label>
              <input
                type="tel"
                disabled={!canManage}
                value={orgForm.phone}
                onChange={(e) => setOrgForm({ ...orgForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
          </div>
          {canManage && (
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-bold"
            >
              Salvar alterações
            </button>
          )}
        </form>

        {/* LGPD Data Subject Request Form */}
        <form
          onSubmit={handleSaveLgpd}
          className="lg:col-span-6 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-sm"
        >
          <h2 className="font-display text-base font-bold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Registrar Solicitação LGPD (Art. 18)
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Nome do titular *</label>
              <input
                type="text"
                required
                value={lgpdForm.subjectName}
                onChange={(e) => setLgpdForm({ ...lgpdForm, subjectName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tipo de solicitação</label>
              <select
                value={lgpdForm.requestType}
                onChange={(e) =>
                  setLgpdForm({ ...lgpdForm, requestType: e.target.value as LgpdRequestType })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
              >
                <option value="acesso">Acesso aos dados</option>
                <option value="correcao">Correção de dados</option>
                <option value="exclusao">Exclusão / Anonimização</option>
                <option value="consentimento">Registro de consentimento</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Base legal</label>
            <input
              type="text"
              required
              value={lgpdForm.legalBasis}
              onChange={(e) => setLgpdForm({ ...lgpdForm, legalBasis: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Detalhes / Política de retenção</label>
            <textarea
              rows={2}
              value={lgpdForm.notes}
              onChange={(e) => setLgpdForm({ ...lgpdForm, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold"
          >
            Registrar protocolo LGPD
          </button>
        </form>
      </div>

      {/* Consents Registry */}
      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold">
          Registros de Consentimento e Solicitações LGPD ({consents.length})
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
              <tr>
                <th className="py-2 pr-4">Titular</th>
                <th className="py-2 pr-4">Tipo</th>
                <th className="py-2 pr-4">Base Legal</th>
                <th className="py-2 pr-4">Data</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {consents.map((c) => (
                <tr key={c.id}>
                  <td className="py-2.5 pr-4 font-semibold">{c.subjectName}</td>
                  <td className="py-2.5 pr-4 capitalize">{c.requestType}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{c.legalBasis}</td>
                  <td className="py-2.5 pr-4 font-mono-tabular text-slate-500">
                    {formatDateBR(c.createdAt)}
                  </td>
                  <td className="py-2.5">
                    <select
                      disabled={!canManage}
                      value={c.status}
                      onChange={(e) =>
                        void updateConsent(c.id, {
                          status: e.target.value as 'registrado' | 'em_analise' | 'atendido',
                        })
                      }
                      className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                    >
                      <option value="registrado" className="bg-white dark:bg-[#101827]">Registrado</option>
                      <option value="em_analise" className="bg-white dark:bg-[#101827]">Em análise</option>
                      <option value="atendido" className="bg-white dark:bg-[#101827]">Atendido</option>
                    </select>
                  </td>
                </tr>
              ))}
              {consents.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Nenhum registro LGPD ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Immutable Audit Logs */}
      <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold flex items-center gap-2">
          <Lock className="w-4 h-4 text-[#C6A15B]" />
          Trilha Imutável de Auditoria ({auditLogs.length})
        </h2>
        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap justify-between gap-2">
              <div>
                <span className="font-mono-tabular font-semibold text-[#172C49] dark:text-[#E6C684]">
                  {log.action}
                </span>{' '}
                — {log.details}
              </div>
              <span className="text-slate-400 font-mono-tabular">
                {log.userEmail} · {formatDateBR(log.createdAt)}
              </span>
            </div>
          ))}
          {auditLogs.length === 0 && (
            <p className="py-8 text-center text-slate-500">
              As operações realizadas neste escritório aparecerão aqui automaticamente.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
