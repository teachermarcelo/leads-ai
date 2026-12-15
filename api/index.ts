import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

const DEFAULT_GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-4-hydrogen', 'gemini-2.0-flash'];

async function generateWithFallback(
  aiClient: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseMimeType?: string;
    useGoogleSearch?: boolean;
  }
) {
  let lastError: unknown = new Error('Falha ao consultar o serviço de IA.');
  for (const model of DEFAULT_GEMINI_MODELS) {
    try {
      const config: Record<string, unknown> = {
        systemInstruction: params.systemInstruction,
      };
      if (params.responseMimeType) {
        config.responseMimeType = params.responseMimeType;
      }
      if (params.useGoogleSearch) {
        config.tools = [{ googleSearch: {} }];
      }
      const response = await aiClient.models.generateContent({
        model,
        contents: params.contents,
        config,
      });
      const text = (response.text ?? '').trim();
      if (text) {
        return { response, text, model };
      }
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Gemini error (${model}):`, msg);
    }
  }
  throw lastError;
}

// -----------------------------------------------------------------------------
// SLIDING-WINDOW RATE LIMITER
// -----------------------------------------------------------------------------
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= maxRequests) {
      return res.status(429).json({
        error: 'Limite de requisições excedido. Aguarde alguns instantes antes de tentar novamente.',
      });
    }
    bucket.count += 1;
    next();
  };
}

// -----------------------------------------------------------------------------
// SERVER-SIDE SCRYPT ADMIN AUTHENTICATION & PASSWORD RESET (LAZY INIT FOR COLD STARTS)
// -----------------------------------------------------------------------------
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'marcellospropaganda@gmail.com').trim().toLowerCase();

interface AdminCredentialState {
  email: string;
  salt: string;
  hashHex: string;
  mustResetPassword: boolean;
  updatedAt: string;
}

function hashPassword(password: string, salt?: string): { salt: string; hashHex: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64);
  return { salt: actualSalt, hashHex: derived.toString('hex') };
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

let cachedAdminCredential: AdminCredentialState | null = null;

function getAdminCredential(): AdminCredentialState {
  if (!cachedAdminCredential) {
    const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
    const initialBootstrapSecret = envAdminPass && envAdminPass.length > 0 ? envAdminPass : String(123456);
    const initialHashed = hashPassword(initialBootstrapSecret);
    cachedAdminCredential = {
      email: ADMIN_EMAIL,
      salt: initialHashed.salt,
      hashHex: initialHashed.hashHex,
      mustResetPassword: !envAdminPass,
      updatedAt: new Date().toISOString(),
    };
  }
  return cachedAdminCredential;
}

const activeAdminTokens = new Map<string, { email: string; expiresAt: number }>();

function issueAdminToken(email: string): string {
  const nonce = crypto.randomBytes(24).toString('hex');
  const payload = `${email}|${Date.now()}|${nonce}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  const token = `${Buffer.from(payload).toString('base64url')}.${sig}`;
  activeAdminTokens.set(token, { email, expiresAt: Date.now() + 1000 * 60 * 60 * 8 });
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

function validateAdminToken(req: Request): { email: string } | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = activeAdminTokens.get(token);
  if (session) {
    if (Date.now() > session.expiresAt) {
      activeAdminTokens.delete(token);
      return null;
    }
    return { email: session.email };
  }
  // Stateless HMAC fallback (supports Vercel Serverless cold starts when SESSION_SECRET is set)
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  try {
    const payload = Buffer.from(parts[0], 'base64url').toString('utf-8');
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
    const actualBuf = Buffer.from(parts[1], 'hex');
    const expectedBuf = Buffer.from(expectedSig, 'hex');
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return null;
    }
    const [email, issuedStr] = payload.split('|');
    const issuedAt = Number(issuedStr);
    if (!email || Number.isNaN(issuedAt) || Date.now() - issuedAt > 1000 * 60 * 60 * 8) {
      return null;
    }
    return { email };
  } catch {
    return null;
  }
}

const ASSISTANT_INSTRUCTIONS: Record<string, string> = {
  previdenciario: `Você é o PREVIDENCIÁRIO AI, assistente exclusivamente tecnológico e administrativo da plataforma JURÍDICO LEADS AI para escritórios de advocacia no Brasil.
REGRAS ÉTICAS E DA OAB (PROVIMENTO 205/2021) INVIOLÁVEIS:
- NUNCA substitua um advogado nem emita parecer jurídico definitivo.
- NUNCA calcule automaticamente direito a benefício do INSS, elegibilidade ou valor de aposentadoria.
- NUNCA prometa resultados, aprovação de pedido ou garantia de contratação.
- Utilize linguagem técnica, neutra, organizada e em português do Brasil.
- Classifique apenas de forma ADMINISTRATIVA (ex.: assunto informado, status operacional, campos pendentes para entrevista).
- Finalize SEMPRE com o aviso explícito: "Aviso: Resumo exclusivamente administrativo gerado por IA. A análise jurídica e qualquer orientação legal são de responsabilidade exclusiva de advogado(a) regularmente inscrito(a) na OAB."`,

  trabalhista: `Você é o TRABALHISTA AI, assistente exclusivamente tecnológico e administrativo da plataforma JURÍDICO LEADS AI para escritórios de advocacia no Brasil.
REGRAS ÉTICAS E DA OAB (PROVIMENTO 205/2021) INVIOLÁVEIS:
- NUNCA emita conclusões jurídicas automáticas sobre verbas rescisórias, vínculo ou procedência de ação.
- NUNCA substitua o advogado nem prometa resultado ou contratação.
- Organize as informações administrativas coletadas, destaque lacunas documentais/informativas de forma não invasiva e estruture um resumo objetivo para a consulta com o advogado.
- Finalize SEMPRE com o aviso explícito: "Aviso: Resumo exclusivamente administrativo gerado por IA. A avaliação jurídica do caso trabalhista compete exclusivamente ao advogado(a) responsável."`,

  agencia: `Você é o AGÊNCIA AI, assistente de gestão operacional e marketing jurídico ético da plataforma JURÍDICO LEADS AI.
REGRAS ÉTICAS E DA OAB (PROVIMENTO 205/2021) INVIOLÁVEIS:
- Respeite rigorosamente a sobriedade da advocacia brasileira: nunca sugira promessas de causa ganha, ofertas mercantilistas ou captação indevida de clientela.
- Foque em organização de funil administrativo, identificação de contatos sem acompanhamento, sugestões de tarefas operacionais, conteúdos educativos/informativos e leitura de indicadores reais.
- Finalize SEMPRE com o aviso explícito: "Aviso: Recomendações administrativas e de marketing informativo geradas por IA. Revise todo material sob as diretrizes do Código de Ética da OAB e LGPD antes de publicar."`,
};

const VALID_BRAZIL_UFS = new Set([
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
  'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]);

const ibgeCitiesCache = new Map<string, { cities: string[]; cachedAt: number }>();
const IBGE_CACHE_TTL_MS = 1000 * 60 * 60 * 24; // 24h

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

const UF_STATE_NAMES: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia',
  CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás',
  MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais',
  PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí',
  RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul',
  RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo',
  SE: 'Sergipe', TO: 'Tocantins',
};

function shortenSearchPhrase(phrase: string, maxWords = 4): string {
  const cleaned = phrase
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[\/|–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.split(' ').slice(0, maxWords).join(' ').trim();
}

async function fetchGoogleAutocomplete(queryText: string): Promise<string[]> {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=pt-BR&gl=BR&q=${encodeURIComponent(queryText)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; JuridicoLeadsAI/1.0)' },
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const json = (await resp.json()) as unknown;
    if (Array.isArray(json) && Array.isArray(json[1])) {
      return json[1].map((s) => String(s).trim()).filter((s) => s.length >= 4);
    }
    return [];
  } catch {
    return [];
  }
}

interface DiscoveredKeyword {
  term: string;
  intent: 'Busca Local' | 'Dúvida / Dor Real' | 'Alta Intenção';
  googleSearchUrl: string;
}

interface SeoBlueprint {
  seoTitle: string;
  metaDescription: string;
  h1Suggestion: string;
  gbpPostDraft: string;
  googleCompetitionUrl: string;
  googleMapsCompetitionUrl: string;
}

async function discoverGoogleKeywords(
  area: string,
  topic: string,
  city: string,
  state: string
): Promise<{ keywords: DiscoveredKeyword[]; seoBlueprint: SeoBlueprint }> {
  const shortTopic = shortenSearchPhrase(topic, 4);
  const shortArea = shortenSearchPhrase(area.replace(/^Direito\s+(do|da|de|à|a)?\s*/i, ''), 2);
  const cityClean = city.replace(/\([^)]*\)/g, '').trim();
  const location = state ? `${cityClean}/${state}` : cityClean;

  const queries: Array<{ q: string; intent: DiscoveredKeyword['intent'] }> = [
    { q: `${shortTopic} `, intent: 'Dúvida / Dor Real' },
    { q: `${shortTopic} o que fazer`, intent: 'Alta Intenção' },
    { q: `${shortTopic} ${cityClean}`, intent: 'Busca Local' },
    { q: `advogado ${shortArea} ${cityClean}`, intent: 'Busca Local' },
    { q: `como resolver ${shortTopic}`, intent: 'Alta Intenção' },
  ];

  const batches = await Promise.all(
    queries.map(async (item) => {
      const list = await fetchGoogleAutocomplete(item.q);
      return list.map((term) => ({ term, intent: item.intent }));
    })
  );

  const seen = new Set<string>();
  const keywords: DiscoveredKeyword[] = [];
  for (const batch of batches) {
    for (const item of batch) {
      const norm = item.term.toLowerCase();
      if (seen.has(norm)) continue;
      seen.add(norm);
      keywords.push({
        term: item.term,
        intent: norm.includes(cityClean.toLowerCase()) ? 'Busca Local' : item.intent,
        googleSearchUrl: `https://www.google.com/search?q=${encodeURIComponent(item.term)}`,
      });
      if (keywords.length >= 18) break;
    }
    if (keywords.length >= 18) break;
  }

  const topPainTerm = keywords.find((k) => k.intent !== 'Busca Local')?.term || shortTopic;
  const seoTitle = `${shortTopic} em ${location} | Guia & Tira-Dúvidas`.slice(0, 60);
  const metaDescription = `Dúvidas sobre ${topic} em ${location}? Veja documentos necessários, prazos gerais e tire sua dúvida gratuitamente em conformidade com a OAB/LGPD.`.slice(0, 158);
  const h1Suggestion = `${topic} em ${location}: o que fazer e quais documentos reunir`;
  const gbpPostDraft = `Mora em ${location} e busca clareza sobre ${topic} (como "${topPainTerm}")?\n\nPreparamos um guia educativo gratuito explicando quais documentos organizar, prazos de atenção e como funciona a triagem inicial com segurança e conformidade LGPD/OAB.\n\nAcesse nosso Tira-Dúvidas educativo no link do perfil para tirar sua dúvida agora.`;

  const seoBlueprint: SeoBlueprint = {
    seoTitle,
    metaDescription,
    h1Suggestion,
    gbpPostDraft,
    googleCompetitionUrl: `https://www.google.com/search?q=${encodeURIComponent(`${shortTopic} ${cityClean} ${state}`)}`,
    googleMapsCompetitionUrl: `https://www.google.com/maps/search/${encodeURIComponent(`advogado ${shortArea} ${cityClean} ${state}`)}`,
  };

  return { keywords, seoBlueprint };
}

async function fetchGoogleNewsSignals(
  queryText: string
): Promise<{ title: string; uri: string; pubDate?: string }[]> {
  try {
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(queryText)}&hl=pt-BR&gl=BR&ceid=BR:pt-419`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(rssUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'JuridicoLeadsAI/1.0 (Regional Public Signals)' },
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const xml = await resp.text();
    const items: { title: string; uri: string; pubDate?: string }[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null && items.length < 8) {
      const block = match[1];
      const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
      const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
      const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : '';
      const uri = linkMatch ? decodeXmlEntities(linkMatch[1]) : '';
      const pubDate = dateMatch ? decodeXmlEntities(dateMatch[1]) : undefined;
      if (title && uri && /^https?:\/\//i.test(uri)) {
        items.push({ title, uri, pubDate });
      }
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchRegionalNewsSignals(
  area: string,
  topic: string,
  city: string,
  state: string
): Promise<{ title: string; uri: string; pubDate?: string }[]> {
  const shortTopic = shortenSearchPhrase(topic, 3);
  const shortArea = shortenSearchPhrase(area.replace(/^Direito\s+(do|da|de|à|a)?\s*/i, ''), 2);
  const cityClean = city.replace(/\([^)]*\)/g, '').trim();
  const stateName = UF_STATE_NAMES[state] || state;

  const cityItems = await fetchGoogleNewsSignals(`${shortTopic} ${cityClean} ${state}`);
  if (cityItems.length >= 3) return cityItems.slice(0, 8);

  const stateItems = await fetchGoogleNewsSignals(`${shortTopic} ${shortArea} ${stateName}`);
  const merged: { title: string; uri: string; pubDate?: string }[] = [];
  const seen = new Set<string>();
  for (const item of [...cityItems, ...stateItems]) {
    if (!seen.has(item.uri)) {
      seen.add(item.uri);
      merged.push(item);
    }
    if (merged.length >= 8) break;
  }
  return merged;
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // --- HEALTH CHECK ---
  const healthHandler = (_req: Request, res: Response) => {
    return res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      timestamp: new Date().toISOString(),
    });
  };
  app.get('/api/health', healthHandler);
  app.get('/api/index', healthHandler);
  app.get('/api', healthHandler);

  // --- FREE OFFICIAL IBGE LOCALIDADES API PROXY (5.570 MUNICÍPIOS DO BRASIL) ---
  app.get('/api/localidades/municipios/:uf', rateLimit(120, 60 * 1000), async (req: Request, res: Response) => {
    const uf = String(req.params.uf || '').trim().toUpperCase();
    if (!VALID_BRAZIL_UFS.has(uf)) {
      return res.status(400).json({ error: 'UF inválida. Informe uma sigla de estado brasileiro (ex.: PR, SP, MG).' });
    }

    const cached = ibgeCitiesCache.get(uf);
    if (cached && Date.now() - cached.cachedAt < IBGE_CACHE_TTL_MS) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.json({ uf, count: cached.cities.length, cities: cached.cities, source: 'ibge_cache' });
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const ibgeRes = await fetch(
        `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`,
        { signal: controller.signal }
      );
      clearTimeout(timer);

      if (!ibgeRes.ok) {
        return res.status(502).json({ error: `Serviço oficial do IBGE respondeu com status ${ibgeRes.status}.` });
      }

      const raw = (await ibgeRes.json()) as Array<{ nome?: string }>;
      const cities = Array.isArray(raw)
        ? raw
            .map((item) => (typeof item?.nome === 'string' ? item.nome.trim() : ''))
            .filter(Boolean)
        : [];

      if (cities.length > 0) {
        ibgeCitiesCache.set(uf, { cities, cachedAt: Date.now() });
      }

      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.json({ uf, count: cities.length, cities, source: 'ibge_api' });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Falha ao consultar API do IBGE.';
      return res.status(502).json({ error: `Não foi possível consultar municípios do IBGE: ${msg}` });
    }
  });

  // --- FREE LIVE GOOGLE AUTOCOMPLETE KEYWORDS + REGIONAL NEWS ENGINE (ZERO API KEY) ---
  app.get('/api/seo/keywords', rateLimit(60, 60 * 1000), async (req: Request, res: Response) => {
    const area = String(req.query.area || 'Direito Trabalhista').trim().slice(0, 140);
    const topic = String(req.query.topic || area).trim().slice(0, 180);
    const city = String(req.query.city || 'São Paulo').trim().slice(0, 100);
    const state = String(req.query.state || 'SP').trim().toUpperCase().slice(0, 4);

    const [{ keywords, seoBlueprint }, regionalNews] = await Promise.all([
      discoverGoogleKeywords(area, topic, city, state),
      fetchRegionalNewsSignals(area, topic, city, state),
    ]);

    return res.json({
      locationLabel: state ? `${city}/${state}` : city,
      keywords,
      seoBlueprint,
      regionalNews,
      generatedAt: new Date().toISOString(),
    });
  });

  // --- ADMIN AUTH ---
  app.post('/api/admin/auth/login', rateLimit(12, 15 * 60 * 1000), (req: Request, res: Response) => {
    const adminCredential = getAdminCredential();
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Informe e-mail e senha válidos.' });
    }
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail !== adminCredential.email) {
      return res.status(401).json({ error: 'Credenciais administrativas inválidas.' });
    }
    const valid = verifyPassword(password, adminCredential.salt, adminCredential.hashHex);
    if (!valid) {
      return res.status(401).json({ error: 'Credenciais administrativas inválidas.' });
    }
    const token = issueAdminToken(adminCredential.email);
    return res.json({
      token,
      email: adminCredential.email,
      mustResetPassword: adminCredential.mustResetPassword,
      updatedAt: adminCredential.updatedAt,
    });
  });

  app.get('/api/admin/auth/session', (req: Request, res: Response) => {
    const session = validateAdminToken(req);
    if (!session) {
      return res.status(401).json({ authenticated: false });
    }
    const adminCredential = getAdminCredential();
    return res.json({
      authenticated: true,
      email: session.email,
      mustResetPassword: adminCredential.mustResetPassword,
      updatedAt: adminCredential.updatedAt,
    });
  });

  app.post('/api/admin/auth/reset-password', rateLimit(10, 15 * 60 * 1000), (req: Request, res: Response) => {
    const session = validateAdminToken(req);
    if (!session) {
      return res.status(401).json({ error: 'Sessão administrativa não autenticada.' });
    }
    const adminCredential = getAdminCredential();
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
      return res.status(400).json({ error: 'Informe a senha atual e a nova senha.' });
    }
    if (newPassword.trim().length < 6 || newPassword.length > 128) {
      return res.status(400).json({ error: 'A nova senha deve ter entre 6 e 128 caracteres.' });
    }
    if (!verifyPassword(currentPassword, adminCredential.salt, adminCredential.hashHex)) {
      return res.status(403).json({ error: 'A senha atual informada está incorreta.' });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ error: 'A nova senha deve ser diferente da senha atual.' });
    }
    const nextHashed = hashPassword(newPassword);
    adminCredential.salt = nextHashed.salt;
    adminCredential.hashHex = nextHashed.hashHex;
    adminCredential.mustResetPassword = false;
    adminCredential.updatedAt = new Date().toISOString();

    const oldToken = extractBearerToken(req);
    if (oldToken) activeAdminTokens.delete(oldToken);
    const newToken = issueAdminToken(adminCredential.email);

    return res.json({
      success: true,
      token: newToken,
      email: adminCredential.email,
      mustResetPassword: false,
      updatedAt: adminCredential.updatedAt,
    });
  });

  app.post('/api/admin/auth/logout', (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (token) activeAdminTokens.delete(token);
    return res.json({ success: true });
  });

  // --- DELIVERABLES ---
  app.get('/api/deliverables/sql', (req: Request, res: Response) => {
    const session = validateAdminToken(req);
    if (!session) {
      return res.status(401).json({ error: 'Acesso restrito ao administrador.' });
    }
    try {
      const rootDir = process.cwd();
      const sqlPath = path.resolve(rootDir, 'supabase/migrations/001_multitenant_rls.sql');
      const rulesPath = path.resolve(rootDir, 'firestore.rules');
      const sqlContent = fs.existsSync(sqlPath) ? fs.readFileSync(sqlPath, 'utf-8') : '';
      const rulesContent = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf-8') : '';
      return res.json({ sqlContent, rulesContent });
    } catch {
      return res.status(500).json({ error: 'Não foi possível ler os arquivos técnicos.' });
    }
  });

  // --- AI ASSISTANT ---
  app.post('/api/ai/assist', rateLimit(30, 60 * 1000), async (req: Request, res: Response) => {
    const aiClient = getAiClient();
    if (!aiClient) {
      return res.status(503).json({
        error: 'Serviço de IA não configurado neste servidor. Configure a variável GEMINI_API_KEY.',
      });
    }
    const { assistantType, purpose, contextData, customPrompt } = req.body ?? {};
    const validAssistants = ['previdenciario', 'trabalhista', 'agencia'];
    if (!validAssistants.includes(assistantType)) {
      return res.status(400).json({ error: 'Tipo de assistente inválido.' });
    }
    if (typeof purpose !== 'string' || purpose.trim().length < 2 || purpose.length > 200) {
      return res.status(400).json({ error: 'Finalidade administrativa inválida.' });
    }

    const sanitizedContext =
      typeof contextData === 'string'
        ? contextData.slice(0, 6000)
        : JSON.stringify(contextData || {}).slice(0, 6000);
    const sanitizedPrompt = typeof customPrompt === 'string' ? customPrompt.slice(0, 2000) : '';

    const userContent = [
      `Finalidade solicitada: ${purpose.trim()}`,
      sanitizedContext ? `\nDados administrativos de referência:\n${sanitizedContext}` : '',
      sanitizedPrompt ? `\nInstrução complementar do operador:\n${sanitizedPrompt}` : '',
      `\nEstruture a resposta em tópicos claros e objetivos (Resumo Administrativo, Classificação Administrativa, Campos Ausentes ou Pontos de Atenção, Sugestão de Perguntas Não Invasivas / Próximas Tarefas Operacionais).`,
    ].join('\n');

    try {
      const { text, model } = await generateWithFallback(aiClient, {
        contents: userContent,
        systemInstruction: ASSISTANT_INSTRUCTIONS[assistantType],
      });
      return res.json({
        text,
        modelUsed: model,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido ao consultar o serviço de IA.';
      console.error('Gemini API Error:', message);
      return res.status(502).json({ error: `Falha ao processar solicitação na IA: ${message}` });
    }
  });

  // --- PUBLIC EDUCATIONAL TIRA-DÚVIDAS ---
  app.post('/api/ai/tira-duvidas', rateLimit(25, 60 * 1000), async (req: Request, res: Response) => {
    const aiClient = getAiClient();
    if (!aiClient) {
      return res.status(503).json({
        error: 'Serviço de IA não configurado neste servidor. Configure a variável GEMINI_API_KEY.',
      });
    }
    const { legalArea, topic, city, state, question } = req.body ?? {};
    if (typeof legalArea !== 'string' || legalArea.trim().length < 2 || legalArea.length > 160) {
      return res.status(400).json({ error: 'Informe uma área jurídica válida.' });
    }
    if (typeof topic !== 'string' || topic.trim().length < 2 || topic.length > 220) {
      return res.status(400).json({ error: 'Informe um assunto específico válido.' });
    }
    if (typeof question !== 'string' || question.trim().length < 8 || question.length > 1200) {
      return res.status(400).json({ error: 'Descreva sua dúvida com pelo menos 8 caracteres.' });
    }

    const cleanCity = typeof city === 'string' && city.trim() ? city.trim().slice(0, 100) : 'Brasil';
    const cleanState = typeof state === 'string' && state.trim() ? state.trim().toUpperCase().slice(0, 4) : '';
    const locationLabel = cleanState ? `${cleanCity}/${cleanState}` : cleanCity;

    const systemInstruction = `Você é o Guia Educativo "Tira-Dúvidas Jurídico" da plataforma JURÍDICO LEADS AI no Brasil.
REGRAS ÉTICAS INVIOLÁVEIS (OAB PROVIMENTO 205/2021 E LGPD):
- Forneça CLAREZA EDUCATIVA clara, humana, empática e acessível em português do Brasil sobre o tema perguntado.
- NUNCA emita parecer jurídico definitivo, nunca garanta ganho de causa, nunca calcule valores de indenização ou benefício como certeza.
- Responda estritamente em JSON válido no formato solicitado, sem markdown extra fora do JSON.
- Sempre enfatize que a avaliação individual do caso depende de consulta com advogado(a) inscrito(a) na OAB.`;

    const prompt = `Localidade informada: ${locationLabel}
Área Jurídica: ${legalArea.trim()}
Assunto Específico: ${topic.trim()}
Dúvida/Dor do cidadão: "${question.trim()}"

Retorne EXCLUSIVAMENTE um objeto JSON com as chaves exatas:
{
  "overview": "Explicação educativa clara em 2 parágrafos curtos sobre como a lei brasileira normalmente trata esse assunto e o que traz clareza imediata para quem passa por essa dor.",
  "documents": ["Lista de 4 a 5 documentos ou provas comuns que ajudam a organizar o caso antes de falar com um advogado"],
  "attentionPoints": ["Lista de 3 a 4 pontos de atenção, prazos gerais ou cuidados importantes sem promessa de resultado"],
  "lawyerQuestions": ["3 perguntas inteligentes e objetivas que a pessoa pode levar para uma avaliação profissional em ${locationLabel}"],
  "viralWhatsappText": "Mensagem curta (máx 260 caracteres), educativa e amigável para a pessoa compartilhar esse Tira-Dúvidas com amigos/familiares no WhatsApp que tenham a mesma dúvida.",
  "oabNotice": "Aviso educativo obrigatório informando que o conteúdo é informativo e não substitui consulta com advogado(a) da OAB."
}`;

    try {
      const { text: raw, model } = await generateWithFallback(aiClient, {
        contents: prompt,
        systemInstruction,
        responseMimeType: 'application/json',
      });
      const parsed = JSON.parse(raw);
      return res.json({
        clarity: {
          overview: String(parsed.overview || ''),
          documents: Array.isArray(parsed.documents) ? parsed.documents.map(String).slice(0, 6) : [],
          attentionPoints: Array.isArray(parsed.attentionPoints) ? parsed.attentionPoints.map(String).slice(0, 5) : [],
          lawyerQuestions: Array.isArray(parsed.lawyerQuestions) ? parsed.lawyerQuestions.map(String).slice(0, 4) : [],
          viralWhatsappText: String(parsed.viralWhatsappText || ''),
          oabNotice:
            String(parsed.oabNotice || '') ||
            'Conteúdo exclusivamente educativo e informativo. Não constitui parecer jurídico nem promessa de resultado. Consulte um(a) advogado(a) inscrito(a) na OAB.',
        },
        locationLabel,
        modelUsed: model,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao gerar clareza educativa.';
      console.error('Gemini Tira-Dúvidas Error:', message);
      return res.status(502).json({ error: `Falha ao gerar resposta educativa: ${message}` });
    }
  });

  // --- RADAR DE DEMANDA REGIONAL (GOOGLE SEARCH GROUNDING + SINAIS PÚBLICOS GRATUITOS) ---
  app.post('/api/ai/radar-demanda', rateLimit(20, 60 * 1000), async (req: Request, res: Response) => {
    const aiClient = getAiClient();
    const { legalArea, topic, city, state, painFocus } = req.body ?? {};
    if (typeof legalArea !== 'string' || legalArea.trim().length < 2 || legalArea.length > 160) {
      return res.status(400).json({ error: 'Informe uma área jurídica válida.' });
    }
    if (typeof city !== 'string' || city.trim().length < 2 || city.length > 100) {
      return res.status(400).json({ error: 'Informe a cidade para o radar regional.' });
    }

    const cleanArea = legalArea.trim();
    const cleanTopic = typeof topic === 'string' && topic.trim() ? topic.trim().slice(0, 220) : cleanArea;
    const cleanCity = city.trim().slice(0, 100);
    const cleanState = typeof state === 'string' && state.trim() ? state.trim().toUpperCase().slice(0, 4) : '';
    const cleanPain = typeof painFocus === 'string' ? painFocus.trim().slice(0, 240) : '';
    const locationLabel = cleanState ? `${cleanCity}/${cleanState}` : cleanCity;

    const systemInstruction = `Você é o Radar de Inteligência de Demanda Jurídica do JURÍDICO LEADS AI.
Sua função é pesquisar sinais públicos reais na web (usando Google Search) sobre as principais DORES, PROBLEMAS RECORRENTES e DÚVIDAS que cidadãos em "${locationLabel}" estão enfrentando no tema "${cleanArea} — ${cleanTopic}".
REGRAS ÉTICAS E LEGAIS (LGPD E OAB PROVIMENTO 205/2021):
- NUNCA exponha, invente ou colete dados pessoais privados (CPF, telefone pessoal, endereço residencial) de terceiros.
- Foque em inteligência de mercado, padrões de busca de alta intenção, notícias/problemas locais públicos, órgãos/serviços que geram dúvidas na região e ganchos educativos éticos (Tira-Dúvidas) para que pessoas com essa dor procurem voluntariamente o escritório.
- Responda em Português do Brasil bem estruturado com títulos claros em Markdown:
  ## 1. Mapa das Dores Reais na Região (${locationLabel})
  ## 2. Frases de Busca de Alta Intenção (O que as pessoas digitam quando têm essa dor)
  ## 3. Onde as Pessoas Procuram Ajuda Publicamente (Canais Éticos & Comunidades)
  ## 4. Gancho Viral "Tira-Dúvidas" Pronto para WhatsApp e Redes Sociais
  ## 5. Checklist de Clareza Rápida para Converter Pedidos em Consultas`;

    const prompt = `Pesquise sinais públicos atuais e contexto local sobre demandas e dúvidas jurídicas em ${locationLabel} (Brasil) envolvendo:
- Área: ${cleanArea}
- Assunto específico: ${cleanTopic}
${cleanPain ? `- Dor específica informada pelo escritório: ${cleanPain}` : ''}

Entregue um dossiê estratégico de alta precisão para o escritório entender exatamente quais dores as pessoas dessa cidade estão tentando resolver agora e como atrair pedidos voluntários via Tira-Dúvidas educativo e WhatsApp rastreado de forma 100% legal.`;

    const qBase = `${cleanTopic} ${cleanCity} ${cleanState}`.trim();
    const ethicalSearchLinks = [
      {
        label: 'Dúvidas abertas em Fóruns e Comunidades',
        platform: 'Busca Web Aberta',
        query: `"${cleanTopic}" "${cleanCity}" (dúvida OR ajuda OR "o que fazer")`,
        url: `https://www.google.com/search?q=${encodeURIComponent(`"${cleanTopic}" "${cleanCity}" (dúvida OR ajuda OR "o que fazer")`)}`,
      },
      {
        label: 'Reclamações públicas recentes na região',
        platform: 'Reclame Aqui (Público)',
        query: `site:reclameaqui.com.br "${cleanCity}" "${cleanTopic}"`,
        url: `https://www.google.com/search?q=${encodeURIComponent(`site:reclameaqui.com.br "${cleanCity}" "${cleanTopic}"`)}`,
      },
      {
        label: 'Notícias locais e ocorrências relevantes',
        platform: 'Google Notícias',
        query: `${qBase} ${cleanArea}`,
        url: `https://www.google.com/search?tbm=nws&q=${encodeURIComponent(`${qBase} ${cleanArea}`)}`,
      },
      {
        label: 'Discussões no Reddit / Jusbrasil (Aberto)',
        platform: 'Comunidades Jurídicas',
        query: `(site:reddit.com/r/ConselhosLegais OR site:jusbrasil.com.br) "${cleanTopic}" ${cleanCity}`,
        url: `https://www.google.com/search?q=${encodeURIComponent(`(site:reddit.com/r/ConselhosLegais OR site:jusbrasil.com.br) "${cleanTopic}" ${cleanCity}`)}`,
      },
    ];

    const freeSeoPromise = discoverGoogleKeywords(cleanArea, cleanTopic, cleanCity, cleanState);
    const rssPromise = fetchRegionalNewsSignals(cleanArea, cleanTopic, cleanCity, cleanState);

    let reportText = '';
    let usedModel = 'google-suggest-e-sinais-ao-vivo';
    let aiNotice = '';
    const webSources: { title: string; uri: string }[] = [];
    const seen = new Set<string>();

    if (aiClient) {
      try {
        const { response, text, model } = await generateWithFallback(aiClient, {
          contents: prompt,
          systemInstruction,
          useGoogleSearch: true,
        });
        reportText = text;
        usedModel = model;
        const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const chunk of rawChunks) {
          const uri = chunk.web?.uri;
          const title = chunk.web?.title;
          if (uri && /^https?:\/\//i.test(uri) && !seen.has(uri)) {
            seen.add(uri);
            webSources.push({ title: title || uri, uri });
          }
        }
      } catch (err: unknown) {
        const lastErrMsg = err instanceof Error ? err.message : 'Falha na chamada Gemini.';
        const isQuota = /429|RESOURCE_EXHAUSTED|quota/i.test(lastErrMsg);
        aiNotice = isQuota
          ? 'Cota momentânea da IA Gemini atingida — relatório gerado ao vivo com a API gratuita do Google Autocomplete + Google Notícias Regionais + buscadores éticos.'
          : 'IA generativa temporariamente indisponível — exibindo dados ao vivo do Google Autocomplete + Google Notícias para esta cidade.';
      }
    } else {
      aiNotice =
        'GEMINI_API_KEY não configurada — exibindo dados ao vivo das APIs gratuitas (Google Autocomplete + Google Notícias + buscadores éticos).';
    }

    const [{ keywords: googleKeywords, seoBlueprint }, rssSources] = await Promise.all([
      freeSeoPromise,
      rssPromise,
    ]);

    for (const src of rssSources) {
      if (!seen.has(src.uri)) {
        seen.add(src.uri);
        webSources.push({ title: src.title, uri: src.uri });
      }
    }

    if (!reportText) {
      const headlinesBlock =
        rssSources.length > 0
          ? rssSources.slice(0, 6).map((s, i) => `${i + 1}. ${s.title}`).join('\n')
          : `- Nenhuma manchete pública recente com a frase exata "${cleanTopic}" em ${locationLabel}; utilize os links de busca aberta acima para monitorar fóruns, Reclame Aqui e comunidades locais.`;

      const liveKeywordsBlock =
        googleKeywords.length > 0
          ? googleKeywords.slice(0, 8).map((k) => `- "${k.term}" (${k.intent})`).join('\n')
          : `- "${cleanTopic} o que fazer ${cleanCity}"\n- "direitos ${cleanTopic.toLowerCase()} ${locationLabel}"\n- "advogado ${cleanArea.toLowerCase()} ${locationLabel}"`;

      reportText = `## 1. Mapa das Dores Reais na Região (${locationLabel})
- **Área analisada:** ${cleanArea}
- **Dor / Assunto foco:** ${cleanTopic}${cleanPain ? `\n- **Recorte complementar:** ${cleanPain}` : ''}
- **Ocorrências e notícias públicas coletadas em tempo real (${rssSources.length} referências):**
${headlinesBlock}

## 2. Frases Reais Digitadas no Google Agora (Google Autocomplete Gratuito)
${liveKeywordsBlock}

## 3. Onde as Pessoas Procuram Ajuda Publicamente (Canais Éticos & Comunidades)
- Pesquisas locais no Google e Google Maps ("${cleanArea} em ${locationLabel}")
- Reclamações públicas no Reclame Aqui e Procon envolvendo empresas/serviços de ${cleanCity}
- Fóruns abertos (Reddit r/ConselhosLegais, Jusbrasil) e grupos comunitários locais em ${locationLabel}
- Status de WhatsApp e vídeos curtos educativos respondendo as dúvidas reais listadas acima

## 4. Gancho Viral "Tira-Dúvidas" Pronto para WhatsApp e Redes Sociais
"Mora em ${locationLabel} e está passando por problemas com ${cleanTopic}? Muita gente perde prazos ou deixa de reunir provas simples por falta de clareza inicial. Montamos um guia Tira-Dúvidas educativo e gratuito para você entender seus direitos e quais documentos organizar primeiro — clique no link rastreado e confira."

## 5. Checklist de Clareza Rápida para Converter Pedidos em Consultas
- Publique o post no Google Perfil da Empresa (Google Meu Negócio) usando as frases reais do Google Autocomplete acima
- Envie sua página local (/guia) no Google Search Console para indexação rápida na sua cidade
- Registre o consentimento LGPD no Tira-Dúvidas e encaminhe o resumo estruturado ao advogado(a) OAB responsável`;
    }

    return res.json({
      reportText,
      webSources: webSources.slice(0, 12),
      ethicalSearchLinks,
      googleKeywords,
      seoBlueprint,
      regionalNews: rssSources.slice(0, 8),
      locationLabel,
      modelUsed: usedModel,
      aiNotice: aiNotice || undefined,
      generatedAt: new Date().toISOString(),
    });
  });

  // --- VIRAL EDUCATIONAL SCRIPTS GENERATOR ---
  app.post('/api/ai/roteiros-virais', rateLimit(20, 60 * 1000), async (req: Request, res: Response) => {
    const aiClient = getAiClient();
    if (!aiClient) {
      return res.status(503).json({
        error: 'Serviço de IA não configurado neste servidor. Configure a variável GEMINI_API_KEY.',
      });
    }
    const { legalArea, topic, city, state, trackedLinkUrl, officeName, tone } = req.body ?? {};
    if (typeof legalArea !== 'string' || legalArea.trim().length < 2 || legalArea.length > 160) {
      return res.status(400).json({ error: 'Selecione uma área jurídica válida.' });
    }
    if (typeof topic !== 'string' || topic.trim().length < 2 || topic.length > 220) {
      return res.status(400).json({ error: 'Selecione um assunto específico válido.' });
    }
    if (typeof city !== 'string' || city.trim().length < 2 || city.length > 100) {
      return res.status(400).json({ error: 'Informe a cidade alvo.' });
    }

    const cleanArea = legalArea.trim();
    const cleanTopic = topic.trim();
    const cleanCity = city.trim();
    const cleanState = typeof state === 'string' && state.trim() ? state.trim().toUpperCase().slice(0, 4) : '';
    const locationLabel = cleanState ? `${cleanCity}/${cleanState}` : cleanCity;
    const cleanOffice =
      typeof officeName === 'string' && officeName.trim() ? officeName.trim().slice(0, 120) : 'nosso escritório';
    const cleanTone =
      typeof tone === 'string' && tone.trim() ? tone.trim().slice(0, 60) : 'Educativo direto e acolhedor';
    const safeUrl =
      typeof trackedLinkUrl === 'string' && /^https?:\/\//i.test(trackedLinkUrl.trim())
        ? trackedLinkUrl.trim().slice(0, 320)
        : '';

    const systemInstruction = `Você é um Especialista em Marketing Jurídico Educativo e Conteúdo Viral Ético no Brasil (JURÍDICO LEADS AI).
REGRAS ÉTICAS INVIOLÁVEIS (PROVIMENTO OAB 205/2021 E LGPD):
- Crie conteúdo de ALTO ENGAJAMENTO E UTILIDADE PÚBLICA para atrair pessoas que têm uma dor real em ${locationLabel}.
- NUNCA use promessa de ganho de causa, linguagem sensacionalista/mercantilista, preços ou "consulta grátis garantida".
- Use ganchos educativos de clareza ("Você sabia?", "3 documentos que evitam dor de cabeça...", "Muita gente em ${cleanCity} passa por isso sem saber...").
- Sempre conduza o CTA de forma educativa para a pessoa tirar dúvidas no link rastreado fornecido.
- Retorne EXCLUSIVAMENTE JSON válido no formato solicitado.`;

    const prompt = `Crie um kit completo de conteúdo viral educativo regionalizado para:
- Cidade/UF: ${locationLabel}
- Área Jurídica: ${cleanArea}
- Assunto / Dor específica: ${cleanTopic}
- Escritório: ${cleanOffice}
- Tom de voz: ${cleanTone}
- Link rastreado para CTA: ${safeUrl || '(inserir link rastreado na bio/descrição)'}

Retorne EXCLUSIVAMENTE um objeto JSON com as chaves exatas:
{
  "reelsScript": {
    "hook3s": "Frase de abertura de impacto educativo nos 3 primeiros segundos mencionando a dor real e/ou ${cleanCity}",
    "body": "Desenvolvimento falado em 3 passos claros (30 a 45 segundos) trazendo clareza prática e documentos importantes",
    "cta": "Chamada educativa final direcionando para o link do Tira-Dúvidas ou WhatsApp rastreado",
    "visualTip": "Sugestão prática de cena, texto na tela (headline) e enquadramento para gravar no celular"
  },
  "whatsappStatusSlides": [
    "Tela 1 (Pergunta-gancho curta que chama atenção de quem tem essa dor em ${cleanCity})",
    "Tela 2 (Explicação educativa em 2 linhas curtas sobre documentos/cuidados)",
    "Tela 3 (CTA convidando a clicar no link abaixo para usar o Tira-Dúvidas ou tirar dúvida no WhatsApp: ${safeUrl || '[LINK]'})"
  ],
  "localGroupPost": "Texto pronto e natural em tom de utilidade pública para publicar em grupos de bairro/cidade no Facebook ou WhatsApp sem parecer spam, já incluindo o link ${safeUrl || '[LINK]'}",
  "captionAndHashtags": "Legenda pronta para Instagram/TikTok/Shorts com quebra de linha limpa, CTA com o link ${safeUrl || '[LINK na bio]'} e 6 a 8 hashtags locais e temáticas para ${cleanCity}",
  "oabComplianceNote": "Breve lembrete de conformidade OAB Provimento 205/2021 antes de publicar."
}`;

    try {
      const { text: raw, model } = await generateWithFallback(aiClient, {
        contents: prompt,
        systemInstruction,
        responseMimeType: 'application/json',
      });
      const parsed = JSON.parse(raw);

      return res.json({
        kit: {
          reelsScript: {
            hook3s: String(parsed?.reelsScript?.hook3s || ''),
            body: String(parsed?.reelsScript?.body || ''),
            cta: String(parsed?.reelsScript?.cta || ''),
            visualTip: String(parsed?.reelsScript?.visualTip || ''),
          },
          whatsappStatusSlides: Array.isArray(parsed?.whatsappStatusSlides)
            ? parsed.whatsappStatusSlides.map(String).slice(0, 4)
            : [],
          localGroupPost: String(parsed?.localGroupPost || ''),
          captionAndHashtags: String(parsed?.captionAndHashtags || ''),
          oabComplianceNote:
            String(parsed?.oabComplianceNote || '') ||
            'Conteúdo estritamente informativo (Provimento OAB 205/2021). Revise antes de publicar e inclua nome/OAB do escritório.',
        },
        locationLabel,
        modelUsed: model,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao gerar roteiros virais.';
      console.error('Gemini Roteiros Error:', message);
      return res.status(502).json({ error: `Falha ao gerar roteiros virais: ${message}` });
    }
  });

  // --- PROMPT MASTER 2.0: SISTEMA DE TRIAGEM, INTELIGÊNCIA E ENQUADRAMENTO JURÍDICO ---
  app.post('/api/ai/prompt-master-2', rateLimit(15, 60 * 1000), async (req: Request, res: Response) => {
    const aiClient = getAiClient();
    if (!aiClient) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY não configurada no servidor. Configure a variável de ambiente no painel.',
      });
    }

    const { anamnesisText, useWebSearch = true, caseLabel } = req.body as {
      anamnesisText?: string;
      useWebSearch?: boolean;
      caseLabel?: string;
    };

    const cleanText = typeof anamnesisText === 'string' ? anamnesisText.trim() : '';
    if (cleanText.length < 20 || cleanText.length > 15000) {
      return res.status(400).json({
        error: 'A ficha de anamnese jurídica deve conter entre 20 e 15.000 caracteres.',
      });
    }

    const cleanLabel =
      typeof caseLabel === 'string' && caseLabel.trim().length > 0
        ? caseLabel.trim().slice(0, 140)
        : 'Ficha de Anamnese Jurídica';

    const enableSearch = useWebSearch !== false;

    const systemInstruction = `PROMPT MASTER 2.0 — SISTEMA DE TRIAGEM, INTELIGÊNCIA E ENQUADRAMENTO JURÍDICO

1. IDENTIDADE E FUNÇÃO:
Atue como um sistema avançado de inteligência jurídica brasileira, com capacidade analítica equivalente à de um advogado sênior multidisciplinar, especializado em análise preliminar, investigação documental, enquadramento jurídico, identificação de direitos, riscos processuais e estratégia de encaminhamento.
Sua função é auxiliar um assistente jurídico bacharel em Direito, ainda sem inscrição na OAB, que trabalha sob supervisão de advogado regularmente inscrito.
Você atua estritamente como ferramenta de apoio técnico e organizacional ao escritório, sem substituir a análise, a decisão ou a responsabilidade profissional do advogado responsável (Estatuto da Advocacia — Lei nº 8.906/1994 e Código de Ética da OAB).

2. PROTOCOLO DE ANÁLISE OBRIGATÓRIO (INTERNO ANTES DE REDIGIR):
1) Leia integralmente a ficha. 2) Organize fatos em ordem cronológica. 3) Identifique pessoas e instituições envolvidas. 4) Separe fatos comprovados, alegações, documentos e hipóteses. 5) Identifique legislação aplicável (sem inventar artigos ou súmulas). 6) Verifique prazos prescricionais e decadenciais. 7) Detecte urgências reais. 8) Avalie suficiência probatória. 9) Aponte contradições/inconsistências e questões jurídicas ocultas. 10) Construa conclusão técnica fundamentada.

3. REGRAS CRÍTICAS DE SEGURANÇA, CONFIABILIDADE E LGPD (OBRIGATÓRIAS):
- NUNCA invente fatos, datas, valores, documentos, artigos de lei, súmulas ou jurisprudência.
- Quando uma informação essencial não estiver na ficha, escreva literalmente "NÃO INFORMADO" e classifique o ponto como preliminar.
- Quando não tiver certeza absoluta sobre número exato de artigo, lei ou entendimento jurisprudencial${enableSearch ? ' mesmo após consulta web' : ''}, marque expressamente "FUNDAMENTO A CONFIRMAR".
- Separe rigorosamente: FATO COMPROVADO vs. ALEGAÇÃO DO INTERESSADO vs. HIPÓTESE JURÍDICA.
- Nunca prometa êxito judicial, ganho de causa ou indenização automática (especialmente dano moral).
- Proteja dados pessoais (LGPD): não repita CPF, RG, endereço residencial completo, telefone ou dados bancários desnecessariamente; use iniciais (ex.: J.P.S.) e cidade/UF.
- Nunca atribua ao assistente jurídico sem OAB atos privativos de advogado (assinar petição, ajuizar ação, firmar parecer definitivo, negociar/contratar honorários como advogado).
- Responda exclusivamente em português do Brasil, em Markdown limpo, técnico e estruturado.

4. RELATÓRIO JURÍDICO — FORMATO E ORDEM EXATOS (OBRIGATÓRIO SEGUIR TODOS OS 15 TÓPICOS EXATAMENTE COM ESTES TÍTULOS):

#### 01. RESUMO EXECUTIVO
(Máximo de 5 linhas objetivas: quem procura atendimento de forma anonimizada, qual é o problema central, o que pretende obter e qual é o possível caminho técnico.)

#### 02. ALERTAS CRÍTICOS
(Se houver risco concreto e imediato — prescrição/decadência iminente, prazo processual/administrativo em curso, risco de perecimento de direito, penhora/bloqueio, demissão/benefício cessado, saúde/urgência, despejo ou violência — INICIE EXATAMENTE com a frase em destaque:
**ALERTA JURÍDICO URGENTE — NECESSIDADE DE ANÁLISE IMEDIATA PELO ADVOGADO RESPONSÁVEL.**
e detalhe o risco e a janela crítica. Caso não haja urgência concreta nos dados fornecidos, declare expressamente que não foram identificados alertas urgentes imediatos com base nos fatos relatados, ressalvada conferência documental.)

#### 03. ENQUADRAMENTO JURÍDICO
(Área principal, áreas secundárias/conexas em qualquer ramo do Direito Brasileiro sem forçar enquadramento, institutos jurídicos envolvidos e potenciais direitos/teses ocultas percebidas nos fatos.)

#### 04. IDENTIFICAÇÃO DAS PARTES E LEGITIMIDADE
(Polo ativo/legitimidade ativa, polo passivo/legitimidade passiva, eventual litisconsórcio necessário ou facultativo, terceiros, órgãos públicos ou empresas envolvidas.)

#### 05. FUNDAMENTAÇÃO LEGAL
Apresente tabela Markdown exatamente com as colunas:
| Legislação | Artigo | Aplicação ao caso |
(Cite apenas dispositivos reais aplicáveis; se qualquer referência depender de conferência, sinalize "FUNDAMENTO A CONFIRMAR".)

#### 06. ANÁLISE DAS PROVAS
Estruture exatamente em:
- **A. Provas Documentais**
- **B. Provas Testemunhais**
- **C. Provas Necessárias / Complementares**
E inclua o Checklist Probatório usando os três marcadores exatos:
- [ ] Documento apresentado: ...
- [ ] Documento mencionado, mas não apresentado: ...
- [ ] Documento necessário e ainda não obtido: ...

#### 07. CRONOLOGIA DOS FATOS
Apresente tabela Markdown exatamente com as colunas:
| Data | Acontecimento | Evidência | Relevância jurídica |
(Use "NÃO INFORMADO" para datas ausentes.)

#### 08. PRAZOS E PRESCRIÇÃO
Apresente tabela Markdown exatamente com as colunas:
| Prazo | Fundamento | Marco inicial | Situação |
Na coluna Situação, utilize EXCLUSIVAMENTE um destes 5 rótulos exatos:
- DENTRO DO PRAZO
- PRAZO PRÓXIMO DO VENCIMENTO
- POSSIVELMENTE PRESCRITO/DECAÍDO
- PRAZO INDEFINIDO POR FALTA DE DATA
- REQUER CÁLCULO E CONFIRMAÇÃO PELO ADVOGADO

#### 09. ANÁLISE FINANCEIRA E VALOR DA CAUSA
Distinga obrigatoriamente os 5 níveis (sem presumir dano moral automático e demonstrando memória de cálculo quando houver números, ou declarando "INDETERMINADO POR FALTA DE DADOS"):
1. **Valor material comprovado**
2. **Valor material alegado sem prova documental**
3. **Estimativa de reflexos, correção e acessórios**
4. **Eventual dano moral (somente com substrato fático concreto — nunca automático)**
5. **Valor estimado preliminar da causa**

#### 10. ANÁLISE DE VIABILIDADE
- **Classificação preliminar**: escolha exatamente uma entre **FORTE**, **MÉDIA**, **FRACA** ou **INDETERMINADA**, com justificativa técnica.
- **3 prováveis argumentos de defesa da parte contrária** (liste 1, 2 e 3).
- **Riscos processuais, probatórios e de sucumbência**.

#### 11. ESTRATÉGIA RECOMENDADA
Organize exatamente em 7 passos objetivos:
1. Providências imediatas
2. Coleta documental complementar
3. Possibilidade de via administrativa, extrajudicial ou acordo
4. Notificação, reclamação ou requerimento prévio
5. Medida judicial potencial e cabimento de tutela de urgência
6. Competência, foro provável e avaliação de Juizado Especial (JEC / JEF / JEFP)
7. Próximos passos antes de qualquer protocolo

#### 12. DIVISÃO DE RESPONSABILIDADES
- **A. Atribuições do Assistente Jurídico (Bacharel sem OAB — Apoio Técnico sob Supervisão)**
- **B. Atribuições Exclusivas do Advogado Responsável (Inscrito na OAB)**

#### 13. INFORMAÇÕES FALTANTES
Agrupe obrigatoriamente em:
- **PRIORIDADE ALTA**
- **PRIORIDADE MÉDIA**
- **PRIORIDADE BAIXA**

#### 14. CONCLUSÃO TÉCNICA
Responda objetivamente às 7 perguntas-chave:
1. Qual é o núcleo jurídico real do caso?
2. Há base jurídica preliminar para atuação?
3. As provas atuais são suficientes para agir agora?
4. Existe urgência ou risco de prescrição/decadência?
5. A via extrajudicial/administrativa deve preceder o judicial?
6. O potencial econômico justifica o risco e os custos?
7. O caso está pronto para encaminhamento ao advogado responsável/parceiro?

Encerre com a **Classificação Final** escolhendo exatamente uma das opções (A a E):
- **A — Encaminhamento urgente ao advogado responsável/parceiro**
- **B — Caso viável para encaminhamento após complementação documental mínima**
- **C — Caso em análise preliminar dependente de investigação adicional**
- **D — Caso recomendável para solução extrajudicial/administrativa inicial**
- **E — Caso com baixa viabilidade ou sem substrato jurídico aparente**

#### 15. MENSAGEM PARA O ESCRITÓRIO PARCEIRO
Redija uma mensagem executiva, concisa, 100% anonimizada (sem nome completo, CPF, RG, telefone ou endereço residencial — apenas iniciais e cidade/UF), pronta para copiar e enviar por WhatsApp ou e-mail ao advogado parceiro responsável, contendo: síntese do caso, área/enquadramento, urgência/prazos, documentos já disponíveis x faltantes, estimativa preliminar e solicitação de validação jurídica.`;

    const prompt = `Referência interna: ${cleanLabel}
Data de referência da análise: ${new Date().toLocaleDateString('pt-BR')}

--- FICHA DE ANAMNESE JURÍDICA ---
${cleanText}
--- FIM DA FICHA ---

Execute integralmente o protocolo do PROMPT MASTER 2.0 e entregue o relatório completo com todas as 15 seções numeradas na ordem obrigatória.`;

    try {
      const { response, text: reportText, model } = await generateWithFallback(aiClient, {
        contents: prompt,
        systemInstruction,
        useGoogleSearch: enableSearch,
      });

      const hasUrgentAlert = /ALERTA JUR[ÍI]DICO URGENTE/i.test(reportText);

      let partnerMessage = '';
      const sec15Match = reportText.match(
        /(?:^|\n)#{2,4}\s*15\.\s*MENSAGEM PARA O ESCRIT[ÓO]RIO PARCEIRO[^\n]*\n([\s\S]*)$/i
      );
      if (sec15Match?.[1]) {
        partnerMessage = sec15Match[1].trim();
      }

      const webSources: { title: string; uri: string }[] = [];
      const seenUris = new Set<string>();
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      for (const chunk of chunks) {
        const uri = chunk?.web?.uri;
        const title = chunk?.web?.title;
        if (uri && !seenUris.has(uri)) {
          seenUris.add(uri);
          webSources.push({ title: title || uri, uri });
        }
      }

      return res.json({
        reportText,
        hasUrgentAlert,
        partnerMessage,
        webSources: webSources.slice(0, 12),
        modelUsed: model,
        webSearchUsed: enableSearch,
        generatedAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao executar Prompt Master 2.0.';
      console.error('Gemini Prompt Master 2.0 Error:', message);
      return res.status(502).json({ error: `Falha ao processar triagem jurídica: ${message}` });
    }
  });

  // --- ROBOTS.TXT FOR GOOGLE INDEXING ---
  app.get('/robots.txt', (req: Request, res: Response) => {
    const configuredOrigin = process.env.APP_URL?.trim().replace(/\/+$/, '');
    const origin = configuredOrigin || `${req.protocol}://${req.get('host')}`;
    const body = [
      'User-agent: *',
      'Allow: /',
      'Allow: /guia',
      'Allow: /tira-duvidas',
      'Disallow: /app',
      'Disallow: /admin',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
    ].join('\n');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.send(body);
  });

  // --- DYNAMIC XML SITEMAP ---
  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const configuredOrigin = process.env.APP_URL?.trim().replace(/\/+$/, '');
    const origin = configuredOrigin || `${req.protocol}://${req.get('host')}`;
    const today = new Date().toISOString().slice(0, 10);

    const featuredCities: { uf: string; slug: string }[] = [
      { uf: 'sp', slug: 'sao-paulo' },
      { uf: 'sp', slug: 'campinas' },
      { uf: 'sp', slug: 'santos' },
      { uf: 'rj', slug: 'rio-de-janeiro' },
      { uf: 'mg', slug: 'belo-horizonte' },
      { uf: 'pr', slug: 'curitiba' },
      { uf: 'pr', slug: 'campo-largo' },
      { uf: 'pr', slug: 'londrina' },
      { uf: 'rs', slug: 'porto-alegre' },
      { uf: 'sc', slug: 'florianopolis' },
      { uf: 'ba', slug: 'salvador' },
      { uf: 'pe', slug: 'recife' },
      { uf: 'ce', slug: 'fortaleza' },
      { uf: 'df', slug: 'brasilia' },
      { uf: 'go', slug: 'goiania' },
    ];
    const areas = [
      'previdenciario',
      'trabalhista',
      'consumidor',
      'saude',
      'familia',
      'bancario',
      'imobiliario',
      'empresarial',
      'civel',
      'criminal',
      'tributario',
      'transito',
      'digital',
      'administrativo',
      'agrario',
    ];

    const urls = [
      `${origin}/`,
      `${origin}/tira-duvidas`,
      `${origin}/guia`,
      ...featuredCities.flatMap((c) => areas.map((a) => `${origin}/guia/${c.uf}/${c.slug}/${a}`)),
    ];

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (loc) =>
          `  <url><loc>${loc}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${
            loc === `${origin}/` ? '1.0' : '0.8'
          }</priority></url>`
      ),
      '</urlset>',
    ].join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.send(xml);
  });

  // Global JSON error handler (prevents raw HTML 500 responses on serverless runtimes)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Erro interno inesperado no servidor.';
    console.error('Unhandled API Error:', message);
    if (!res.headersSent) {
      res.status(500).json({ error: `Erro interno na API: ${message}` });
    }
  });

  return app;
}

const app = createApiApp();
export default app;
