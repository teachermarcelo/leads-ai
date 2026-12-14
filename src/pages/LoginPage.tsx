import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandLogo } from '../components/BrandLogo';

export const LoginPage: React.FC = () => {
  const { user, signInWithGoogle, loginAdminPassword, adminSession } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'office' | 'admin'>('office');
  const [email, setEmail] = useState('marcellospropaganda@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleGoogleAccess = async () => {
    setBusy(true);
    setError(null);
    await signInWithGoogle();
    setBusy(false);
    navigate('/app');
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await loginAdminPassword(email, password);
    setBusy(false);
    if (!result.ok) {
      setError(result.error || 'Falha na autenticação administrativa.');
      return;
    }
    navigate('/admin');
  };

  return (
    <div className="min-h-screen bg-[#101827] text-white flex flex-col justify-between p-6">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2 text-xs text-slate-300 hover:text-white">
          <ArrowLeft className="w-4 h-4" />
          Voltar ao site institucional
        </Link>
        <BrandLogo variant="dark" size="sm" />
      </div>

      <div className="max-w-md w-full mx-auto my-10 bg-white text-[#101827] rounded-2xl p-8 shadow-2xl space-y-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight">Acessar plataforma</h1>
          <p className="text-sm text-slate-600">
            Selecione o ambiente do seu escritório ou a administração master.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100">
          <button
            type="button"
            onClick={() => {
              setMode('office');
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'office' ? 'bg-white text-[#101827] shadow-sm' : 'text-slate-600 hover:text-[#101827]'
            }`}
          >
            Painel do Escritório
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
              mode === 'admin' ? 'bg-white text-[#101827] shadow-sm' : 'text-slate-600 hover:text-[#101827]'
            }`}
          >
            Painel Master (/admin)
          </button>
        </div>

        {mode === 'office' ? (
          <div className="space-y-5">
            {user ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-3">
                <p className="text-sm font-medium text-emerald-950">
                  Conectado como <strong>{user.email}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/app')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#101827] text-white text-sm font-semibold hover:bg-[#172C49]"
                >
                  Entrar no Painel do Escritório
                </button>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  A autenticação dos escritórios utiliza <strong>Firebase Authentication</strong> com
                  isolamento rigoroso por organização (multi-tenant) e controle de acesso por perfil (RBAC).
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleAccess}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-[#101827] text-white text-sm font-semibold hover:bg-[#172C49] disabled:opacity-50 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#C6A15B]" />
                  {busy ? 'Autenticando...' : 'Entrar com Google (Firebase Auth)'}
                </button>
              </>
            )}
          </div>
        ) : (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            {adminSession.token ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                <p className="text-sm font-medium text-amber-950">
                  Sessão Master ativa para <strong>{adminSession.email}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#101827] text-white text-sm font-semibold"
                >
                  Abrir Painel Master
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    E-mail do Administrador Master
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#172C49]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Senha administrativa
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Digite a senha administrativa"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#172C49]"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#C6A15B] text-[#101827] text-sm font-bold hover:bg-[#d4b06b] disabled:opacity-50 transition-colors"
                >
                  <KeyRound className="w-4 h-4" />
                  {busy ? 'Validando credenciais...' : 'Entrar no Painel Master'}
                </button>

                <p className="text-[11px] text-slate-500 leading-relaxed flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                  Após entrar no Painel Master, você poderá redefinir a senha administrativa imediatamente
                  e conectar sua conta Google para sincronizar escritórios no Firebase.
                </p>
              </>
            )}
          </form>
        )}
      </div>

      <p className="text-center text-xs text-slate-400">
        JURÍDICO LEADS AI · Isolamento Multiempresa & Conformidade LGPD
      </p>
    </div>
  );
};
