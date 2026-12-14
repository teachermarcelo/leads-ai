import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, getDoc, increment, updateDoc } from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowRight,
  HelpCircle,
  Loader2,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { BrandLogo } from '../components/BrandLogo';
import type { TrackedLink } from '../types';

export const TrackedWhatsappRedirect: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const [linkData, setLinkData] = useState<TrackedLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAndTrack() {
      if (!code) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      try {
        const ref = doc(db, 'publicTrackedLinks', code);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          if (active) {
            setNotFound(true);
            setLoading(false);
          }
          return;
        }
        const data = { ...snap.data(), id: snap.id } as TrackedLink;
        if (!data.active) {
          if (active) {
            setNotFound(true);
            setLoading(false);
          }
          return;
        }
        if (active) {
          setLinkData(data);
          setLoading(false);
        }
        // Increment legal click counter once per visit (non-blocking)
        const trackKey = `jl_tracked_click_${code}`;
        if (!window.sessionStorage.getItem(trackKey)) {
          window.sessionStorage.setItem(trackKey, '1');
          await updateDoc(ref, { clicksCount: increment(1) }).catch(() => undefined);
          if (data.orgId) {
            await updateDoc(doc(db, 'organizations', data.orgId, 'trackedLinks', code), {
              clicksCount: increment(1),
            }).catch(() => undefined);
          }
        }
      } catch {
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
      }
    }
    void loadAndTrack();
    return () => {
      active = false;
    };
  }, [code]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#101827] text-white flex flex-col items-center justify-center p-6 gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#C6A15B]" />
        <p className="text-sm text-slate-300">Validando canal oficial de atendimento...</p>
      </div>
    );
  }

  if (notFound || !linkData) {
    return (
      <div className="min-h-screen bg-[#F3F5F8] dark:bg-[#0B1220] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-[#101827] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-xl font-bold text-[#101827] dark:text-white">
            Link de atendimento indisponível
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Este link rastreado foi pausado ou não existe. Você ainda pode tirar suas dúvidas
            gratuitamente na nossa Central Educativa.
          </p>
          <Link
            to="/tira-duvidas"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#101827] text-white text-sm font-semibold"
          >
            Ir para o Tira-Dúvidas Jurídico
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const safeDigits = linkData.whatsappPhone.replace(/\D/g, '');
  const waHref = `https://wa.me/${safeDigits}?text=${encodeURIComponent(linkData.prefilledMessage)}`;
  const tiraDuvidasHref = `/tira-duvidas?org=${encodeURIComponent(linkData.orgId)}&cidade=${encodeURIComponent(
    linkData.city
  )}&uf=${encodeURIComponent(linkData.state)}&area=${encodeURIComponent(
    linkData.legalArea
  )}&assunto=${encodeURIComponent(linkData.topic)}&ref=${encodeURIComponent(linkData.code)}`;

  return (
    <div className="min-h-screen bg-[#101827] text-white flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full bg-[#172C49]/80 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo variant="dark" size="sm" />
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C6A15B]">
            <MapPin className="w-3.5 h-3.5" />
            {linkData.city}/{linkData.state}
          </span>
        </div>

        <div className="space-y-2 border-t border-white/10 pt-5">
          <p className="text-xs uppercase tracking-wider font-semibold text-slate-300">
            Canal Oficial Verificado • {linkData.officeName}
          </p>
          <h1 className="text-2xl font-bold leading-snug">{linkData.title}</h1>
          <p className="text-sm text-slate-300">
            Assunto: <strong className="text-white">{linkData.legalArea}</strong> — {linkData.topic}
          </p>
        </div>

        <div className="bg-[#101827]/70 border border-white/10 rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-semibold text-[#C6A15B]">Mensagem preparada para agilizar sua dúvida:</p>
          <p className="text-sm text-slate-200 italic">&ldquo;{linkData.prefilledMessage}&rdquo;</p>
        </div>

        <div className="space-y-3">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors"
          >
            <MessageCircle className="w-5 h-5" />
            Continuar para o WhatsApp Oficial
          </a>

          <Link
            to={tiraDuvidasHref}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-[#C6A15B]" />
            Prefiro ler o Guia Tira-Dúvidas antes
          </Link>
        </div>

        <div className="flex items-start gap-2.5 text-xs text-slate-400 border-t border-white/10 pt-4">
          <ShieldCheck className="w-4 h-4 text-[#C6A15B] shrink-0 mt-0.5" />
          <p>
            Redirecionamento voluntário (opt-in) em conformidade com a LGPD e Provimento OAB
            205/2021. Nenhum dado pessoal é coletado sem sua ação direta.
          </p>
        </div>
      </div>
    </div>
  );
};
