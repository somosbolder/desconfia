# Guia de desenvolvimento

Este documento descreve o fluxo de desenvolvimento interno para quem trabalha no projeto.

Para as regras de colaboração com agentes de IA, veja o [AGENTS.md](../AGENTS.md).

## Sumário

- [Idioma](#idioma)
- [Escrita](#escrita)
- [Documentação](#documentação)
  - [Documentação no PR](#documentação-no-pr)
- [Fluxo de desenvolvimento](#fluxo-de-desenvolvimento)
  - [1. Criação de branch](#1-criação-de-branch)
  - [2. Alterações](#2-alterações)
  - [3. Mensagens de commit](#3-mensagens-de-commit)
  - [4. Pull requests](#4-pull-requests)
  - [5. Depois do merge](#5-depois-do-merge)
- [Issues e board](#issues-e-board)
  - [Labels](#labels)
  - [Fluxo do board](#fluxo-do-board)
  - [Triagem](#triagem)
  - [Definition of Ready](#definition-of-ready)
  - [Vínculo entre PR e issue](#vínculo-entre-pr-e-issue)
- [Definition of Done](#definition-of-done)
- [Motivos de rejeição](#motivos-de-rejeição)
- [Dúvidas](#dúvidas)

## Idioma

O idioma padrão do projeto é o português.

| Onde | Idioma |
|---|---|
| Issues, comentários e board | Português |
| Pull requests (título e corpo) | Português |
| Documentação em `docs/` | Português |
| Descrição do commit | Português |
| Tipo e escopo do commit (`feat`, `fix`, `docs`...) | Inglês, como define o Conventional Commits |
| Nome de branch | Português ou inglês, sem acento e sem espaço |
| Código (variáveis, funções, arquivos) | Segue a base Rouanet reaproveitada. Não traduza identificadores existentes |
| Textos visíveis para quem joga | Português |

Termos técnicos sem tradução corrente (deploy, build, merge, spike, backlog) ficam em inglês.

## Escrita

Vale para issues, comentários, PRs, documentos em `docs/` e documentos no Drive.

- **Tom neutro.** Não escreva sobre quem está redigindo em terceira pessoa e não atribua sugestões a pessoas. Escreva "Sugestão:", não "sugestão do Fulano"
- **Sem travessão e sem parênteses.** Use ponto ou vírgula. Se a informação não cabe na frase principal, ela vira outra frase ou sai
- **Uma ideia por frase.** Corte parágrafos de contexto que não mudam o que alguém vai fazer
- **Decisões juntas.** Num documento com decisões pendentes, todas ficam numa única seção "Decisões em aberto", com as opções de cada uma
- **Nada vago.** Cada item precisa ser verificável por quem lê. "Melhorar a UI" e "task bem definida" não dizem o que fazer
- **Nome do jogo.** Escreva DesconfIA, com "IA" em maiúsculas. Em nome de branch, slug, pacote, imagem e outros identificadores, o nome vai em minúsculas: `desconfia`. O prefixo `[ISS-26]` dos documentos do Drive e o nome do ISS Board continuam como estão

## Documentação

A documentação oficial do DesconfIA fica no Google Drive, na pasta [[ISS-26] Projeto](https://drive.google.com/drive/folders/13850f5pNERkl7qYHxY5s2c-GEnI-_vfz). O repositório é um espelho, com foco no código e no que afeta o DesconfIA como produto.

- **Documento novo nasce no Drive.** Produto, design, pesquisa, planejamento e cerimônias são escritos primeiro no Drive, na pasta do assunto. Entregas de task vão para a pasta Delivery com o nome `[ISS-26][Task N] Título`
- **O espelho vem depois.** Um documento do Drive ganha espelho em `docs/` quando afeta o código ou o produto. Pesquisa bruta, atas e cerimônias ficam só no Drive
- **Todo espelho abre com a fonte.** A primeira linha é "Espelha o [documento do Drive](link), que é a fonte oficial. O Drive prevalece."
- **Na divergência, o Drive vence.** Atualize o espelho, não o contrário
- **Documentos sobre o código nascem no repositório.** Stack, arquitetura, CONTRIBUTING e AGENTS não têm original no Drive
- **Todo documento aparece no [INDEX](./INDEX.md)**, com o link do original no Drive

### Documentação no PR

Todo PR que muda o comportamento do código atualiza a documentação afetada no mesmo PR. Para decidir, pergunte: depois do merge, quem ler a documentação vai encontrar algo diferente do código? Se sim, a documentação muda no mesmo PR.

| Precisa de documentação | Não precisa |
|---|---|
| Comando, variável de ambiente, porta ou workflow novo, renomeado ou removido | Fix que faz o código seguir a documentação |
| Pasta, módulo ou fronteira nova, como uma cena ou um sistema | Refatoração sem mudança de comportamento |
| Evento do PostHog novo, renomeado ou com propriedade nova | PR só de teste |
| Mudança no formato do conteúdo das fases | Formatação e lint |
| Dependência nova ou versão major | Fix de algo que a documentação não descreve |
| Fix em que a documentação estava errada, não o código | |

O check `Docs policy` falha quando o PR muda `front/src`, `front/public/assets/data`, `nginx/`, `compose.*.yaml`, `Makefile`, `.env.example`, `package.json`, `front/package.json` ou `.github/workflows` e não muda `docs/`, `README.md`, `AGENTS.md` nem `front/AGENTS.md`. O check não avalia o conteúdo. Ele só exige que a decisão fique escrita no PR, e quem revisa confere.

O check não roda a regra em dois casos:

- PR com título `refactor`, `test` ou `style`, porque esses tipos não mudam comportamento
- PR que muda só arquivos `*.test.ts` ou `*.test.tsx`

Quando a mudança não afeta nenhum documento, ou o documento afetado fica no Drive, o corpo do PR diz isso numa linha própria:

- `Documentação: não se aplica, porque` seguido do motivo
- `Documentação: atualizada no Drive,` seguido do link

O documento que cobre cada parte do código:

| Área | Documento |
|---|---|
| `front/src/game`, cenas, sistemas e objetos do Phaser | [arquitetura.md](./tecnico/arquitetura.md), seções Estrutura e Fronteiras, e [front/AGENTS.md](../front/AGENTS.md) |
| `front/src/ui`, `front/src/components` e `front/src/app` | [arquitetura.md](./tecnico/arquitetura.md), seções Estrutura e Fronteiras, e [front/AGENTS.md](../front/AGENTS.md) |
| `front/public/assets/data`, conteúdo das fases | [arquitetura.md](./tecnico/arquitetura.md), seção Onde entra o conteúdo do DesconfIA |
| Eventos do PostHog | [front/AGENTS.md](../front/AGENTS.md), seção Analytics, e [primeira-fase.md](./produto/primeira-fase.md) |
| `package.json` e `front/package.json`, versões e dependências | [stack.md](./tecnico/stack.md) |
| `compose.*.yaml`, `nginx/`, `Makefile` e `.env.example` | [ambiente-local.md](./tecnico/ambiente-local.md), seção Rodar com Docker, e [deploy.md](./tecnico/deploy.md) |
| `.github/workflows`, CI e CD | [ambiente-local.md](./tecnico/ambiente-local.md), seção Verificações do CI, [deploy.md](./tecnico/deploy.md) e [arquitetura.md](./tecnico/arquitetura.md), seção Runner do CI |
| Branches, commits, PRs e issues | Este CONTRIBUTING e o [AGENTS.md](../AGENTS.md) |

## Fluxo de desenvolvimento

### 1. Criação de branch

O repositório tem duas branches fixas:

| Branch | Papel | Recebe PR de |
|---|---|---|
| `develop` | Branch padrão, onde o trabalho do dia a dia entra | Qualquer branch de trabalho, e da `main` no back-merge depois de um hotfix |
| `main` | Versão de produção | Só da `develop` e de `hotfix/*` |

Uma release é um PR da `develop` para a `main`. Uma correção urgente em produção sai de uma `hotfix/vX.Y.Z` criada da `main`, com PR para a `main`. Depois do merge do hotfix, um PR da `main` para a `develop` traz a correção de volta. O processo completo de release e hotfix está em [VERSIONING.md](./VERSIONING.md).

O check `Branch policy` falha no PR que não segue o nome de branch ou a base desta seção.

A `develop` e a `main` têm rulesets em `.github/rulesets/`. Eles bloqueiam push direto, force push e exclusão das duas branches. Todo PR para elas precisa de uma aprovação e dos checks `CI`, `Branch policy` e `Docs policy` verdes. Na `develop`, a aprovação precisa ser de um code owner. A `main` aceita só merge commit. Quem tem o papel Admin no repositório pode contornar os dois rulesets.

O plano da organização não tem rulesets para repositório privado. Até o repositório ficar público, a regra vale pelo check e pela revisão. Com o repositório público, quem tem o papel Admin aplica os rulesets pela API:

```bash
gh api --method POST repos/bolder42/desconfia/rulesets --input .github/rulesets/develop.json
gh api --method POST repos/bolder42/desconfia/rulesets --input .github/rulesets/main.json
```

Crie branches curtas a partir da `develop`, com nomes descritivos:

```bash
git checkout develop
git pull

# Funcionalidade
git checkout -b feat/42-inventario-de-pistas

# Correção
git checkout -b fix/erro-no-carregamento-da-fase

# Documentação
git checkout -b docs/endpoints-da-api

# Manutenção
git checkout -b chore/atualizar-dependencias
```

Convenções de nome:

- `feat/<id>-<descricao>` para funcionalidades novas
- `fix/<id>-<descricao>` para correções
- `docs/<descricao>` para documentação
- `chore/<descricao>` para manutenção
- `refactor/<descricao>` para refatoração
- `test/<descricao>` para testes
- `style/<descricao>` para formatação
- `chore/release-vX.Y.Z` para preparar uma release
- `hotfix/vX.Y.Z` para correção urgente em produção

O nome usa só letras minúsculas sem acento, números, ponto, hífen e sublinhado depois da barra. Nomes gerados por ferramenta, como `claude/...`, são renomeados antes do push.

### 2. Alterações

- Mantenha cada mudança atômica e focada em um único assunto
- Siga o estilo e os padrões do código existente
- Rode lint e testes antes de commitar

### 3. Mensagens de commit

Todo commit segue o [Conventional Commits](https://www.conventionalcommits.org/):

```
<tipo>(<escopo>): <descrição>

[corpo opcional]

[rodapé opcional]
```

A descrição começa com letra minúscula, usa o verbo no presente ("adiciona", "corrige") e não termina com ponto.

**Tipos:**

- `feat`: funcionalidade nova
- `fix`: correção de bug
- `docs`: documentação
- `style`: formatação, sem mudança de comportamento
- `refactor`: refatoração
- `test`: testes novos ou atualizados
- `chore`: manutenção

**Escopos:** use os que já aparecem no `git log` (por exemplo `index`, `templates`, `ci`).

**Exemplos:**

```
docs(index): adiciona docs de narrativa e minijogos da primeira fase
chore(ci): adiciona relatório de cobertura de testes
```

### 4. Pull requests

1. Faça rebase na `develop` antes de pedir revisão, porque outros PRs podem entrar enquanto o seu está aberto
2. Faça push da branch
3. Abra o PR para a `develop`. O título segue o mesmo formato do commit. O corpo precisa ter:
   - Uma seção `## Por quê` explicando o problema que existia antes
   - `Closes #N` para a issue que o PR resolve (também vale `Fixes` ou `Resolves`; use `Relacionado a #N` para vincular sem fechar)
   - Se um agente de IA contribuiu, a primeira linha do corpo é `> <sub><i>Feito com IA, sob direção e revisão humanas.</i></sub>`. Vale também para issues. Commits nunca mencionam IA (ver [AGENTS.md](../AGENTS.md#ai-disclosure))
4. Garanta que o CI passa. Ele roda `typecheck`, `lint`, `build` e `test`
5. Peça revisão ao time
6. Responda aos comentários e atualize o PR
7. Faça o merge com "Squash and merge" ou "Rebase and merge". PR da `develop` ou de `hotfix/*` para a `main` e o back-merge da `main` para a `develop` usam "Create a merge commit", para a tag da release apontar para o commit que vai para produção

O template em `.github/pull_request_template.md` já traz as seções do corpo: Por quê, O que muda, Como testar, Demo e Documentação. Apague as que não se aplicam.

### 5. Depois do merge

- Apague a branch de trabalho. No back-merge, a branch de origem é a `main`, e ela nunca é apagada
- Confira se o deploy funcionou
- Acompanhe se surgiu algum problema

## Issues e board

- Procure issues parecidas antes de abrir uma nova
- Escolha o template que corresponde ao tipo de trabalho. O template já aplica o Type e, quando existe, a label
- **Título sem prefixo.** Nada de `[TASK]`, `[ÉPICO]` ou `[BUG]` no título. Use os campos Type e Label do GitHub
- **Título começa com verbo no infinitivo** e diz o que muda, não só a área tocada ("Definir a stack técnica do projeto", não "Stack")
- **Seja objetivo e conciso.** Card pequeno é mais fácil de ler e de executar. Apague as seções do template que não se aplicam
- Cada tipo de issue pede o que precisa. Quando escrever critérios de aceite, eles precisam ser verificáveis ("os marcadores aparecem em ordem de 1 a 5 com o nome completo do local", não "a UI está melhor")
- **Task que faz parte de um trabalho maior é sub-issue do épico**, não uma issue solta
- **Assignee é quem executa.** Quem aprova ou revisa fica descrito no corpo
- **O assignee define as datas no refinamento.** Quem assume o card preenche Start date e Target date no refinamento, junto com Size e label. Card sem as duas datas não passa na [triagem](#triagem). Se o trabalho começar em outro dia, o assignee atualiza a Start date
- **Priority** segue a prioridade combinada no refinamento
- **Size** é o esforço estimado em dias de trabalho. XS vai até meio dia, S até 1 dia e M de 2 a 3 dias. L e XL ficam para épicos, porque task maior que M não passa na [triagem](#triagem)
- **Entrega com prazo é milestone.** Os épicos agrupam as tasks por tema dentro da milestone. O prazo fica na milestone, não no corpo do épico

### Labels

Um card leva a label da área que ele toca e, quando couber, a label do tipo de trabalho. Pode levar mais de uma. A label acrescenta uma característica ao card e não repete o Type. Um épico tem Type Epic e nenhuma label de tipo.

| Label | Quando usar |
|---|---|
| `front` | Muda o Next.js, o React ou o Phaser em `front/` |
| `infra` | Muda Docker, Compose, nginx, CI, CD ou deploy |
| `observability` | Muda logs, health checks, monitoramento ou a marcação de ambiente |
| `analytics` | Muda eventos de jogo ou a integração com o PostHog |
| `documentation` | Muda só documentação |
| `bug` | Corrige um comportamento errado |
| `enhancement` | Adiciona uma funcionalidade |
| `spike` | Investiga para embasar uma decisão |
| `good first issue` | Serve de primeiro card para quem chega ao projeto |
| `release` | PR que prepara uma release, PR da `develop` ou de `hotfix/*` para a `main`, ou o back-merge da `main` para a `develop` |

### Fluxo do board

Cada coluna do ISS Board tem uma regra de entrada e uma de saída. Card que não cumpre a regra da coluna volta para a anterior.

| Coluna | Entra quando | Sai quando |
|---|---|---|
| Backlog | Card novo, com título e objetivo. Limite de 30 cards | É priorizado em uma daily ou planning |
| Refinement | Foi priorizado | Passa na [triagem](#triagem) |
| Ready | Passou na triagem. A coluna fica ordenada por prioridade | O assignee começa o trabalho e confere a Start date |
| In Progress | Tem assignee e Start date. Limite de 3 cards | Abre o PR, ou entrega o documento ou fluxo |
| Product & Design Review | Entrega que não é código, ou que precisa do aceite de produto | É aprovada |
| In Code Review | PR aberto com `Closes #N`. Limite de 5 cards | O PR é mergeado |
| Done | Cumpre a [Definition of Done](#definition-of-done) | Não sai |

### Triagem

Um card só sai de Refinement para Ready quando cumpre tudo abaixo:

- Uma pessoa assumiu o card como assignee e fez o refinamento
- Tem Start date e Target date definidas pelo assignee
- Tem Size
- Tem a label da área que toca
- O título segue o padrão desta seção
- Os critérios de aceite são verificáveis
- Está ligado a um épico ou a uma milestone
- As dependências estão listadas no corpo
- Não duplica outro card aberto
- Cabe em até 3 dias de trabalho e tem no máximo 6 critérios de aceite. Se não couber, quebre em cards menores antes de seguir
- A Definition of Ready do card está cumprida

### Definition of Ready

A seção Definition of Ready de um card lista as condições concretas para começar o trabalho. Quem pega o card precisa conseguir verificar cada item sem perguntar a ninguém.

Bons exemplos:

- Nenhuma issue listada em Dependências está aberta
- O briefing da #27 foi aprovado pela Ana
- Acesso de escrita ao Miro confirmado

Não use itens que a triagem já cobra ou que não dá para verificar: "task bem definida", "critérios de aceite definidos", "escopo compreendido", "responsável confirmado". Se não há nenhuma condição além da triagem, apague a seção.

### Vínculo entre PR e issue

Todo PR mergeado aparece em um card do board, na coluna de linked PRs.

- **O PR fecha uma task, nunca um épico.** O épico acompanha o progresso pelas sub-issues
- **PR que toca mais de uma issue** usa `Closes #N` na mais recente e `Relacionado a #N` nas outras
- **PR sem card ganha uma task retroativa.** Crie a task como sub-issue do épico, feche e vincule o PR
- **PR fechado sem merge não é vinculado**
- **PR já mergeado sem `Closes #N`** é vinculado pela seção Development da barra lateral do PR

## Definition of Done

- Implementação completa
- CI verde no PR
- Testes novos para comportamento novo
- Revisão aprovada
- Se a mudança é visível: demo (vídeo ou prints de antes e depois) no PR e aprovação de design/produto quando fizer sentido
- Documentação atualizada quando o comportamento documentado mudou, como pede a seção [Documentação no PR](#documentação-no-pr)
- PR mergeado e branch apagada

Código mergeado com documentação desatualizada não está pronto.

## Motivos de rejeição

- PR grande misturando mudanças sem relação entre si
- Código que parece certo mas nunca foi executado
- Falta de tratamento de erro em um caminho que pode falhar
- Copiar e colar sem adaptar
- Comentários gerados que não batem com o código
- Falta de `Closes #N` quando existe uma issue

## Dúvidas

Fale com a liderança do time ou consulte o [AGENTS.md](../AGENTS.md) para as regras de colaboração com agentes de IA.
