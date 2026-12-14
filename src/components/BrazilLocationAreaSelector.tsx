import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, MapPin, Search } from 'lucide-react';
import { BRAZIL_STATES_CITIES, BROAD_LEGAL_AREAS } from '../types';
import { useIbgeCities } from '../hooks/useIbgeCities';

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export interface BrazilLocationSelectorProps {
  uf: string;
  city: string;
  onChangeUf: (nextUf: string) => void;
  onChangeCity: (nextCity: string) => void;
  customLocality?: string;
  onChangeCustomLocality?: (val: string) => void;
  showCustomLocality?: boolean;
  compact?: boolean;
}

export const BrazilLocationSelector: React.FC<BrazilLocationSelectorProps> = ({
  uf,
  city,
  onChangeUf,
  onChangeCity,
  customLocality = '',
  onChangeCustomLocality,
  showCustomLocality = false,
  compact = false,
}) => {
  const { cities, loading, isIbgeLoaded } = useIbgeCities(uf);
  const [cityQuery, setCityQuery] = useState('');

  // Keep selected city synced when IBGE list finishes loading for a newly selected state
  useEffect(() => {
    if (cities.length === 0) return;
    const normalizedCurrent = normalizeSearch(city);
    const exactMatch = cities.find((c) => normalizeSearch(c) === normalizedCurrent);
    if (!exactMatch) {
      onChangeCity(cities[0]);
    } else if (exactMatch !== city) {
      onChangeCity(exactMatch);
    }
  }, [uf, cities]);

  const filteredCities = useMemo(() => {
    const q = normalizeSearch(cityQuery);
    if (!q) return cities;
    return cities.filter((c) => normalizeSearch(c).includes(q));
  }, [cities, cityQuery]);

  // If user searches and narrows list so current city isn't in filtered list, auto-select top match
  const handleQueryChange = (val: string) => {
    setCityQuery(val);
    const q = normalizeSearch(val);
    if (!q) return;
    const matches = cities.filter((c) => normalizeSearch(c).includes(q));
    if (matches.length > 0 && !matches.includes(city)) {
      onChangeCity(matches[0]);
    }
  };

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Step 1: State (UF) */}
        <div>
          <label className="block text-xs font-semibold mb-1">1. Estado (UF)</label>
          <select
            value={uf}
            onChange={(e) => {
              const nextUf = e.target.value;
              setCityQuery('');
              onChangeUf(nextUf);
              const firstFallback = BRAZIL_STATES_CITIES[nextUf]?.cities[0] || '';
              if (firstFallback) onChangeCity(firstFallback);
            }}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            {Object.entries(BRAZIL_STATES_CITIES).map(([code, info]) => (
              <option key={code} value={code}>
                {code} — {info.name}
              </option>
            ))}
          </select>
        </div>

        {/* Step 2: City (IBGE full list) */}
        <div>
          <div className="flex items-center justify-between gap-1 mb-1">
            <label className="text-xs font-semibold flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#C6A15B]" />
              2. Cidade
            </label>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
              {loading ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  IBGE...
                </>
              ) : (
                `${cities.length} ${isIbgeLoaded ? 'IBGE' : 'cidades'}`
              )}
            </span>
          </div>
          <select
            value={filteredCities.includes(city) ? city : filteredCities[0] || city}
            onChange={(e) => onChangeCity(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            {filteredCities.length === 0 ? (
              <option value={city}>Nenhuma cidade encontrada para &ldquo;{cityQuery}&rdquo;</option>
            ) : (
              filteredCities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Fast search filter across all IBGE municipalities of the chosen state */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={cityQuery}
          onChange={(e) => handleQueryChange(e.target.value)}
          placeholder={`Buscar qualquer cidade em ${uf} (ex.: digite parte do nome para filtrar)...`}
          className="w-full h-9 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 text-xs focus:outline-none focus:border-[#C6A15B]"
        />
      </div>

      {showCustomLocality && onChangeCustomLocality && (
        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Bairro, distrito ou região específica (opcional)
          </label>
          <input
            type="text"
            value={customLocality}
            onChange={(e) => onChangeCustomLocality(e.target.value)}
            placeholder="Ex.: Centro, Zona Leste, Região Metropolitana..."
            className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
          />
        </div>
      )}
    </div>
  );
};

export const CUSTOM_TOPIC_VALUE = '__custom_topic__';

export interface LegalAreaTopicSelectorProps {
  areaId: string;
  customAreaLabel: string;
  topic: string;
  customTopic: string;
  onChangeAreaId: (nextAreaId: string, defaultTopic: string) => void;
  onChangeCustomAreaLabel: (val: string) => void;
  onChangeTopic: (val: string) => void;
  onChangeCustomTopic: (val: string) => void;
  areaLabelText?: string;
  topicLabelText?: string;
}

export const LegalAreaTopicSelector: React.FC<LegalAreaTopicSelectorProps> = ({
  areaId,
  customAreaLabel,
  topic,
  customTopic,
  onChangeAreaId,
  onChangeCustomAreaLabel,
  onChangeTopic,
  onChangeCustomTopic,
  areaLabelText = '3. Área Jurídica (Qualquer ramo do Direito)',
  topicLabelText = '4. Assunto / Dor Específica',
}) => {
  const areaObj = useMemo(
    () => BROAD_LEGAL_AREAS.find((a) => a.id === areaId) || BROAD_LEGAL_AREAS[0],
    [areaId]
  );

  const isCustomArea = areaId === 'outra';
  const isCustomTopic = isCustomArea || topic === CUSTOM_TOPIC_VALUE;

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-semibold mb-1">{areaLabelText}</label>
        <select
          value={areaId}
          onChange={(e) => {
            const nextId = e.target.value;
            const found = BROAD_LEGAL_AREAS.find((a) => a.id === nextId);
            const nextTopic =
              nextId === 'outra' ? CUSTOM_TOPIC_VALUE : found?.topics[0] || CUSTOM_TOPIC_VALUE;
            onChangeAreaId(nextId, nextTopic);
          }}
          className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          {BROAD_LEGAL_AREAS.map((area) => (
            <option key={area.id} value={area.id}>
              {area.label}
            </option>
          ))}
        </select>
      </div>

      {isCustomArea && (
        <div>
          <label className="block text-xs font-semibold mb-1">
            Digite qual área jurídica deseja pesquisar *
          </label>
          <input
            type="text"
            maxLength={140}
            value={customAreaLabel}
            onChange={(e) => onChangeCustomAreaLabel(e.target.value)}
            placeholder="Ex.: Direito Médico, Direito Eleitoral, Direito Desportivo, Direito Aduaneiro..."
            className="w-full h-10 px-3 rounded-lg border border-[#C6A15B] bg-white dark:bg-slate-900 text-sm"
          />
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold mb-1">{topicLabelText}</label>
        {!isCustomArea && (
          <select
            value={topic}
            onChange={(e) => onChangeTopic(e.target.value)}
            className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            {areaObj.topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
            <option value={CUSTOM_TOPIC_VALUE}>+ Outro assunto específico (digitar livremente)</option>
          </select>
        )}

        {isCustomTopic && (
          <input
            type="text"
            maxLength={200}
            value={customTopic}
            onChange={(e) => onChangeCustomTopic(e.target.value)}
            placeholder="Digite qualquer dor, problema ou tema jurídico específico..."
            className={`w-full h-10 px-3 rounded-lg border border-[#C6A15B] bg-white dark:bg-slate-900 text-sm ${
              !isCustomArea ? 'mt-2' : ''
            }`}
          />
        )}
      </div>
    </div>
  );
};

export function resolveEffectiveAreaAndTopic(
  areaId: string,
  customAreaLabel: string,
  topic: string,
  customTopic: string
): { areaLabel: string; topicLabel: string } {
  const found = BROAD_LEGAL_AREAS.find((a) => a.id === areaId) || BROAD_LEGAL_AREAS[0];
  const areaLabel =
    areaId === 'outra'
      ? customAreaLabel.trim() || 'Direito Geral'
      : found.label;
  const topicLabel =
    areaId === 'outra' || topic === CUSTOM_TOPIC_VALUE
      ? customTopic.trim() || areaLabel
      : topic.trim() || found.topics[0];
  return { areaLabel, topicLabel };
}
