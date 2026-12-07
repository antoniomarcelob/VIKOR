# VIKOR · decisão multicritério transparente

Aplicação didática e funcional do método **VIKOR** (VIseKriterijumska Optimizacija I Kompromisno Resenje) construída com Next.js App Router, TypeScript estrito, Tailwind CSS e KaTeX. Todo o cálculo acontece no navegador; não há backend, autenticação nem envio de dados.

## Acesso em produção

A aplicação está rodando em produção em [vikor-sad-ufpe.vercel.app](https://vikor-sad-ufpe.vercel.app/).

[Apresentação no Canva](https://canva.link/jpl80ekn16fkeoh)

A aplicação abre com um exemplo de **seleção de fornecedores** já carregado, que pode ser personalizado. Também é possível iniciar um cenário vazio do zero ou gerenciar e importar cenários. A interface recalcula ideais, desvios, S, R, Q, C1, C2 e o conjunto de compromisso em tempo real, mostrando as fórmulas com os valores substituídos.

## Como rodar

Requisitos: Node.js 20+ e npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

Validação completa:

```bash
npm test           # Vitest: motor, validação e importação/exportação
npm run typecheck  # tsc --noEmit
npm run build      # build de produção do Next.js
```

Outros comandos:

```bash
npm run test:watch
npm start          # serve o build de produção
```

## O que a aplicação faz

- Edita o nome do problema, alternativas, critérios, direções (`max`/`min`), pesos e a matriz de desempenho.
- Organiza o trabalho em cinco etapas: **Alternativas**, **Critérios e pesos**, **Matriz de desempenho**, **Resultado** e **Entenda o cálculo**. É possível navegar entre etapas sem perder os dados já preenchidos.
- Preserva os pesos informados; o motor sempre os normaliza pela soma, e a interface mostra os valores informados e os efetivamente usados. Percentuais (`35, 40, 25`) e frações (`0,35; 0,40; 0,25`) são equivalentes e produzem o mesmo resultado.
- Destaca melhor e pior valor de cada critério na matriz, com tolerância numérica para empates.
- Apresenta na etapa **Resultado** o controle do parâmetro `v` (slider de 0 a 1, passo `0,01`, e entrada numérica), com explicação dinâmica e atualização em tempo real da recomendação e do ranking.
- Em **Entenda o cálculo**, explica ideais, desvios, agregações S/R e índice Q/ranking; **C1/C2 e compromisso** aparecem em um substep próprio, com auditoria, fórmulas KaTeX e justificativa.
- Mantém vários cenários pelo controle **Gerenciar cenários**: criar vazio, carregar exemplo, duplicar e excluir com diálogo de confirmação (somente a exclusão de cenário pede confirmação). Ações de arquivo ficam agrupadas nessa área, separadas dos dados do cenário.
- Salva automaticamente **apenas as entradas** em `localStorage`; resultados nunca são persistidos. A leitura é tolerante a falhas e ocorre somente após a hidratação.
- Exporta todos os cenários em JSON e o cenário ativo em CSV; importa JSON (envelope, lista ou cenário isolado) e CSV no formato documentado abaixo.
- Não exibe resultado parcial quando o cenário está incompleto ou inválido. Em vez disso, lista pendências exatas, como “Preencha o desempenho de Fornecedor A em Qualidade” ou “Informe o peso do critério Custo”.

## Formulação implementada

Para cada critério `j` e alternativa `i`:

```text
w_j^norm = w_j / Σ_k w_k

Critério max:  f_j⁺ = max_i x_ij,  f_j⁻ = min_i x_ij
Critério min:  f_j⁺ = min_i x_ij,  f_j⁻ = max_i x_ij

d_ij = (f_j⁺ − x_ij) / (f_j⁺ − f_j⁻)   para max
d_ij = (x_ij − f_j⁺) / (f_j⁻ − f_j⁺)   para min

S_i = Σ_j w_j^norm · d_ij
R_i = max_j (w_j^norm · d_ij)

Q_i = v · (S_i − S⁺)/(S⁻ − S⁺) + (1 − v) · (R_i − R⁺)/(R⁻ − R⁺)
```

Decisões matemáticas:

- **Critério constante:** quando `f⁺ = f⁻`, todos os desvios são definidos como `0`, sem divisão por zero.
- **Denominadores nulos em Q:** se a amplitude de `S` ou de `R` for nula (dentro da tolerância), o termo correspondente é `0`.
- **Tolerância:** comparações usam `EPSILON = 1e-9` e escala relativa (`nearlyEqual`/`nearlyZero`); nunca igualdade decimal estrita. Nenhum arredondamento é aplicado ao motor — a formatação existe apenas na camada de apresentação.
- **Ranking:** `Q` crescente. Empates matemáticos de `Q` são preservados por posições de competição e por um grupo de empate. A ordenação visual dentro do grupo usa `S` e depois `R`, mas esse desempate não participa de `C1`/`C2`.
- **C1 (vantagem aceitável):** a diferença de `Q` entre a primeira e a segunda posição deve ser `>= 1/(J−1)`, onde `J` é o número de alternativas. Empate no topo de `Q` reprova C1 por definição.
- **C2 (estabilidade):** o grupo de `Q` mínimo deve intersectar o conjunto de alternativas co-primeiras em `S` ou em `R`.
- **Conjunto de compromisso:**
  - `C1 ∧ C2`: a primeira alternativa;
  - `C1 ∧ ¬C2`: as duas primeiras alternativas;
  - `¬C1`: alternativas contíguas na ordem de `Q` com `Q(A_M) − Q(A₁) < DQ` (desigualdade estrita, sem usar C2 para excluir).
- `resolveCompromiseSet` é exportado e testado separadamente. O ramo `C1 ∧ ¬C2` raramente é alcançável com um problema normalizado real, mas a regra está implementada.

### Estado inválido versus incompleto

- **Incompleto:** falta peso, célula, nome, `v`, ou há menos de duas alternativas. O editor continua utilizável e nenhum resultado é exibido.
- **Inválido:** peso negativo, soma de pesos não positiva, número não finito, `v` fora de `[0,1]` ou ids duplicados. As mensagens indicam o campo e a correção necessária.

## Exemplo inicial e valores verificados

Critérios: Custo (min, peso 35), Qualidade (max, peso 40), Prazo (min, peso 25). Pesos normalizados: `0,35 / 0,40 / 0,25`. Alternativas:

| Alternativa | Custo | Qualidade | Prazo |
| --- | ---: | ---: | ---: |
| Fornecedor A | 10000 | 7 | 15 |
| Fornecedor B | 12500 | 9 | 7 |
| Fornecedor C | 15000 | 10 | 10 |

Com `v = 0,5`, o motor produz:

| Alternativa | S | R | Q |
| --- | ---: | ---: | ---: |
| A | 0,65 | 0,4 | 1 |
| B | 37/120 ≈ 0,308333333333 | 0,175 | 0 |
| C | 0,44375 | 0,35 | 1733/2952 ≈ 0,587059620596 |

`DQ = 1/(3−1) = 0,5`. O gap entre C e B é `≈ 0,587059620596 ≥ 0,5`, então **C1 é satisfeita**. B é co-primeira em S e em R, então **C2 também é satisfeita**. O conjunto de compromisso é **{Fornecedor B}**.

> Observação: os valores de Q do enunciado original (aproximadamente `0,5` e `0,587037037`) não são reproduzíveis pela fórmula com esses dados. A implementação usa os valores matemáticos exatos acima, verificados no teste de referência. O ranking e o compromisso final continuam sendo B.

Mudanças de `v` também são testadas: com `v = 0`, o Q de C é `7/9`; com `v = 1`, é `65/164`. O ranking permanece B → C → A no exemplo.

## Persistência, importação e exportação

### Autosave

- Chave: `vikor.scenarios.v1`.
- Conteúdo: `{ "version": 1, "scenarios": [...] }`, somente entradas.
- O primeiro carregamento usa o exemplo quando não há nada salvo. Erros de leitura/escrita são exibidos na interface sem quebrar o editor.
- Estados temporariamente inválidos (por exemplo, peso negativo ou `v` fora de 0–1) também são preservados, para que possam ser corrigidos após recarregar. A validação de domínio é refeita ao abrir o cenário.
- Apagar todos os cenários recria um cenário vazio para manter a aplicação utilizável.

### JSON

Exportação de **todos** os cenários:

```json
{
  "app": "vikor",
  "version": 1,
  "exportedAt": "2026-01-01T00:00:00.000Z",
  "scenarios": [ { "id": "...", "name": "...", "alternatives": [], "criteria": [], "performance": {}, "v": 0.5 } ]
}
```

A importação aceita o envelope acima, um array de cenários ou um único cenário. O arquivo é validado com Zod; ids já existentes recebem um novo id para evitar colisões. Cenários importados são adicionados aos existentes, não substituem os atuais.

### CSV

O CSV contém **um cenário** por arquivo, em formato largo e legível:

```csv
VIKOR_CSV_V1
Scenario ID,fornecedores-exemplo
Scenario Name,Seleção de fornecedores
v,0.5

Criterion ID,Criterion Name,Direction,Weight
crit-custo,Custo,min,35
crit-qualidade,Qualidade,max,40
crit-prazo,Prazo,min,25

Alternative ID,Alternative Name,crit-custo,crit-qualidade,crit-prazo
alt-a,Fornecedor A,10000,7,15
alt-b,Fornecedor B,12500,9,7
alt-c,Fornecedor C,15000,10,10
```

Campos com vírgula, aspas ou quebra de linha são escapados com aspas duplas. A importação valida o cabeçalho, a direção dos critérios, os números e o schema completo. O CSV usa BOM UTF-8 para facilitar a abertura em planilhas.

## Arquitetura

```text
src/
  app/
    layout.tsx          # metadata, CSS global, KaTeX, cabeçalho/rodapé
    page.tsx            # hero + orquestrador VIKOR
    globals.css         # Tailwind 4, tema, tabelas e acessibilidade
  components/vikor/
    VikorApp.tsx        # estado, cenários, autosave, import/export
    StepOneEditor.tsx   # painéis de alternativas, critérios/pesos e matriz
    StepTwoIdeals.tsx   # f⁺ / f⁻
    StepThreeDeviations.tsx
    StepFourWeighted.tsx
    StepFiveRanking.tsx
    StepSixAudit.tsx    # auditoria C1/C2 no substep Entenda o cálculo
    ScenarioToolbar.tsx / StatusBanner.tsx / ConfirmDeleteDialog.tsx
    ui/                 # Button, Badge, Formula (KaTeX), NumericInput, Notice
  lib/
    vikor.ts            # motor puro, ranking, C1/C2, compromisso
    validation.ts       # schemas Zod + validação de domínio
    numeric.ts          # EPSILON e comparações tolerantes
    scenario.ts         # exemplo, cenário vazio, clonagem e edições estruturais
    storage.ts          # localStorage seguro
    io.ts               # JSON/CSV, importação, download
    format.ts           # formatação somente de apresentação
  types/vikor.ts        # tipos compartilhados
```

Dependências opcionais como React Hook Form e Recharts foram deliberadamente evitadas: os inputs controlados e as barras CSS mantêm o pacote enxuto e não adicionam uma camada de estado desnecessária. O foco é o motor verificável e a legibilidade didática.

## Testes

Os testes em `src/lib/__tests__/` cobrem:

- normalização percentual e fracionária;
- rejeição de pesos negativos, soma zero e valores não finitos;
- ideais para `max` e `min`, desvios e desvios ponderados;
- critério constante e denominadores quase nulos;
- S, R, Q, ordenação e empates matemáticos;
- `v = 0`, `v = 1` e determinismo;
- C1, C2 e todos os ramos do conjunto de compromisso;
- cenários incompletos, uma alternativa, ids duplicados e `v` fora do intervalo.

`io.test.ts` cobre round-trip JSON/CSV, formatos aceitos, rejeição de JSON/Zod inválidos, CSV com vírgulas/aspas/quebras de linha, detecção por extensão e resolução de ids e nomes duplicados na importação.

`storage.test.ts` cobre o autosave de estados temporariamente inválidos, armazenamento corrompido e falha de gravação. Atualmente são **58 testes em 5 arquivos, todos passando** (eram 57 antes desta rodada).

## Limitações

- Aplicação local e mono-usuário: não há sincronização entre navegadores, contas ou backend.
- O autosave depende de `localStorage`; navegação privada ou políticas restritivas podem bloquear a gravação (a interface avisa).
- CSV exporta somente o cenário ativo; a exportação de todos os cenários é feita em JSON.
- A importação adiciona cenários; não há substituição automática de um cenário existente nem desfazer.
- Não há histórico de versões, edição colaborativa ou internacionalização.
- O método implementado segue a formulação VIKOR clássica descrita acima; variações que usam normalizações lineares diferentes de `d_ij` não estão incluídas.
- Números são exibidos arredondados para leitura, mas todos os cálculos e comparações usam os valores completos do motor.
