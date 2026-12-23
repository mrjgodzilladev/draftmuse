# Draftmuse

**Workspace de comissões para artistas e estúdios.** O Draftmuse reúne comissões, clientes, serviços e capacidade, solicitações, briefings, propostas versionadas, entregas e revisões, portal do cliente somente leitura, configurações e backup em um só workspace.

> **Estado: pré-alpha.** Este é um snapshot de desenvolvimento, não um release. Nada aqui está pronto para produção e nenhum dado de cliente real deve ser usado. A autenticação **não** foi promovida; a interface do produto usa fixtures sintéticas em memória e uma rota experimental protegida exercita persistência em PostgreSQL.

## O que funciona

- Aplicação SvelteKit 3 / Svelte 5 com 19 rotas navegáveis do produto.
- As dez áreas do MVP: Commission Board, Clientes, Serviços e Vagas, Solicitações, Briefings, Propostas Versionadas, Entregas e Revisões, Portal do Cliente, Segurança e Configurações, Backup e Portabilidade.
- Oito jornadas integradas (`/journeys`).
- Design system com 38 famílias de componentes e 133 tokens, com galeria real (`/design/components`).
- Três direções visuais sobre a mesma base: **E1 Precision Workspace**, **E2 Creative Atelier** e **E3 Draftmuse Signature**, escolhidas em runtime por `PUBLIC_DRAFTMUSE_VARIANT`.
- Portal do cliente nos estados ativo, expirado, revogado e inexistente, sem vazar dados do workspace.
- Exportação local em JSON no backup. Valores em moedas diferentes nunca são somados.
- Catálogos PT-BR e EN via Paraglide (migração parcial).
- Rota de laboratório protegida (`/lab/flow`) que exercita persistência em PostgreSQL, autorização por workspace, reserva concorrente de capacidade e clientes/comissões/projetos persistidos com versão otimista e auditoria. Ela responde 404 em builds de produção e não faz parte da experiência do produto.

## O que ainda não é real

- As telas do produto não têm banco, persistência, upload real, pagamentos, e-mail nem conta de cliente.
- Autenticação e autorização não estão integradas ao produto em execução. A candidata própria existe só no laboratório e está **bloqueada** até revisão humana independente, MFA e TLS de implantação.
- O Docker Compose nunca rodou em daemon real.
- Sem deploy de produção, métricas de campo, validação com leitores de tela ou pessoas com deficiência.
- Todos os dados são sintéticos. Nenhuma afirmação comercial se baseia neles.

## Stack

SvelteKit 3 · Svelte 5 · TypeScript (strict) · Vite 8 · adapter-node 6 · Paraglide 3.5 (i18n) · ícones Lucide · Drizzle ORM · PostgreSQL 18 · Vitest · Playwright · axe-core.

## Estrutura do repositório

```text
app/            a aplicação (SvelteKit, testes, migrações, scripts)
.github/        workflow de CI
docs/           documentação pública
```

## Instalação e execução

```bash
cd app
npm ci
npm run dev          # http://127.0.0.1:5173
```

Build de produção:

```bash
npm run build
PORT=3000 HOST=127.0.0.1 node build
```

Direção visual (padrão `d1`):

```bash
PORT=3001 HOST=127.0.0.1 PUBLIC_DRAFTMUSE_VARIANT=e1 node build
PORT=3002 HOST=127.0.0.1 PUBLIC_DRAFTMUSE_VARIANT=e2 node build
PORT=3003 HOST=127.0.0.1 PUBLIC_DRAFTMUSE_VARIANT=e3 node build
```

## Testes

```bash
cd app
npm run check             # svelte-check
npx vitest run            # testes unitários
npm run test:integration  # testes PostgreSQL (requer banco descartável)
npx playwright test       # e2e (requer navegadores do Playwright)
```

Instruções do PostgreSQL descartável estão no README em inglês. Nunca aponte esses scripts para um banco real: o seed trunca tabelas.

## Documentação

- `docs/ARCHITECTURE.md` — módulos, modelo de dados, autorização e testes.
- `ROADMAP.md` — planejado e bloqueios.
- `SECURITY.md` — postura de segurança e como reportar.
- `CONTRIBUTING.md` — como o trabalho é feito.

## Licença e nome

O código é licenciado sob Apache-2.0 (`LICENSE`). "Draftmuse" é um nome de trabalho: não houve clearance nem registro de marca, e a licença não concede direitos sobre o nome ou o logotipo. Ver `NOTICE`.
