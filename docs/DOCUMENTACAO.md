# JURÍDICO LEADS AI — Documentação Técnica e Manuais

## 1. Arquitetura Geral
- **Frontend**: React 19 + TypeScript + Tailwind CSS v4 + Recharts + jsPDF + React Router.
- **Backend (`server.ts`)**: Express + Vite middleware (dev) / static `dist/` (prod), integração exclusiva server-side com Gemini (`@google/genai`, modelo `gemini-4-hydrogen`), autenticação administrativa com `crypto.scryptSync` + tokens Bearer assinados com HMAC-SHA256 em memória e rate limiting.
- **Banco Ativo**: Firebase Firestore Enterprise + Firebase Authentication, com regras multi-tenant endurecidas em `firestore.rules` (validado com `@firebase/eslint-plugin-security-rules`) e blueprint em `firebase-blueprint.json`.
- **Schema PostgreSQL + RLS**: Entregável completo em `supabase/migrations/001_multitenant_rls.sql` (28 tabelas com `clients`, `legal_cases`, `leads`, `organizations`, `memberships`, `profiles`, índices, triggers e políticas RLS por `organization_id`).

## 2. Instalação e Variáveis de Ambiente
1. Copie `.env.example` para `.env` e configure `GEMINI_API_KEY` e `ADMIN_PASSWORD` (no AI Studio, utilize o painel **Settings > Secrets**).
2. Instale dependências: `npm install`.
3. Desenvolvimento: `npm run dev` (porta `3000`).
4. Produção: `npm run build && npm run start`.
5. Para aplicar o schema PostgreSQL no Supabase: execute `supabase/migrations/001_multitenant_rls.sql` no SQL Editor do projeto Supabase.

## 3. APIs Internas (`/api/*`)
- `POST /api/admin/auth/login` — Autentica administrador master (`marcellospropaganda@gmail.com`) via scrypt e retorna token Bearer em memória.
- `POST /api/admin/auth/reset-password` — Redefine a senha administrativa (exige Bearer token válido e senha atual).
- `GET /api/admin/auth/session` — Valida sessão administrativa ativa.
- `POST /api/admin/auth/logout` — Revoga token administrativo.
- `POST /api/ai/assist` — Executa os assistentes `PREVIDENCIÁRIO AI`, `TRABALHISTA AI` e `AGÊNCIA AI` com diretrizes éticas OAB (Provimento 205/2021).
- `GET /api/deliverables/sql` — Retorna o SQL PostgreSQL RLS e `firestore.rules` para usuários autenticados no `/admin`.

## 4. Manual do Administrador (`/admin`)
- Acesse `/admin` com `marcellospropaganda@gmail.com` e a senha inicial configurada; redefina imediatamente em **Configurações & Senha**.
- Conecte a conta Google (`marcellospropaganda@gmail.com`) para gravar escritórios, planos (`STARTER R$ 49,90`, `PRO R$ 99,90`, `BUSINESS R$ 199,90`), assinaturas e solicitações de demonstração no Firestore.
- Utilize o botão **Criar 2 Escritórios de Teste** e **Testar Bloqueio Cruzado** para validar o isolamento multiempresa.

## 5. Manual do Escritório (`/app`)
- Entre em `/login` com Firebase Auth (Google) e selecione o escritório no topo.
- Gerencie contatos no **CRM Kanban (7 etapas)**, registre triagens em **Previdenciário** e **Trabalhista**, gere resumos administrativos em **IA Jurídica**, publique páginas em **Landing Pages (`/lp/:slug`)**, acompanhe **Campanhas**, exporte **Relatórios CSV/PDF** e mantenha **LGPD & Auditoria**.

## 6. Checklist de Segurança e Conformidade
- [x] Isolamento multiempresa rigoroso por `organizationId` (Firestore Rules + PostgreSQL RLS).
- [x] Sem segredos ou chaves de IA no frontend.
- [x] Sem promessas de resultados jurídicos ou pareceres automáticos.
- [x] Integrações externas não configuradas claramente sinalizadas como *"Integração não configurada"*.
- [x] Exportação real CSV e PDF a partir dos dados do banco.
