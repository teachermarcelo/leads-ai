import { useEffect, useState } from 'react';
import { BRAZIL_STATES_CITIES } from '../types';

const memoryCache = new Map<string, string[]>();
const STORAGE_PREFIX = 'jl_ibge_cities_v1_';

function readSessionCache(uf: string): string[] | null {
  try {
    const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${uf}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map(String);
    }
    return null;
  } catch {
    return null;
  }
}

function writeSessionCache(uf: string, cities: string[]) {
  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${uf}`, JSON.stringify(cities));
  } catch {
    // Ignore storage quota errors
  }
}

export interface UseIbgeCitiesResult {
  cities: string[];
  loading: boolean;
  isIbgeLoaded: boolean;
}

/**
 * Loads all official municipalities for a Brazilian state (UF) using the 100% free IBGE Localidades API
 * (5,570 municipalities across all 27 states, no API key required), with instant memory + sessionStorage caching
 * and automatic fallback to direct IBGE CORS endpoint and local static list.
 */
export function useIbgeCities(ufRaw: string): UseIbgeCitiesResult {
  const uf = (ufRaw || 'SP').trim().toUpperCase();
  const fallbackList = BRAZIL_STATES_CITIES[uf]?.cities || BRAZIL_STATES_CITIES.SP.cities;

  const [cities, setCities] = useState<string[]>(() => {
    const mem = memoryCache.get(uf);
    if (mem) return mem;
    const sess = readSessionCache(uf);
    if (sess) {
      memoryCache.set(uf, sess);
      return sess;
    }
    return fallbackList;
  });

  const [loading, setLoading] = useState<boolean>(() => !memoryCache.has(uf));
  const [isIbgeLoaded, setIsIbgeLoaded] = useState<boolean>(() => memoryCache.has(uf));

  useEffect(() => {
    const cached = memoryCache.get(uf) || readSessionCache(uf);
    if (cached) {
      memoryCache.set(uf, cached);
      setCities(cached);
      setLoading(false);
      setIsIbgeLoaded(true);
      return;
    }

    let cancelled = false;
    setCities(fallbackList);
    setLoading(true);
    setIsIbgeLoaded(false);

    const load = async () => {
      // 1. Try server-cached proxy first (/api/localidades/municipios/:uf)
      try {
        const res = await fetch(`/api/localidades/municipios/${encodeURIComponent(uf)}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data?.cities) && data.cities.length > 0) {
            const list = data.cities.map(String);
            memoryCache.set(uf, list);
            writeSessionCache(uf, list);
            if (!cancelled) {
              setCities(list);
              setIsIbgeLoaded(true);
              setLoading(false);
            }
            return;
          }
        }
      } catch {
        // Fallback to direct official IBGE public CORS endpoint
      }

      // 2. Direct official IBGE Localidades API (free, CORS-enabled, no key)
      try {
        const ibgeRes = await fetch(
          `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(uf)}/municipios?orderBy=nome`
        );
        if (ibgeRes.ok) {
          const raw = (await ibgeRes.json()) as Array<{ nome?: string }>;
          const list = Array.isArray(raw)
            ? raw.map((m) => (typeof m?.nome === 'string' ? m.nome.trim() : '')).filter(Boolean)
            : [];
          if (list.length > 0) {
            memoryCache.set(uf, list);
            writeSessionCache(uf, list);
            if (!cancelled) {
              setCities(list);
              setIsIbgeLoaded(true);
              setLoading(false);
            }
            return;
          }
        }
      } catch {
        // Keep static fallback if completely offline
      }

      if (!cancelled) {
        setCities(fallbackList);
        setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [uf]);

  return { cities, loading, isIbgeLoaded };
}
