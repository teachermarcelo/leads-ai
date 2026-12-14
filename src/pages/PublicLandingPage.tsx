import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { CheckCircle2, Scale, ShieldCheck } from 'lucide-react';
import { db } from '../lib/firebase';
import { LandingPage, PREVIDENCIARIO_CATEGORIES, TRABALHISTA_CATEGORIES } from '../types';

export const PublicLandingPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const [page, setPage] = useState<LandingPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    category: '',
    preferredChannel: 'WhatsApp',
    notes: '',
    consentAccepted: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'publicLandingPages', slug));
        if (!active) return;
        if (!snap.exists()) {
          setNotFound(true);
        } else {
          const data = snap.data() as LandingPage;
          setPage({ ...data, id: snap.id });
          const defaultCat =
            data.specialty === 'trabalhista'
              ? TRABALHISTA_CATEGORIES[0]
              : PREVIDENCIARIO_CATEGORIES[0];
          setForm((prev) => ({ ...prev, category: defaultCat }));
        }
      } catch {
        if (active) setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!page) return;
    if (!form.consentAccepted) {
      setErrorMsg('É obrigatório confirmar o aviso de privacidade (LGPD).');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const utmSource = searchParams.get('utm_source');
      const sourceLabel = utmSource
        ? `LP /lp/${page.slug} (${utmSource})`
        : `Landing Page: ${page.title}`;
      const leadId = `lead_lp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

      await setDoc(doc(db, 'organizations', page.orgId, 'leads', leadId), {
        orgId: page.orgId,
        fullName: form.fullName.trim().slice(0, 160),
        ...(form.phone ? { phone: form.phone.trim().slice(0, 40) } : {}),
        ...(form.email ? { email: form.email.trim().toLowerCase().slice(0, 200) } : {}),
        specialty: page.specialty,
        category: (form.category || 'Solicitação informativa').slice(0, 120),
        status: 'novo_contato',
        source: sourceLabel.slice(0, 120),
        preferredChannel: form.preferredChannel,
        ...(form.notes ? { notes: form.notes.trim().slice(0, 3000) } : {}),
        consentAccepted: true,
        createdBy: 'public_landing_page',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSent(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível enviar sua solicitação no momento.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] flex items-center justify-center p-6">
        <p className="text-sm text-slate-600">Carregando página informativa...</p>
      </div>
    );
  }

  if (notFound || !page) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-[#101827]">Página não publicada</h1>
          <p className="text-sm text-slate-600">
            Esta página informativa não existe ou foi despublicada pelo escritório responsável.
          </p>
          <Link
            to="/"
            className="inline-block px-4 py-2 rounded-lg bg-[#101827] text-white text-sm font-medium"
          >
            Voltar ao início
          </Link>
        </div>
      </div>
    );
  }

  const categories =
    page.specialty === 'trabalhista' ? TRABALHISTA_CATEGORIES : PREVIDENCIARIO_CATEGORIES;

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-[#101827]">
      <header className="bg-[#101827] text-white border-b border-white/10">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-[#C6A15B]" />
            <span className="font-display font-bold text-base">{page.officeName}</span>
          </div>
          <span className="text-xs text-slate-300">Conteúdo Informativo</span>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12 grid lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-6">
          <p className="text-xs font-semibold text-[#9A7835]">
            {page.specialty === 'previdenciario'
              ? 'Direito Previdenciário · Informativo'
              : page.specialty === 'trabalhista'
              ? 'Direito Trabalhista · Informativo'
              : 'Informativo Jurídico'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            {page.headline}
          </h1>
          {page.subheadline && (
            <p className="text-base text-slate-600 leading-relaxed">{page.subheadline}</p>
          )}

          {page.sections && page.sections.length > 0 && (
            <div className="space-y-4 pt-2">
              {page.sections.map((sec, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                  <h2 className="font-display text-base font-bold text-[#101827]">{sec.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{sec.content}</p>
                </div>
              ))}
            </div>
          )}

          <div className="p-4 rounded-xl bg-white border border-slate-200 text-xs text-slate-600 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#172C49] shrink-0 mt-0.5" />
            <span>
              Este material possui caráter exclusivamente informativo, em conformidade com o Código de
              Ética da OAB. Nenhuma informação aqui apresentada substitui a consulta individualizada
              com um advogado.
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          {sent ? (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="font-display text-lg font-bold text-[#101827]">Contato enviado</h2>
              <p className="text-sm text-slate-600">
                Suas informações foram registradas na triagem administrativa de{' '}
                <strong>{page.officeName}</strong>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-lg font-bold text-[#101827]">
                Solicitar atendimento informativo
              </h2>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nome completo *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Telefone / WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">E-mail</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assunto</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Canal preferido</label>
                <select
                  value={form.preferredChannel}
                  onChange={(e) => setForm({ ...form, preferredChannel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                >
                  <option value="WhatsApp">WhatsApp</option>
                  <option value="Telefone">Ligação telefônica</option>
                  <option value="E-mail">E-mail</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Resumo breve (opcional)
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Evite enviar documentos sensíveis nesta etapa inicial."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.consentAccepted}
                  onChange={(e) => setForm({ ...form, consentAccepted: e.target.checked })}
                  className="mt-0.5"
                />
                <span>{page.privacyNotice}</span>
              </label>

              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#101827] text-white text-sm font-semibold hover:bg-[#172C49] disabled:opacity-50"
              >
                {submitting ? 'Enviando...' : 'Enviar solicitação de contato'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
