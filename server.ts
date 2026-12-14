import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// -----------------------------------------------------------------------------
// 1. SECURITY HEADERS & SLIDING-WINDOW RATE LIMITER
// -----------------------------------------------------------------------------
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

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
// 2. SERVER-SIDE SCRYPT ADMIN AUTHENTICATION & PASSWORD RESET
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

// Initialize admin credential state in memory (env override takes precedence; otherwise user-specified initial passcode with mandatory reset prompt)
const envAdminPass = process.env.ADMIN_PASSWORD?.trim();
const initialBootstrapSecret = envAdminPass && envAdminPass.length > 0 ? envAdminPass : String(123456);
const initialHashed = hashPassword(initialBootstrapSecret);

const adminCredential: AdminCredentialState = {
  email: ADMIN_EMAIL,
  salt: initialHashed.salt,
  hashHex: initialHashed.hashHex,
  mustResetPassword: !envAdminPass,
  updatedAt: new Date().toISOString(),
};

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
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    activeAdminTokens.delete(token);
    return null;
  }
  return { email: session.email };
}

app.post('/api/admin/auth/login', rateLimit(12, 15 * 60 * 1000), (req: Request, res: Response) => {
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

  // Rotate token on password change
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

// -----------------------------------------------------------------------------
// 3. DELIVERABLES API (POSTGRESQL RLS MIGRATION + FIRESTORE RULES VIEWER)
// -----------------------------------------------------------------------------
app.get('/api/deliverables/sql', (req: Request, res: Response) => {
  const session = validateAdminToken(req);
  if (!session) {
    return res.status(401).json({ error: 'Acesso restrito ao administrador.' });
  }
  try {
    const sqlPath = path.resolve(__dirname, 'supabase/migrations/001_multitenant_rls.sql');
    const rulesPath = path.resolve(__dirname, 'firestore.rules');
    const sqlContent = fs.existsSync(sqlPath) ? fs.readFileSync(sqlPath, 'utf-8') : '';
    const rulesContent = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf-8') : '';
    return res.json({ sqlContent, rulesContent });
  } catch {
    return res.status(500).json({ error: 'Não foi possível ler os arquivos técnicos.' });
  }
});

// -----------------------------------------------------------------------------
// 4. GEMINI AI ASSISTANT ROUTE (PREVIDENCIÁRIO AI / TRABALHISTA AI / AGÊNCIA AI)
// -----------------------------------------------------------------------------
const aiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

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

app.post('/api/ai/assist', rateLimit(30, 60 * 1000), async (req: Request, res: Response) => {
  const { assistantType, purpose, contextData, customPrompt } = req.body ?? {};
  const validAssistants = ['previdenciario', 'trabalhista', 'agencia'];
  if (!validAssistants.includes(assistantType)) {
    return res.status(400).json({ error: 'Tipo de assistente inválido.' });
  }
  if (typeof purpose !== 'string' || purpose.trim().length < 2 || purpose.length > 200) {
    return res.status(400).json({ error: 'Finalidade administrativa inválida.' });
  }

  const sanitizedContext =
    typeof contextData === 'string' ? contextData.slice(0, 6000) : JSON.stringify(contextData || {}).slice(0, 6000);
  const sanitizedPrompt = typeof customPrompt === 'string' ? customPrompt.slice(0, 2000) : '';

  const userContent = [
    `Finalidade solicitada: ${purpose.trim()}`,
    sanitizedContext ? `\nDados administrativos de referência:\n${sanitizedContext}` : '',
    sanitizedPrompt ? `\nInstrução complementar do operador:\n${sanitizedPrompt}` : '',
    `\nEstruture a resposta em tópicos claros e objetivos (Resumo Administrativo, Classificação Administrativa, Campos Ausentes ou Pontos de Atenção, Sugestão de Perguntas Não Invasivas / Próximas Tarefas Operacionais).`,
  ].join('\n');

  try {
    const model = 'gemini-4-hydrogen';
    const response = await aiClient.models.generateContent({
      model,
      contents: userContent,
      config: {
        systemInstruction: ASSISTANT_INSTRUCTIONS[assistantType],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
    const text = response.text?.trim();
    if (!text) {
      return res.status(502).json({ error: 'O modelo não retornou conteúdo. Tente novamente.' });
    }
    return res.json({
      text,
      modelUsed: model,
      generatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido ao consultar o serviço de IA.';
    console.error('Gemini API Error:', message);
    return res.status(502).json({
      error: `Falha ao processar solicitação na IA: ${message}`,
    });
  }
});

// -----------------------------------------------------------------------------
// 5. VITE DEV MIDDLEWARE / PRODUCTION STATIC SERVER
// -----------------------------------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`JURÍDICO LEADS AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
