
# Plano de Resolução — Granja de Bolso

## Prioridade e Sequência

```mermaid
graph TD
    A[1. Fix Build Errors] --> B[2. Refatorar Data Service]
    B --> C[3. Refatorar Formulação]
    B --> D[5. Gráficos Reais]
    A --> E[4. Sistema i18n]
    B --> F[6. Backup Local Fallback]
```

> A ordem reflete dependências: corrigir tipos primeiro permite que refatorações subsequentes sejam type-safe.

---

## 1. Corrigir Build Errors (Remover `ignoreBuildErrors`)

**Problema:** `next.config.mjs` suprime todos os erros TypeScript no build, mascarando bugs reais.

**Abordagem:**
- Remover `ignoreBuildErrors: true` do `next.config.mjs`
- Rodar `npx tsc --noEmit` para levantar todos os erros atuais
- Corrigir erros em ordem de gravidade (null checks, tipos faltantes, imports quebrados)
- Adicionar tipos onde necessário (sem usar `any` desnecessário)

**Arquivos alvo:**
- `next.config.mjs` (remover flag)
- Todos os arquivos reportados pelo `tsc`

**Verificação:** `pnpm build` compila sem erros com a flag removida.

---

## 2. Refatorar Data Service (Separar Responsabilidades)

**Problema:** `services/data-service.ts` (~1300 linhas) mistura tipos, acesso a localStorage, chamadas fetch ao Supabase, e lógica de sincronização no mesmo arquivo.

**Abordagem — Separar em módulos:**

```
services/
├── data-service.ts          → Fachada pública (re-exporta tudo)
├── data/
│   ├── types.ts             → Todas as interfaces (Lote, Venda, etc.)
│   ├── local-storage.ts     → getItem/setItem genéricos
│   ├── supabase-fetchers.ts → Todas as funções fetchXxxSupabase()
│   └── repositories/
│       ├── lotes.ts         → getLotes, saveLote, deleteLote
│       ├── vendas.ts        → getVendas, saveVenda
│       ├── clientes.ts      → getClientes, saveCliente
│       └── ...              → Um por entidade
```

**Benefícios:**
- Cada arquivo < 150 linhas
- Testes unitários focados por repositório
- `data-service.ts` vira re-export (compatibilidade zero-breaking)

**Verificação:** Importações existentes (`import { DataService } from "@/services/data-service"`) continuam funcionando sem alteração nos consumidores.

---

## 3. Refatorar Página Formulação (~2800 → módulos)

**Problema:** `app/dashboard/formulacao/page.tsx` tem ~2800 linhas em um único componente.

**Abordagem — Extrair componentes e hooks:**

```
app/dashboard/formulacao/
├── page.tsx                    → Layout e orquestração (~200 linhas)
├── components/
│   ├── ingredient-manager.tsx  → CRUD de ingredientes
│   ├── formulation-builder.tsx → Editor de formulação
│   ├── nutrition-calculator.tsx→ Tabela nutricional em tempo real
│   ├── phase-requirements.tsx  → Requisitos por fase
│   ├── stock-tracker.tsx       → Estoque de ração
│   └── environment-adjust.tsx  → Ajustes ambientais
├── hooks/
│   ├── use-ingredients.ts      → Estado e operações de ingredientes
│   ├── use-formulations.ts     → Estado e operações de formulações
│   └── use-nutrition-calc.ts   → Lógica de cálculo nutricional
└── constants.ts                → Valores de referência por fase
```

**Princípio:** Cada componente gerencia seu estado local via hook dedicado. A `page.tsx` apenas compõe os componentes e gerencia a tab ativa.

**Verificação:** Funcionalidade idêntica — mesma UI, mesmos cálculos, mesma persistência.

---

## 4. Sistema de Internacionalização (i18n)

**Problema:** Strings hardcoded em PT-BR por todo o código. Apenas a login page tem um dict parcial.

**Abordagem — i18n leve sem biblioteca externa:**

```
lib/
├── i18n/
│   ├── index.ts        → Hook useTranslation() + contexto
│   ├── pt-BR.ts        → Dicionário português (padrão)
│   └── en.ts           → Dicionário inglês (futuro)
```

**Implementação:**
- Criar dicionários tipados por módulo (`common`, `dashboard`, `manejo`, `vendas`, etc.)
- Hook `useT()` retorna função `t("dashboard.alerts.lowStock")`
- Idioma detectado via `navigator.language` com fallback para PT-BR
- Migração gradual: começar pelos módulos mais visíveis (dashboard, login) e expandir

**Verificação:** App funciona igual em PT-BR; estrutura pronta para adicionar EN no futuro.

---

## 5. Implementar Gráficos com Dados Reais

**Problema:** Dashboard e Financeiro têm placeholders de gráficos sem dados.

**Abordagem — Usar Recharts (já instalado):**

| Gráfico | Localização | Dados |
|---------|------------|-------|
| Produção de ovos (linha) | Dashboard | `manejoDia` agrupado por semana |
| Receita vs Despesa (barras) | Financeiro | `vendas` + `compras` por mês |
| Mortalidade (área) | Dashboard | `mortalidade` acumulada |
| Consumo de ração (linha) | Dashboard | `manejoDia.racao` diário |

**Implementação:**
- Criar `components/charts/` com componentes reutilizáveis
- Cada chart recebe dados já processados (lógica nos hooks, não no componente)
- Responsivo (container 100% width, height fixo)
- Tema claro/escuro via variáveis CSS

**Verificação:** Gráficos renderizam com dados reais do localStorage; atualizam ao registrar manejo/venda.

---

## 6. Backup com Fallback Local

**Problema:** Se Supabase não está configurado, backup simplesmente falha silenciosamente.

**Abordagem — Download/Upload de arquivo JSON:**

- **Sem Supabase:** Oferecer download de arquivo `.json` criptografado (mesmo AES-256-GCM já usado)
- **Com Supabase:** Manter comportamento atual (upload para cloud)
- **Restauração:** Aceitar upload de arquivo `.json` como alternativa ao fetch do Supabase

**Implementação:**
- Adicionar botão "Exportar Backup" que gera um Blob + download
- Adicionar input "Importar Backup" que lê arquivo + descriptografa + restaura
- Manter UX consistente: mesma tela, mesma senha de criptografia

**Arquivos alvo:**
- `services/backup-service.ts` (adicionar métodos `exportToFile` / `importFromFile`)
- `app/dashboard/configuracoes/page.tsx` (adicionar UI de import/export)

**Verificação:** Backup funcional mesmo sem Supabase configurado; restore de arquivo funciona corretamente.

---

## Mapa de Rastreabilidade

| Etapa | Arquivos Principais | Verificação |
|-------|-------------------|-------------|
| 1. Build Errors | `next.config.mjs` + arquivos com erros TS | `pnpm build` passa |
| 2. Data Service | `services/data-service.ts` → `services/data/` | Imports existentes funcionam |
| 3. Formulação | `app/dashboard/formulacao/page.tsx` → módulos | UI e cálculos idênticos |
| 4. i18n | `lib/i18n/` + migração gradual de strings | PT-BR funciona igual |
| 5. Gráficos | `components/charts/` + dashboard + financeiro | Dados reais renderizados |
| 6. Backup Local | `services/backup-service.ts` + configurações | Export/import sem Supabase |

---

## Definição de Pronto (DoD)

- [ ] `pnpm build` compila sem `ignoreBuildErrors`
- [ ] Nenhum arquivo com mais de 500 linhas (exceto gerados)
- [ ] Data layer com separação clara tipos/storage/fetchers/repositories
- [ ] Estrutura i18n funcional com PT-BR completo para dashboard
- [ ] Pelo menos 2 gráficos reais no dashboard com dados do localStorage
- [ ] Backup exportável como arquivo mesmo sem Supabase
- [ ] Todos os testes existentes continuam passando (`pnpm test`)
