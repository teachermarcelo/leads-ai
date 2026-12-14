import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Briefcase,
  Building2,
  Calendar,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  FileSearch,
  LayoutDashboard,
  Layers,
  LogOut,
  Megaphone,
  Menu,
  Moon,
  Plus,
  Radar,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { BrandLogo } from '../../components/BrandLogo';
import { PlanId, ROLE_LABELS } from '../../types';

const NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/rastreamento', label: 'Radar & Pedidos', icon: Radar },
  { to: '/app/triagem-master', label: 'Prompt Master 2.0', icon: FileSearch },
  { to: '/app/contatos', label: 'Contatos (CRM)', icon: Users },
  { to: '/app/previdenciario', label: 'Previdenciário', icon: ShieldCheck },
  { to: '/app/trabalhista', label: 'Trabalhista', icon: Briefcase },
  { to: '/app/campanhas', label: 'Campanhas', icon: Megaphone },
  { to: '/app/landing-pages', label: 'Landing Pages', icon: Layers },
  { to: '/app/relatorios', label: 'Relatórios', icon: BarChart3 },
  { to: '/app/ia', label: 'IA Jurídica', icon: Cpu },
  { to: '/app/tarefas', label: 'Agenda e Tarefas', icon: Calendar },
  { to: '/app/usuarios', label: 'Usuários', icon: UserCheck },
  { to: '/app/configuracoes', label: 'Configurações & LGPD', icon: Settings },
];

export const OfficeShell: React.FC = () => {
  const {
    authReady,
    user,
    isSuperAdmin,
    organizations,
    activeOrg,
    activeMemberRole,
    selectOrg,
    leads,
    tasks,
    publicInquiries,
    theme,
    toggleTheme,
    signInWithGoogle,
    signOutAll,
    createOrganization,
    seedDemoIsolationData,
  } = useApp();

  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [creatingOrg, setCreatingOrg] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [orgForm, setOrgForm] = useState({
    name: '',
    cnpj: '',
    oabSection: '',
    city: '',
    state: 'SP',
    planId: 'pro' as PlanId,
  });

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] dark:bg-[#0B111D] flex items-center justify-center">
        <p className="text-sm text-slate-600 dark:text-slate-300">Verificando sessão autenticada...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#101827] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white text-[#101827] rounded-2xl p-8 space-y-5 text-center shadow-2xl">
          <div className="flex justify-center">
            <BrandLogo variant="light" size="md" />
          </div>
          <h1 className="font-display text-xl font-bold">Autenticação necessária</h1>
          <p className="text-sm text-slate-600">
            Para acessar o ambiente isolado do seu escritório no Firebase, entre com sua conta Google.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-3 px-4 rounded-xl bg-[#101827] text-white text-sm font-semibold hover:bg-[#172C49]"
          >
            Entrar com Google (Firebase Auth)
          </button>
          <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
            <Link to="/" className="hover:text-[#101827]">Voltar ao site</Link>
            <Link to="/admin" className="text-[#9A7835] font-semibold hover:underline">Painel Master (/admin)</Link>
          </div>
        </div>
      </div>
    );
  }

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingOrg(true);
    try {
      await createOrganization(orgForm);
      setOrgForm({ name: '', cnpj: '', oabSection: '', city: '', state: 'SP', planId: 'pro' });
      setNewOrgOpen(false);
    } finally {
      setCreatingOrg(false);
    }
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      await seedDemoIsolationData();
    } finally {
      setSeeding(false);
    }
  };

  const pendingTasks = tasks.filter((t) => t.status === 'pendente');
  const newLeadsCount = leads.filter((l) => l.status === 'novo_contato').length;
  const newInquiriesCount = publicInquiries.filter((i) => i.status === 'novo').length;
  const searchMatches =
    searchTerm.trim().length >= 2
      ? leads
          .filter(
            (l) =>
              l.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
              l.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
              (l.phone || '').includes(searchTerm)
          )
          .slice(0, 6)
      : [];

  return (
    <div className="min-h-screen flex bg-[#F3F5F8] dark:bg-[#0B111D] text-[#101827] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-[#101827] text-white border-r border-white/10 shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <Link to="/app" className="overflow-hidden">
            <BrandLogo variant={collapsed ? 'icon' : 'dark'} size="sm" />
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
            aria-label="Recolher menu lateral"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-[#C6A15B] to-[#A6813E] text-[#101827] font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <Link
            to="/admin"
            title="Painel Master"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold text-[#E6C684] hover:bg-white/10 whitespace-nowrap"
          >
            <Shield className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Painel Master (/admin)</span>}
          </Link>
          <button
            type="button"
            onClick={() => signOutAll().then(() => navigate('/'))}
            title="Sair"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-white/10 whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Encerrar sessão</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-[#101827] text-white flex flex-col h-full shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
              <BrandLogo variant="dark" size="sm" />
              <button type="button" onClick={() => setMobileOpen(false)} className="p-1.5 text-slate-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-[#C6A15B] text-[#101827] font-semibold' : 'text-slate-300'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-white/10 space-y-1">
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-[#E6C684]"
              >
                <Shield className="w-4 h-4" />
                Painel Master (/admin)
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signOutAll().then(() => navigate('/'));
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-400"
              >
                <LogOut className="w-4 h-4" />
                Encerrar sessão
              </button>
            </div>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Header */}
        <header className="h-16 bg-[#101827] text-white border-b border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-white/10"
              aria-label="Abrir navegação"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Organization Switcher */}
            {organizations.length > 0 && (
              <div className="flex items-center gap-2 bg-[#172C49] border border-white/15 rounded-lg px-3 py-1.5 max-w-[280px]">
                <Building2 className="w-4 h-4 text-[#C6A15B] shrink-0" />
                <select
                  aria-label="Selecionar escritório"
                  value={activeOrg?.id || ''}
                  onChange={(e) => selectOrg(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-medium text-white focus:outline-none truncate pr-1"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id} className="bg-[#101827] text-white">
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => setNewOrgOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs text-slate-200 hover:bg-white/10 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Novo Escritório
            </button>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search */}
            <div className="relative hidden md:block w-60">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Pesquisar contatos..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#172C49] border border-white/10 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#C6A15B]"
              />
              {searchMatches.length > 0 && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#101827] text-[#101827] dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl py-2 z-50">
                  <p className="px-3 py-1 text-[11px] font-semibold text-slate-500">
                    Contatos encontrados ({searchMatches.length})
                  </p>
                  {searchMatches.map((lead) => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        navigate('/app/contatos');
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold truncate">{lead.fullName}</span>
                      <span className="text-slate-500 ml-2 shrink-0">{lead.specialty}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Alternar tema claro e escuro"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
                aria-label="Notificações"
              >
                <Bell className="w-4 h-4" />
                {pendingTasks.length + newLeadsCount + newInquiriesCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                    {Math.min(99, pendingTasks.length + newLeadsCount + newInquiriesCount)}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#101827] text-[#101827] dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Notificações Operacionais</span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                    >
                      Fechar
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/app/rastreamento');
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <p className="font-semibold">{newInquiriesCount} pedido(s) no Tira-Dúvidas</p>
                      <p className="text-slate-500 dark:text-slate-400">Aguardando envio para o CRM e retorno no WhatsApp.</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/app/contatos');
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <p className="font-semibold">{newLeadsCount} contato(s) em "Novo contato"</p>
                      <p className="text-slate-500 dark:text-slate-400">Aguardando primeira triagem administrativa.</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/app/tarefas');
                      }}
                      className="w-full text-left p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <p className="font-semibold">{pendingTasks.length} tarefa(s) pendente(s)</p>
                      <p className="text-slate-500 dark:text-slate-400">Consulte prazos e agendamentos na agenda.</p>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 pl-2 border-l border-white/10">
              <div className="w-8 h-8 rounded-full bg-[#C6A15B] text-[#101827] font-display font-bold text-xs flex items-center justify-center shrink-0">
                {(user.displayName || user.email || 'U').slice(0, 2).toUpperCase()}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-xs font-semibold text-white truncate max-w-[140px]">
                  {user.displayName || user.email}
                </p>
                <p className="text-[11px] text-[#E6C684]">
                  {isSuperAdmin ? 'Super Admin' : ROLE_LABELS[activeMemberRole]}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {!activeOrg ? (
            <div className="max-w-2xl mx-auto mt-10 bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-6">
              <div className="space-y-2">
                <h1 className="font-display text-2xl font-bold">Configure seu primeiro escritório</h1>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  Cada escritório possui isolamento completo de dados (multi-tenant) no Firestore.
                  Crie um escritório real abaixo ou inicialize dois escritórios de demonstração para
                  testar o isolamento multiempresa.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setNewOrgOpen(true)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#101827] dark:bg-[#C6A15B] text-white dark:text-[#101827] text-sm font-semibold hover:opacity-90"
                >
                  <Plus className="w-4 h-4" />
                  Cadastrar Escritório
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedDemo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50"
                >
                  <Database className="w-4 h-4 text-[#C6A15B]" />
                  {seeding ? 'Criando ambientes...' : 'Inicializar 2 Escritórios de Teste (Isolamento)'}
                </button>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>

      {/* New Organization Modal */}
      {newOrgOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Cadastrar novo escritório</h2>
              <button
                type="button"
                onClick={() => setNewOrgOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateOrg} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Nome do escritório *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={orgForm.name}
                  onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                  placeholder="Ex.: Silva & Oliveira Advocacia"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">CNPJ</label>
                  <input
                    type="text"
                    value={orgForm.cnpj}
                    onChange={(e) => setOrgForm({ ...orgForm, cnpj: e.target.value })}
                    placeholder="00.000.000/0001-00"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Registro OAB</label>
                  <input
                    type="text"
                    value={orgForm.oabSection}
                    onChange={(e) => setOrgForm({ ...orgForm, oabSection: e.target.value })}
                    placeholder="OAB/SP 00.000"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Cidade</label>
                  <input
                    type="text"
                    value={orgForm.city}
                    onChange={(e) => setOrgForm({ ...orgForm, city: e.target.value })}
                    placeholder="São Paulo"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">UF</label>
                  <input
                    type="text"
                    maxLength={2}
                    value={orgForm.state}
                    onChange={(e) => setOrgForm({ ...orgForm, state: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Plano SaaS</label>
                <select
                  value={orgForm.planId}
                  onChange={(e) => setOrgForm({ ...orgForm, planId: e.target.value as PlanId })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#172C49] text-sm"
                >
                  <option value="starter">STARTER — R$ 49,90/mês</option>
                  <option value="pro">PRO — R$ 99,90/mês</option>
                  <option value="business">BUSINESS — R$ 199,90/mês</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNewOrgOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creatingOrg}
                  className="px-5 py-2 rounded-lg bg-[#C6A15B] text-[#101827] text-sm font-bold disabled:opacity-50"
                >
                  {creatingOrg ? 'Salvando...' : 'Criar Escritório'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
