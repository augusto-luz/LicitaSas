# Licita SaaS — Fase 1 (Curadoria de Editais)

Micro-SaaS de curadoria de licitações públicas brasileiras. Este scaffold
implementa **apenas a Fase 1**, conforme solicitado — Fases 2 (análise com IA)
e 3 (onboarding/regularização) têm apenas as tabelas de banco já modeladas,
prontas para implementação futura.

## O que já está implementado

- ✅ Schema completo do banco (Prisma) com todas as tabelas do briefing
- ✅ Autenticação (NextAuth: magic link + Google), sessão JWT de 15 min
- ✅ RBAC (admin/user/trial) e proteção contra brute force de login
- ✅ Rate limiting (Upstash Redis) com os limites exatos especificados,
  headers `X-RateLimit-*` e resposta 429 padronizada
- ✅ Headers de segurança (CSP, HSTS, X-Frame-Options, etc.) no `next.config.js`
- ✅ Validação de entrada com Zod em todas as rotas + sanitização com DOMPurify
- ✅ Criptografia a nível de coluna (AES-256-GCM) para CNPJ/telefone
- ✅ Scraper do PNCP/ComprasNet via API oficial de dados abertos, rodando em
  Vercel Cron a cada 6h, com deduplicação por `link_original`
- ✅ Notificação diária por e-mail (Resend) para editais que casam com o
  perfil do usuário (CNAEs + UF)
- ✅ Exclusão de conta (LGPD) e job de anonimização de inativos (12 meses) +
  purga de audit logs (90 dias)
- ✅ Dashboard básico e tela de login

## Fase 2 — Análise com IA (implementada)

- ✅ Upload de PDF (`multipart/form-data`) ou análise por link — extração de
  texto via `pdf-parse` (PDF) ou `cheerio` (páginas HTML), com limite de 15MB
  e truncamento a ~60k caracteres para controlar custo
- ✅ Extração estruturada via GPT-4o-mini (`response_format: json_object`):
  prazos, documentos exigidos, requisitos técnicos, critérios de
  desclassificação, sugestão de preço base e riscos — schema em
  `src/lib/analise/types.ts`
- ✅ Rate limit por plano já aplicado na rota (`getAnaliseLimiter`): 5/h Lite,
  20/h Pro, 50/h Premium; **plano TRIAL não tem acesso** (retorna 402)
- ✅ Custo real da chamada calculado a partir do `usage` da OpenAI e
  registrado em `analises.custo_api_usd`
- ✅ Páginas `/analises` (upload + histórico) e `/analises/[id]` (checklist
  interativo, cronograma visual, sugestão de preço, riscos)
- ✅ Análises "avulsas" (link externo fora da base de editais) criam
  automaticamente um registro mínimo em `editais` para manter integridade

### Observações importantes da Fase 2

- O prompt (`src/lib/analise/prompts.ts`) instrui o modelo a **nunca inventar
  dados** e a marcar `confianca_extracao` honestamente — ainda assim, a
  extração de LLM pode errar; o disclaimer no frontend deixa isso explícito.
- Os preços do GPT-4o-mini em `src/lib/analise/openai.ts` são aproximados —
  confira a tabela de preços vigente da OpenAI antes de usar os números para
  faturamento/cobrança real do usuário.
- Falta persistir o estado do checklist de documentos marcados pelo usuário
  (hoje os checkboxes na página de detalhe não salvam estado — é um bom
  próximo passo junto com a Fase 3, que reaproveita esse checklist).

## Fase 3 — Onboarding e Regularização (implementada)

- ✅ Catálogo de itens de regularização (`src/lib/regularizacao/catalogo.ts`):
  SICAF, certidões federais/estaduais/municipais/trabalhistas, FGTS, contrato
  social, balanço patrimonial, atestados de capacidade técnica, certificado
  digital — **filtrado automaticamente pelo porte da empresa** (ex: balanço
  patrimonial só aparece para EPP/Médio/Grande, declaração ME/EPP só para
  MEI/ME/EPP)
- ✅ Checklist interativo (`/regularizacao`) com progresso persistido por
  usuário e barra de progresso agregada
- ✅ Cadastro de certidões com data de vencimento (`/certidoes`), status
  calculado automaticamente (válida / vencendo em ≤15 dias / vencida)
- ✅ Cron diário (`/api/cron/lembretes-certidoes`) que envia e-mail para
  certidões vencendo ou vencidas, sem duplicar o envio no mesmo dia
  (campo `ultimo_lembrete`)
- ✅ Renovar uma certidão (`PUT /api/certidoes/:id`) reinicia o ciclo de
  lembretes automaticamente

### Observações importantes da Fase 3

- O catálogo de regularização é um **guia geral**, não uma lista exaustiva —
  cada edital pode exigir documentos adicionais específicos; isso já fica
  coberto pela Fase 2 (checklist gerado por IA a partir do edital específico).
  Vale futuramente linkar os dois: ao concluir uma análise de IA, sugerir
  itens do catálogo que ainda estão pendentes.
- O prazo de alerta "vencendo em breve" está fixo em 15 dias
  (`DIAS_ALERTA_VENCENDO` em `src/lib/regularizacao/statusCertidao.ts`) — fácil
  de tornar configurável por usuário/plano no futuro.

## Finalização — Stripe, WhatsApp, perfil e páginas públicas (implementado)

- ✅ **Checkout do Stripe** (`/api/checkout`): cria sessão de assinatura para
  Lite/Pro/Premium, reaproveitando o customer existente quando houver
- ✅ **Webhook do Stripe** (`/api/webhooks/stripe`): trata
  `checkout.session.completed` (ativa plano), `customer.subscription.updated`
  (sincroniza status/plano, rebaixa para TRIAL se inadimplente/cancelado),
  `customer.subscription.deleted` e `invoice.payment_failed` — assinatura do
  payload sempre validada antes de processar
- ✅ **WhatsApp Business** (`src/lib/notifications/whatsapp.ts`): envio via
  Meta Cloud API por template pré-aprovado, opt-in por usuário
  (`notificarWhatsapp` no perfil), best-effort no cron diário (falha no
  WhatsApp nunca bloqueia o e-mail nem quebra o lote de outros usuários)
- ✅ **Formulário de perfil** (`/perfil`): CNPJ, telefone, CNAEs, UFs de
  interesse, porte, opt-in de WhatsApp e consentimento LGPD explícito
- ✅ **Página de preços** (`/precos`) com botões de checkout por plano
- ✅ **Landing page** (`/`), navegação global adaptada à sessão
  (`src/components/Nav.tsx`), e páginas de Termos/Privacidade (placeholders
  — ver aviso abaixo)

### Avisos importantes desta etapa final

- **Termos de Uso e Política de Privacidade são placeholders.** O texto
  gerado cobre a estrutura exigida pela LGPD (dados coletados, finalidade,
  retenção, direitos do titular), mas **precisa ser revisado por um
  advogado** antes do lançamento — isso não é aconselhamento jurídico.
- O template do WhatsApp (`editais_diarios`) precisa ser criado e aprovado no
  Meta Business Manager antes de funcionar em produção — mensagens fora da
  janela de 24h só podem ser enviadas via template aprovado.
- Depois de configurar os preços no Stripe, rode o webhook localmente com a
  Stripe CLI (`stripe listen --forward-to localhost:3000/api/webhooks/stripe`)
  para testar o fluxo de assinatura antes de ir para produção.

## Como o dono/administrador obtém acesso total

O app **não dá acesso total automaticamente** para ninguém, nem para quem
criou o projeto — isso é proposital: todo upgrade de plano passa pelo Stripe
por padrão. Para você, como dono da ferramenta, ter acesso total sem pagar a
si mesmo via Stripe:

1. Faça login normalmente pela tela `/login` (magic link ou Google) — isso
   cria seu registro na tabela `users` com plano `TRIAL`.
2. Rode o script de promoção (localmente, apontando `DATABASE_URL` para o
   banco de produção se for o caso):
   ```bash
   npm run admin:grant -- seuemail@dominio.com
   ```
   Isso define `role = ADMIN` e `plano = PREMIUM` diretamente no banco.
3. Pronto — com `role = ADMIN` você tem:
   - Bypass do paywall de análise com IA (funciona mesmo se o campo `plano`
     nunca tiver sido setado por um pagamento real)
   - O limite de análises por hora mais alto (equivalente ao Premium)
   - Badge "Admin (acesso total)" no dashboard em vez do nome do plano

### Por que assim, e não um botão "virar admin" no app

Colocar esse tipo de escalonamento de privilégio dentro da aplicação web
(uma rota, um botão, uma variável de ambiente lida em runtime) cria uma
superfície de ataque: se alguém descobrir a rota ou a env var, promove a
própria conta. Fazer isso via script que só roda com acesso direto ao
`DATABASE_URL` (ou seja, quem já tem acesso de infraestrutura) é a prática
recomendada para esse tipo de "conta mestra".

### Coisas a ter em mente com uma conta ADMIN

- O rate limiting geral do middleware (`/api/*`, 60 req/min autenticado)
  continua valendo para admins — é proteção contra bugs/loops, não só
  contra abuso, então não recomendo isentar.
- O cron de retenção de dados (`retencao-dados`) anonimiza contas inativas
  há 12 meses — isso vale para qualquer `status = ATIVO`, incluindo admins.
  Se você usar a conta raramente, ajuste esse cron para pular usuários
  `role = ADMIN` antes de rodar em produção por muito tempo.
- Se um dia você quiser um painel `/admin` de verdade (ver todos os
  usuários, forçar reprocessamento do scraper, etc.), o helper
  `requireRole(user, ["ADMIN"])` em `src/lib/session.ts` já existe pronto
  para proteger essas rotas — é só criar as páginas/rotas e chamá-lo.

## O que ainda fica fora do escopo deste scaffold (decisão consciente)

Estes itens dependem de decisões de negócio/infraestrutura específicas que
não dá para "adivinhar" num scaffold — ficam como próximos passos reais:

- Scrapers de Diários Oficiais estaduais (formato varia por estado; comece
  pelos 3-5 estados de maior volume de licitações para o seu público-alvo)
- Upload/anexo do arquivo real da certidão (precisaria de um bucket, ex.
  Vercel Blob ou S3-compatible)
- Ligar o checklist de documentos gerado pela IA (por edital) ao catálogo
  geral de regularização, para não haver retrabalho entre os dois módulos
- Testes automatizados (unitários e E2E) e teste de carga dos rate limits
  antes do lançamento — recomenda-se Vitest + Playwright
- Página de gerenciamento de assinatura (trocar/cancelar plano) — hoje só
  existe o checkout inicial; o Stripe Billing Portal resolve isso com pouco
  código adicional (`stripe.billingPortal.sessions.create`)

## Setup local

```bash
npm install
cp .env.example .env       # preencha com suas credenciais reais
npx prisma generate
npx prisma db push         # cria as tabelas no Neon
npm run dev
```

### Variáveis obrigatórias para rodar localmente

| Variável | Onde obter |
|---|---|
| `DATABASE_URL` | Painel da Neon (connection string "pooled") |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32` |
| `COLUMN_ENCRYPTION_KEY` | `openssl rand -hex 32` |
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Painel da Upstash (ou Vercel KV) |
| `EMAIL_SERVER` / `RESEND_API_KEY` | Painel da Resend |
| `GOOGLE_CLIENT_ID` / `SECRET` | Google Cloud Console |
| `CRON_SECRET` | qualquer string aleatória longa |

## Deploy na Vercel

1. Conecte o repositório na Vercel.
2. Configure **todas** as variáveis de ambiente do `.env.example` no painel
   do projeto (nunca no código-fonte).
3. Os cron jobs (`vercel.json`) são ativados automaticamente no deploy —
   confirme no plano da Vercel se cron jobs estão disponíveis (Hobby tem
   limite de execuções).
4. Rode `npx prisma db push` (ou configure uma migration de deploy) contra o
   banco de produção antes do primeiro acesso.
5. Ative o Vercel WAF e o Vercel Analytics no painel do projeto.
6. Configure o Sentry (`SENTRY_DSN`) para monitoramento de erros/acessos suspeitos.

## Checklist de segurança antes de lançar

- [ ] `COLUMN_ENCRYPTION_KEY` gerada e guardada com backup seguro (perdê-la
      torna os dados cifrados irrecuperáveis)
- [ ] Point-in-time recovery habilitado no Neon
- [ ] Teste de carga nos endpoints com rate limiting (`/api/editais`,
      `/api/perfil`) para validar os limites sob concorrência real
- [ ] Revisão do CSP em `next.config.js` caso novos domínios de terceiros
      sejam adicionados (Stripe.js, etc.)
- [ ] Termos de uso e política de privacidade publicados e linkados no
      cadastro (consentimento LGPD)
- [ ] Confirmar estrutura real do payload da API do PNCP antes de colocar o
      scraper em produção — os campos em `comprasnet.ts` estão marcados como
      "ajustar conforme resposta real da API"

## Estrutura de pastas

```
src/
  app/
    api/
      auth/[...nextauth]/   # NextAuth
      editais/              # listagem + filtros
      favoritos/            # marcar status de edital
      perfil/               # CRUD do perfil da empresa
      conta/excluir/        # exclusão LGPD
      cron/                 # scraper, notificações, retenção de dados
    dashboard/              # painel do usuário
    login/                  # tela de login
  lib/
    auth.ts                 # config NextAuth + brute force
    crypto.ts               # AES-256-GCM p/ colunas sensíveis
    db.ts                   # Prisma client
    rateLimit.ts            # limites via Upstash
    session.ts              # helpers de sessão/RBAC
    validation.ts           # schemas Zod
    scraper/                # scrapers + orquestrador
    notifications/          # e-mail (Resend)
  middleware.ts             # rate limiting global (rotas /api/*)
prisma/schema.prisma        # schema completo do banco
vercel.json                 # cron jobs
```
