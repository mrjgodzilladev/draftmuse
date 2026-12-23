# Dez exercícios · CD-GOV-003

Cada exercício tem objetivo, tarefa, dica, solução fundamentada e verificação executável. O material anterior da CD-GOV-002 (`env/edu`, outros laboratórios) é preservado.

---

## 1 · Token com origem e contraste
**Objetivo:** entender a cadeia primitivo → semântico → componente.
**Tarefa:** adicione um token semântico `danger-soft` que use `primitive-color-red-300` e prove contraste contra `semantic-surface`.
**Dica:** edite `tokens.json`, rode `node scripts/build-tokens.mjs` e use o par em `color.ts`.
**Solução:** todo valor precisa de origem; o alias evita hex duplicado. Contraste de `#f87171` sobre `#1a171f` = 6,4:1 (AA normal).
**Verificação:** `node edu/examples/06-token-build.ts`.

## 2 · Estado acessível em componente
**Objetivo:** adicionar estado sem depender de cor.
**Tarefa:** adicione ao `Button` um estado `success` que use texto e `aria-live` apenas quando a ação terminar.
**Dica:** `aria-busy` já existe para loading; sucesso é anúncio, não atributo de cor.
**Solução:** um `role=status` fora do botão anuncia “Salvo”; o botão não vira um estado mudo. Cor sozinha não comunica.
**Verificação:** `npx vitest run tests/unit/button.test.ts`.

## 3 · Formulário tipado exaustivo
**Objetivo:** manter o contrato de validação honesto ao adicionar campo.
**Tarefa:** adicione `deadline` ao exemplo 07 e faça o retorno continuar discriminado.
**Solução:** inclua no objeto de dados e no erro; nunca retorne `{ ok: true }` com campo inválido. O tipo união obriga o consumidor a tratar os dois casos.
**Verificação:** `node edu/examples/07-typed-form.ts`.

## 4 · Plural real, não concatenação
**Objetivo:** usar `Intl.PluralRules` em vez de `count === 1`.
**Tarefa:** adicione `locale 'ar'` (categorias zero/one/two/few/many/other) e veja por que one/other não basta.
**Solução:** cada locale declara categorias; uma mensagem deve ter uma forma por categoria usada, com fallback `other`. O exemplo atual só cobre PT/EN.
**Verificação:** `node edu/examples/08-i18n.ts` e estenda `pluralRevisions`.

## 5 · Nova transição de máquina
**Objetivo:** mudar estado sem criar caminho inválido.
**Tarefa:** adicione `reopen` de `closed` para `active` e um guard `owner-only`.
**Solução:** transição explícita, ator autorizado, efeito auditável e teste de que `delivered → closed → reopen` não pula etapas. Propriedade: nenhum estado fora do conjunto.
**Verificação:** `npx vitest run tests/unit/mutation-probes.test.ts -t M16`.

## 6 · Portal expirado não aprova
**Objetivo:** provar defesa em profundidade no portal.
**Tarefa:** crie um grant `active` com `expiresAt` no passado e tente `canApprove`.
**Solução:** `portalAccess` combina estado + tempo; `canApprove` exige ativo + escopo approve. Estado sozinho mente.
**Verificação:** `node edu/examples/10-portal-policy.ts`.

## 7 · Propriedade de capacidade
**Objetivo:** testar invariantes, não exemplos.
**Tarefa:** para 500 pares aleatórios (capacidade 0–10, reservado 0–capacidade), prove que `reserveSlot` nunca devolve `reserved > capacity`.
**Solução:** o retorno é `null` quando `hasCapacity` é falso; o teste de propriedade usa PRNG com seed e cobre a borda `reserved == capacity`.
**Verificação:** `npx vitest run tests/unit/mutation-probes.test.ts -t M13`.

## 8 · Escrever um probe que mata mutantes
**Objetivo:** medir a qualidade do teste.
**Tarefa:** remova `if (!hasCapacity(pool)) return null;` de `capacity.ts` e escreva um teste que falhe.
**Solução:** reserve em pool cheio e espere `null`; sem a guarda retorna incremento. O probe deve falhar no mutante e passar no original. Rode o harness em cópia isolada.
**Verificação:** `node scripts/run-mutations.ts`.

## 9 · Overflow global vs rolagem legítima
**Objetivo:** distinguir os dois.
**Tarefa:** num board largo, meça `documentElement.scrollWidth`; se a janela rolar horizontalmente, encontre o contêiner que não contém a rolagem.
**Solução:** `scrollWidth` da janela > viewport indica vazamento real; um board com `overflow-x:auto` deve ter `scrollWidth` interno grande e página pequena. `position: relative` no contêiner corrigiu o caso medido.
**Verificação:** `npx playwright test tests/e2e/responsive.spec.ts`.

## 10 · Corrigir target-size sem esconder
**Objetivo:** acessibilidade real.
**Tarefa:** axe acusa `.skip-link` e links inline com menos de 24px. Corrija sem `display:none` nem remover foco.
**Solução:** aumente a área clicável (`min-height`/padding) preservando o texto e o foco. Esconder o elemento o tornaria inacessível, não conforme.
**Verificação:** `npx playwright test tests/e2e/a11y.spec.ts`.
