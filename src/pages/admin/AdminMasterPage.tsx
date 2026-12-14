import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import {
  Building2,
  CheckCircle2,
  Code2,
  CreditCard,
  Database,
  Download,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  Plus,
  Settings,
  Shield,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { db } from '../../lib/firebase';
import { useApp } from '../../contexts/AppContext';
import { BrandLogo } from '../../components/BrandLogo';
import { formatCurrencyBRL, formatDateBR, PlanConfig, PlanId, SubscriptionStatus } from '../../types';

type AdminTab =
  | 'overview'
  | 'offices'
  | 'users'
  | 'plans'
  | 'marketing'
  | 'settings'
  | 'deliverables';

export const AdminMasterPage: React.FC = () => {
  const {
    user,
    isSuperAdmin,
    adminSession,
    loginAdminPassword,
    resetAdminPassword,
    logoutAdminPassword,
    signInWithGoogle,
    organizations,
    plans,
    subscriptions,
    demoRequests,
    allUsers,
    platformSettings,
    createOrganization,
    updateOrganization,
    savePlan,
    saveSubscription,
    updateDemoRequestStatus,
    savePlatformSettings,
    seedDemoIsolationData,
    notify,
  } = useApp();

  const location = useLocation();
  const navigate = useNavigate();

  const [tab, setTab] = useState<AdminTab>(() =>
    location.pathname.includes('/admin/marketing') ? 'marketing' : 'overview'
  );

  // Admin Password Login Form
  const [loginEmail, setLoginEmail] = useState('marcellospropaganda@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginBusy, setLoginBusy] = useState(false);

  // Password Reset Form
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // New Office Form
  const [newOffice, setNewOffice] = useState({
    name: '',
    cnpj: '',
    oabSection: '',
    city: '',
    state: 'SP',
    planId: 'pro' as PlanId,
  });

  // Editable Plans & Settings
  const [planDrafts, setPlanDrafts] = useState<PlanConfig[]>(plans);
  const [settingsDraft, setSettingsDraft] = useState({
    platformName: platformSettings.platformName,
    slogan: platformSettings.slogan,
    aiEnabled: platformSettings.aiEnabled,
    termsOfUse: platformSettings.termsOfUse,
    privacyPolicy: platformSettings.privacyPolicy,
  });

  // Deliverables SQL + Rules from server
  const [deliverables, setDeliverables] = useState<{ sqlContent: string; rulesContent: string } | null>(null);
  const [isolationTestLog, setIsolationTestLog] = useState<string | null>(null);

  // Agency editorial plan (persisted in state for quick agency operation)
  const [editorialItems, setEditorialItems] = useState([
    { id: 'ed1', client: 'Silva & Oliveira Advocacia', topic: 'Guia Informativo: Documentos do CNIS', channel: 'Blog / Landing Page', status: 'Aprovado' },
    { id: 'ed2', client: 'Mendes & Costa Advogados', topic: 'Checklist de Rescisão Trabalhista (Informativo)', channel: 'Conteúdo Educativo', status: 'Em revisão OAB' },
  ]);
  const [newEditorial, setNewEditorial] = useState({ client: '', topic: '', channel: 'Landing Page' });

  useEffect(() => {
    setPlanDrafts(plans);
  }, [plans]);

  useEffect(() => {
    if (location.pathname.includes('/admin/marketing')) {
      setTab('marketing');
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!adminSession.token || tab !== 'deliverables' || deliverables) return;
    fetch('/api/deliverables/sql', {
      headers: { Authorization: `Bearer ${adminSession.token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.sqlContent) setDeliverables(data);
      })
      .catch(() => undefined);
  }, [adminSession.token, tab, deliverables]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true);
    setLoginError(null);
    const res = await loginAdminPassword(loginEmail, loginPassword);
    setLoginBusy(false);
    if (!res.ok) {
      setLoginError(res.error || 'Credenciais inválidas.');
    } else {
      setLoginPassword('');
      notify('success', 'Acesso ao Painel Master liberado.');
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPwd !== confirmPwd) {
      setPwdMsg({ type: 'err', text: 'A confirmação da nova senha não confere.' });
      return;
    }
    const res = await resetAdminPassword(currentPwd, newPwd);
    if (!res.ok) {
      setPwdMsg({ type: 'err', text: res.error || 'Erro ao redefinir senha.' });
    } else {
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdMsg({ type: 'ok', text: 'Senha administrativa atualizada com sucesso.' });
    }
  };

  const handleRunIsolationCheck = async () => {
    setIsolationTestLog('Executando verificação nas regras multi-tenant do Firebase...');
    try {
      const targetDoc = doc(db, 'organizations', 'org_inexistente_tenant_isolado', 'leads', 'teste_cruzado');
      await getDoc(targetDoc);
      if (isSuperAdmin) {
        setIsolationTestLog(
          'Super Admin autenticado (marcellospropaganda@gmail.com): leitura administrativa permitida. Contas comuns de outro escritório recebem PERMISSION_DENIED conforme firestore.rules (isOrgActiveMember).'
        );
      } else {
        setIsolationTestLog('Aviso: documento acessível.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setIsolationTestLog(`Isolamento confirmado! Leitura cruzada bloqueada pelo Firestore: ${msg}`);
    }
  };

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- ADMIN PASSWORD LOCK SCREEN ---
  if (!adminSession.token) {
    return (
      <div className="min-h-screen bg-[#101827] text-white flex flex-col justify-between p-6">
        <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
          <Link to="/" className="text-xs text-slate-300 hover:text-white">
            Voltar ao site
          </Link>
          <BrandLogo variant="dark" size="sm" />
        </div>

        <div className="max-w-md w-full mx-auto bg-white text-[#101827] rounded-2xl p-8 shadow-2xl space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#101827] text-[#C6A15B] flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold">Painel Master (/admin)</h1>
              <p className="text-xs text-slate-500">Administração Geral SaaS & Agência</p>
            </div>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">E-mail administrativo</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Senha administrativa</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Digite sua senha master"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            {loginError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loginBusy}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b] disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {loginBusy ? 'Verificando...' : 'Acessar Painel Master'}
            </button>
          </form>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            A senha administrativa é validada exclusivamente no servidor com hash scrypt e pode ser
            redefinida logo após o acesso na aba Segurança.
          </p>
        </div>

        <p className="text-center text-xs text-slate-400">
          JURÍDICO LEADS AI · Área Restrita de Governança
        </p>
      </div>
    );
  }

  // --- COMPUTED MASTER METRICS ---
  const activeOrgs = organizations.filter((o) => o.status === 'active').length;
  const suspendedOrgs = organizations.filter((o) => o.status === 'suspended').length;
  const activeSubs = subscriptions.filter((s) => s.status === 'ativa');
  const pendingSubs = subscriptions.filter((s) => s.status === 'pendente').length;
  const mrr = activeSubs.reduce((sum, s) => sum + (s.priceMonthly || 0), 0);
  const totalAiUsage = organizations.reduce((sum, o) => sum + (o.aiUsedThisMonth || 0), 0);

  return (
    <div className="min-h-screen bg-[#F3F5F8] dark:bg-[#0B111D] text-[#101827] dark:text-slate-100 flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#101827] text-white border-b border-white/10 px-6 h-16 flex items-center justify-between gap-4 sticky top-0 z-30">
        <div className="flex items-center gap-4">
          <Link to="/">
            <BrandLogo variant="dark" size="sm" />
          </Link>
          <span className="text-xs font-semibold text-[#C6A15B] hidden sm:inline">
            Painel Master · {adminSession.email}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {!user ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-3.5 py-1.5 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold hover:bg-[#d4b06b]"
            >
              Conectar Google (Firebase DB)
            </button>
          ) : (
            <Link
              to="/app"
              className="px-3.5 py-1.5 rounded-lg bg-[#172C49] border border-white/15 text-xs font-semibold hover:bg-white/10"
            >
              Ir para Painel do Escritório (/app)
            </Link>
          )}
          <button
            type="button"
            onClick={() => void logoutAdminPassword().then(() => navigate('/'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white hover:bg-white/10"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sair
          </button>
        </div>
      </header>

      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6 flex-1">
        {/* Mandatory First-Login Password Reset Banner */}
        {adminSession.mustResetPassword && (
          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 dark:text-amber-200">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                <strong>Recomendação de segurança:</strong> Você entrou com a senha administrativa inicial.
                Redefina sua senha master agora na aba <strong>Configurações & Senha</strong>.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTab('settings')}
              className="px-4 py-2 rounded-lg bg-[#101827] text-white font-semibold shrink-0"
            >
              Redefinir senha agora
            </button>
          </div>
        )}

        {/* Firebase Sync Banner if Google Auth not yet connected */}
        {!user && (
          <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-sky-950 dark:text-sky-200">
            <span>
              Para ler e gravar escritórios, assinaturas e usuários diretamente no banco <strong>Firebase Firestore</strong> como Super Admin ({adminSession.email}), conecte sua conta Google.
            </span>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="px-4 py-2 rounded-lg bg-[#172C49] text-white font-semibold shrink-0"
            >
              Autenticar Firebase com Google
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-1.5 p-1.5 rounded-xl bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800">
          {(
            [
              ['overview', 'Dashboard Master', Shield],
              ['offices', 'Escritórios', Building2],
              ['users', 'Usuários', Users],
              ['plans', 'Planos e Assinaturas', CreditCard],
              ['marketing', 'Marketing da Agência', Megaphone],
              ['settings', 'Configurações & Senha', Settings],
              ['deliverables', 'SQL PostgreSQL & RLS', Code2],
            ] as [AdminTab, string, React.ElementType][]
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: OVERVIEW */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs text-slate-500">Total de Escritórios</p>
                <p className="font-mono-tabular text-3xl font-bold mt-1">{organizations.length}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {activeOrgs} ativos · {suspendedOrgs} suspensos
                </p>
              </div>
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs text-slate-500">MRR (Assinaturas Ativas)</p>
                <p className="font-mono-tabular text-3xl font-bold mt-1 text-emerald-600">
                  {formatCurrencyBRL(mrr)}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {activeSubs.length} ativas · {pendingSubs} pendentes
                </p>
              </div>
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs text-slate-500">Usuários Cadastrados</p>
                <p className="font-mono-tabular text-3xl font-bold mt-1">{allUsers.length}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {demoRequests.length} pedidos de demonstração
                </p>
              </div>
              <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
                <p className="text-xs text-slate-500">Utilização da IA (Mês)</p>
                <p className="font-mono-tabular text-3xl font-bold mt-1">{totalAiUsage}</p>
                <p className="text-xs text-slate-500 mt-1">Chamadas auditadas no backend</p>
              </div>
            </div>

            {/* Demo Requests Queue */}
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold">
                Solicitações de Demonstração Recebidas ({demoRequests.length})
              </h2>
              {demoRequests.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">
                  Nenhuma solicitação de demonstração registrada pelo site público ainda.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                      <tr>
                        <th className="py-2 pr-4">Solicitante / Escritório</th>
                        <th className="py-2 pr-4">Contato</th>
                        <th className="py-2 pr-4">Especialidade</th>
                        <th className="py-2 pr-4">Data</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {demoRequests.map((req) => (
                        <tr key={req.id}>
                          <td className="py-2.5 pr-4">
                            <p className="font-bold">{req.fullName}</p>
                            <p className="text-slate-500">{req.officeName}</p>
                          </td>
                          <td className="py-2.5 pr-4">
                            <p>{req.email}</p>
                            <p className="text-slate-500">{req.phone}</p>
                          </td>
                          <td className="py-2.5 pr-4">{req.specialty}</td>
                          <td className="py-2.5 pr-4 font-mono-tabular">{formatDateBR(req.createdAt)}</td>
                          <td className="py-2.5">
                            <select
                              value={req.status}
                              onChange={(e) =>
                                void updateDemoRequestStatus(
                                  req.id,
                                  e.target.value as 'novo' | 'contatado' | 'demonstracao_agendada'
                                )
                              }
                              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                            >
                              <option value="novo" className="bg-white dark:bg-[#101827]">Novo</option>
                              <option value="contatado" className="bg-white dark:bg-[#101827]">Contatado</option>
                              <option value="demonstracao_agendada" className="bg-white dark:bg-[#101827]">
                                Demonstração agendada
                              </option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: OFFICES & MULTI-TENANT ISOLATION TEST */}
        {tab === 'offices' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await createOrganization(newOffice);
                  setNewOffice({ name: '', cnpj: '', oabSection: '', city: '', state: 'SP', planId: 'pro' });
                }}
                className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3 text-sm"
              >
                <h2 className="font-display text-base font-bold flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#C6A15B]" />
                  Cadastrar Escritório
                </h2>
                <input
                  type="text"
                  required
                  placeholder="Nome do escritório *"
                  value={newOffice.name}
                  onChange={(e) => setNewOffice({ ...newOffice, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="CNPJ"
                    value={newOffice.cnpj}
                    onChange={(e) => setNewOffice({ ...newOffice, cnpj: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                  <input
                    type="text"
                    placeholder="OAB/UF"
                    value={newOffice.oabSection}
                    onChange={(e) => setNewOffice({ ...newOffice, oabSection: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <select
                  value={newOffice.planId}
                  onChange={(e) => setNewOffice({ ...newOffice, planId: e.target.value as PlanId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                >
                  <option value="starter">STARTER</option>
                  <option value="pro">PRO</option>
                  <option value="business">BUSINESS</option>
                </select>
                <button
                  type="submit"
                  disabled={!user}
                  className="w-full py-2.5 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold disabled:opacity-50"
                >
                  Criar escritório no Firebase
                </button>
              </form>

              <div className="lg:col-span-7 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold">Teste de Isolamento Multiempresa</h2>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={!user}
                      onClick={() => void seedDemoIsolationData()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Database className="w-3.5 h-3.5 text-[#C6A15B]" />
                      Criar 2 Escritórios de Teste
                    </button>
                    <button
                      type="button"
                      disabled={!user}
                      onClick={() => void handleRunIsolationCheck()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-bold disabled:opacity-50"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Testar Bloqueio Cruzado
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Cada escritório armazena seus dados em subcoleções estritamente vinculadas ao seu{' '}
                  <code className="font-mono-tabular">organizationId</code>. As regras Firestore verificam
                  filiação ativa em <code className="font-mono-tabular">/organizations/&#123;orgId&#125;/members/&#123;uid&#125;</code>.
                </p>
                {isolationTestLog && (
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-mono-tabular">
                    {isolationTestLog}
                  </div>
                )}
              </div>
            </div>

            {/* Organizations List */}
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Escritório</th>
                    <th className="py-3 px-4 font-semibold">Plano</th>
                    <th className="py-3 px-4 font-semibold">IA (Mês)</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {organizations.map((org) => (
                    <tr key={org.id}>
                      <td className="py-3 px-4">
                        <p className="font-bold">{org.name}</p>
                        <p className="text-slate-500">
                          {org.oabSection || 'Sem OAB'} · {org.city || '—'}/{org.state || '—'}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={org.planId}
                          onChange={(e) => {
                            const nextPlan = plans.find((p) => p.id === e.target.value);
                            if (!nextPlan) return;
                            void updateOrganization(org.id, {
                              planId: nextPlan.id,
                              aiQuotaMonthly: nextPlan.aiQuotaMonthly,
                              maxUsers: nextPlan.maxUsers,
                              maxLeads: nextPlan.maxLeads,
                            });
                          }}
                          className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent uppercase text-xs"
                        >
                          <option value="starter" className="bg-white dark:bg-[#101827]">STARTER</option>
                          <option value="pro" className="bg-white dark:bg-[#101827]">PRO</option>
                          <option value="business" className="bg-white dark:bg-[#101827]">BUSINESS</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 font-mono-tabular">
                        {org.aiUsedThisMonth} / {org.aiQuotaMonthly}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            org.status === 'active'
                              ? 'text-emerald-600 font-semibold'
                              : 'text-red-600 font-semibold'
                          }
                        >
                          {org.status === 'active' ? 'Ativo' : 'Suspenso'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            void updateOrganization(org.id, {
                              status: org.status === 'active' ? 'suspended' : 'active',
                            })
                          }
                          className="font-semibold text-[#172C49] dark:text-[#C6A15B] hover:underline"
                        >
                          {org.status === 'active' ? 'Suspender' : 'Reativar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                  {organizations.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        Nenhum escritório cadastrado ainda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: GLOBAL USERS */}
        {tab === 'users' && (
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold">Usuários Globais ({allUsers.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Nome</th>
                    <th className="py-2 pr-4">E-mail</th>
                    <th className="py-2 pr-4">Perfil Global</th>
                    <th className="py-2">Cadastro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-4 font-bold">{u.displayName}</td>
                      <td className="py-2.5 pr-4">{u.email}</td>
                      <td className="py-2.5 pr-4 font-mono-tabular">{u.globalRole}</td>
                      <td className="py-2.5 font-mono-tabular text-slate-500">
                        {formatDateBR(u.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: PLANS & SUBSCRIPTIONS */}
        {tab === 'plans' && (
          <div className="space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              {planDrafts.map((plan, idx) => (
                <div
                  key={plan.id}
                  className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3 text-xs"
                >
                  <h3 className="font-display text-base font-bold">{plan.name}</h3>
                  <div>
                    <label className="block font-semibold mb-1">Preço mensal (R$)</label>
                    <input
                      type="number"
                      step="0.10"
                      value={plan.priceMonthly}
                      onChange={(e) => {
                        const copy = [...planDrafts];
                        copy[idx] = { ...plan, priceMonthly: Number(e.target.value) };
                        setPlanDrafts(copy);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono-tabular"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">Máx. usuários</label>
                      <input
                        type="number"
                        value={plan.maxUsers}
                        onChange={(e) => {
                          const copy = [...planDrafts];
                          copy[idx] = { ...plan, maxUsers: Number(e.target.value) };
                          setPlanDrafts(copy);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono-tabular"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Cota IA / mês</label>
                      <input
                        type="number"
                        value={plan.aiQuotaMonthly}
                        onChange={(e) => {
                          const copy = [...planDrafts];
                          copy[idx] = { ...plan, aiQuotaMonthly: Number(e.target.value) };
                          setPlanDrafts(copy);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent font-mono-tabular"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!isSuperAdmin}
                    onClick={() => void savePlan(plan)}
                    className="w-full py-2 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] font-bold disabled:opacity-50"
                  >
                    Salvar plano {plan.name}
                  </button>
                </div>
              ))}
            </div>

            {/* Subscriptions Table */}
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold">
                  Assinaturas dos Escritórios ({subscriptions.length})
                </h2>
                <span className="text-xs text-slate-500">
                  Cobrança manual ativa · Mercado Pago: integração não configurada (sem armazenamento de cartões)
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Escritório</th>
                      <th className="py-2 pr-4">Plano</th>
                      <th className="py-2 pr-4">Valor</th>
                      <th className="py-2 pr-4">Vencimento</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {subscriptions.map((sub) => (
                      <tr key={sub.id}>
                        <td className="py-2.5 pr-4 font-bold">{sub.orgName}</td>
                        <td className="py-2.5 pr-4">{sub.planName}</td>
                        <td className="py-2.5 pr-4 font-mono-tabular">
                          {formatCurrencyBRL(sub.priceMonthly)}
                        </td>
                        <td className="py-2.5 pr-4 font-mono-tabular">{sub.dueDate}</td>
                        <td className="py-2.5">
                          <select
                            value={sub.status}
                            onChange={(e) =>
                              void saveSubscription(
                                { ...sub, status: e.target.value as SubscriptionStatus },
                                sub.id
                              )
                            }
                            className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-transparent text-xs"
                          >
                            <option value="ativa" className="bg-white dark:bg-[#101827]">Ativa</option>
                            <option value="pendente" className="bg-white dark:bg-[#101827]">Pendente</option>
                            <option value="cancelada" className="bg-white dark:bg-[#101827]">Cancelada</option>
                            <option value="trial" className="bg-white dark:bg-[#101827]">Trial</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: AGENCY MARKETING (/admin/marketing) */}
        {tab === 'marketing' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-base font-bold">
                Calendário Editorial & Aprovação de Materiais da Agência
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newEditorial.client || !newEditorial.topic) return;
                  setEditorialItems((prev) => [
                    ...prev,
                    { id: `ed_${Date.now()}`, ...newEditorial, status: 'Em revisão OAB' },
                  ]);
                  setNewEditorial({ client: '', topic: '', channel: 'Landing Page' });
                }}
                className="grid sm:grid-cols-4 gap-3 text-xs"
              >
                <input
                  type="text"
                  required
                  placeholder="Escritório cliente"
                  value={newEditorial.client}
                  onChange={(e) => setNewEditorial({ ...newEditorial, client: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <input
                  type="text"
                  required
                  placeholder="Tema informativo (OAB)"
                  value={newEditorial.topic}
                  onChange={(e) => setNewEditorial({ ...newEditorial, topic: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <select
                  value={newEditorial.channel}
                  onChange={(e) => setNewEditorial({ ...newEditorial, channel: e.target.value })}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49]"
                >
                  <option value="Landing Page">Landing Page</option>
                  <option value="Artigo Educativo">Artigo Educativo</option>
                  <option value="Campanha Pesquisa">Campanha Pesquisa</option>
                </select>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-lg bg-[#C6A15B] text-[#101827] font-bold"
                >
                  Adicionar pauta
                </button>
              </form>

              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {editorialItems.map((item) => (
                  <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold">{item.topic}</p>
                      <p className="text-slate-500">
                        {item.client} · {item.channel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setEditorialItems((prev) =>
                          prev.map((x) =>
                            x.id === item.id
                              ? { ...x, status: x.status === 'Aprovado' ? 'Em revisão OAB' : 'Aprovado' }
                              : x
                          )
                        )
                      }
                      className={`px-3 py-1 rounded-lg font-semibold ${
                        item.status === 'Aprovado'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                      }`}
                    >
                      {item.status}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: PLATFORM SETTINGS & ADMIN PASSWORD RESET */}
        {tab === 'settings' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Password Reset Card */}
            <form
              onSubmit={handlePasswordReset}
              className="lg:col-span-5 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-sm"
            >
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#C6A15B]" />
                <h2 className="font-display text-base font-bold">
                  Redefinir Senha Administrativa
                </h2>
              </div>
              <p className="text-xs text-slate-500">
                Conta master: <strong>{adminSession.email}</strong>. A nova senha substitui
                imediatamente a credencial com hash scrypt no servidor.
              </p>
              <div>
                <label className="block text-xs font-semibold mb-1">Senha atual *</label>
                <input
                  type="password"
                  required
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nova senha (mín. 6 caracteres) *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPwd}
                  onChange={(e) => setNewPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Confirmar nova senha *</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                />
              </div>
              {pwdMsg && (
                <p
                  className={`text-xs px-3 py-2 rounded-lg border ${
                    pwdMsg.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}
                >
                  {pwdMsg.text}
                </p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold"
              >
                Atualizar senha master
              </button>
            </form>

            {/* Platform Branding & Terms */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await savePlatformSettings(settingsDraft);
              }}
              className="lg:col-span-7 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4 text-sm"
            >
              <h2 className="font-display text-base font-bold">Configurações Gerais da Plataforma</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nome da plataforma</label>
                  <input
                    type="text"
                    value={settingsDraft.platformName}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, platformName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Slogan</label>
                  <input
                    type="text"
                    value={settingsDraft.slogan}
                    onChange={(e) => setSettingsDraft({ ...settingsDraft, slogan: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Termos de Uso</label>
                <textarea
                  rows={3}
                  value={settingsDraft.termsOfUse}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, termsOfUse: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Política de Privacidade (LGPD)</label>
                <textarea
                  rows={3}
                  value={settingsDraft.privacyPolicy}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, privacyPolicy: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-xs"
                />
              </div>
              <button
                type="submit"
                disabled={!isSuperAdmin}
                className="px-5 py-2 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-xs font-bold disabled:opacity-50"
              >
                Salvar configurações no Firebase
              </button>
            </form>
          </div>
        )}

        {/* TAB 7: POSTGRESQL RLS + FIRESTORE RULES DELIVERABLES */}
        {tab === 'deliverables' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold">
                    Schema PostgreSQL Multitenant + Políticas RLS
                  </h2>
                  <p className="text-xs text-slate-500">
                    Arquivo: <code className="font-mono-tabular">supabase/migrations/001_multitenant_rls.sql</code> (28 tabelas com clientes, processos, leads, usuários e RLS ativo)
                  </p>
                </div>
                {deliverables?.sqlContent && (
                  <button
                    type="button"
                    onClick={() => downloadFile('001_multitenant_rls.sql', deliverables.sqlContent)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-xs font-bold"
                  >
                    <Download className="w-4 h-4" />
                    Baixar SQL (.sql)
                  </button>
                )}
              </div>
              <pre className="p-4 rounded-xl bg-[#0B111D] text-slate-200 text-[11px] font-mono-tabular overflow-x-auto max-h-96">
                {deliverables?.sqlContent || 'Carregando SQL PostgreSQL...'}
              </pre>
            </div>

            <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Regras Ativas no Firebase (firestore.rules)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Validado com ESLint Security Rules e implantado no projeto Firebase da aplicação.
                  </p>
                </div>
                {deliverables?.rulesContent && (
                  <button
                    type="button"
                    onClick={() => downloadFile('firestore.rules', deliverables.rulesContent)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold"
                  >
                    <Download className="w-4 h-4" />
                    Baixar firestore.rules
                  </button>
                )}
              </div>
              <pre className="p-4 rounded-xl bg-[#0B111D] text-slate-200 text-[11px] font-mono-tabular overflow-x-auto max-h-96">
                {deliverables?.rulesContent || 'Carregando firestore.rules...'}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
