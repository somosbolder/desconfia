---
name: github-planejamento
description: >-
  Cria e atualiza milestones, épicos, issues, tasks, spikes, features e campos
  de board e sprint no GitHub. Use quando o usuário for criar ou preencher
  planejamento no GitHub, milestone, épico, issue, task, spike, feature,
  sprint ou projeto. Pergunta cada campo e mostra o que vai gravar antes de
  escrever.
---

# Planejar no GitHub

Não presumir nada. Sempre questionar o usuário e dizer o que vai criar antes de fazer. Sugerir valor é permitido. Gravar sugestão que a pessoa não aceitou não é.

A pasta do workspace, a conversa anterior e o dono do `gh` não escolhem repositório, projeto, milestone, sprint, tipo, label, pessoa, data nem status.

## Ordem

1. Mostre a conta com `gh api user --jq .login`. Pergunte se é a conta que deve escrever. Se não for, peça a troca, veja Conta e escopo.
2. Pergunte o repositório, no formato `owner/repo`.
3. Pergunte o que esta leva cria ou atualiza. Pode ser mais de um item. Não comece o segundo antes de confirmar o primeiro.
4. Leia as opções vivas. Os comandos estão em [reference.md](reference.md).
5. Pergunte cada campo da lista do tipo. Mostre as opções lidas e a sugestão, veja Sugestões. Aceite um valor, "aceito a sugestão" ou "deixar vazio". Não aceite silêncio, "o de sempre" nem "você escolhe".
6. Mostre o preview e espere um sim explícito. Vale "sim", "pode" ou "cria". Outra frase não autoriza.
7. Grave. Leia de volta. Mostre o que ficou, com o link. Se um campo não voltou, diga qual. Não diga que a lateral do GitHub já atualizou.

Um sim vale para o preview mostrado. Mudou um campo, mostre de novo.

Se a ferramenta de perguntas com opções estiver disponível, use-a. Até 4 perguntas por vez. Lista longa em texto trava a conversa.

Resposta curta que cabe em mais de um item ou campo: repita o que entendeu antes de seguir. Erro de digitação óbvio entra no mesmo aviso.

## Falha no meio da gravação

Pare no primeiro erro. Leia de volta o que já gravou. Mostre o que ficou e o que faltou.

Outro comando com os mesmos valores, no mesmo lugar, não pede sim novo. Diga a troca. Valor que muda de lugar, como do board para a organização, pede preview novo.

## Conta e escopo

Se a conta estiver errada, peça para trocar com `gh auth switch -h github.com -u LOGIN`. Se a conta certa não estiver logada, peça `gh auth login -h github.com`. Mostre a conta de novo antes de seguir.

Ler projeto exige o escopo `read:project`. Escrever no board exige `project`. Se a API recusar, pare e peça:

```bash
gh auth refresh -h github.com -s read:project,project
```

## O que perguntar

Leia o template em `.github/ISSUE_TEMPLATE/` do repositório escolhido, o `CONTRIBUTING` e o `AGENTS.md`, se existirem. Pergunte o que o template deixa em aberto. Não invente seção.

Se o `AGENTS.md` pedir a linha de IA, o corpo abre com `> <sub><i>Feito com IA, sob direção e revisão humanas.</i></sub>`. Ela aparece no preview.

Para todo item de issue, pergunte também os campos que a API listar na organização e no projeto escolhido. Campo sem opção cadastrada: diga isso e pergunte se fica vazio. Do projeto, pergunte só campos `SINGLE_SELECT`, `ITERATION`, `DATE`, `TEXT` e `NUMBER`. Os outros a mutation não grava.

Campo do projeto com o mesmo nome de um campo da organização, como Start date e Target date, é o campo da organização exibido no board. Não pergunte onde gravar. Grave como campo da organização. A mutation do board recusa. O `__typename` não distingue, compare pelo nome.

Datas do board. Start date e Target date desenham a barra no roadmap. `final date` é campo próprio do board e não aparece no roadmap. Quando a pessoa disser "data final" ou "prazo", diga isso e pergunte quais campos.

**Milestone.** Título. Descrição. Prazo, ou sem prazo.

**Epic, Task, Spike, Feature, Bug, Documentation.** Tipo, escolhido da lista `issue-types`. Título. Cada seção do template. Labels, da lista do repositório. Assignee, ou ninguém. Milestone, ou nenhuma. Épico pai, ou nenhum. Projeto, ou nenhum. Cada campo da organização. Cada campo do projeto, inclusive Status, Size, Sprint, Start date, Target date e final date quando existirem.

Spike no template pode nascer como Task com label `spike`, e a organização pode ter um tipo Spike. Pergunte qual dos dois.

**Atualizar um card.** Número da issue. O que muda. Valor novo, escolhido da lista viva.

**Sprint.** Liste as iterações do projeto e pergunte qual. Criar uma iteração nova não foi verificado. Se a pessoa quiser uma sprint que não existe, peça para criá-la na tela do projeto e liste de novo. Não invente a mutation.

**Nome que não existe.** Milestone ou épico citado sem item na lista viva, inclusive fechados: diga isso e ofereça usar um existente, criar ou deixar vazio. Se for criar, o item novo entra na fila antes do item que depende dele, com perguntas e preview próprios.

## Sugestões

Para cada campo do item, sugira um valor e diga o motivo em uma frase. Conta e repositório não recebem sugestão.

A sugestão vem só de fontes que a pessoa pode conferir:

- O que a pessoa disse nesta leva sobre o item.
- As regras do `CONTRIBUTING`, como título com verbo no infinitivo, Size pelo esforço em dias e label pela área tocada.
- O template do tipo, que já define Type e label.
- As opções vivas, como a milestone aberta de prazo mais próximo, a iteração que contém a data de hoje e o Status inicial do board.

Sem fonte, não sugira. Diga "sem sugestão" e pergunte. Assignee só recebe sugestão se a pessoa citou quem executa.

A sugestão usa um valor que existe na lista lida. Nunca sugira opção que a API não devolveu.

Para agilizar, mostre os campos de uma vez, cada um com a sugestão. A pessoa pode aceitar todas, trocar algumas ou esvaziar outras. Campo que a pessoa não comentou continua em aberto. Pergunte de novo antes do preview.

Só valor aceito entra no preview. Sugestão sem resposta não entra.

## Preview

```text
Conta: login
Repositório: owner/repo
Ação: criar ou atualizar
Tipo:
Título:
Corpo: resumo das seções
Labels:
Assignee:
Milestone:
Épico pai:
Projeto:
Campos da organização: nome = valor
Campos do projeto: nome = valor

Posso gravar isso? Responda sim, pode ou cria.
```

Campo que a pessoa deixou vazio fica no preview com "vazio" ao lado do nome.

## Duas gravações

`gh issue create` e `gh issue edit` gravam título, corpo, label, assignee e milestone. Não gravam tipo, campos da organização nem campos do projeto.

Tipo: `updateIssue` com `issueTypeId`, depois de criada.

Campos da organização: `updateIssueFieldValue` grava um campo e não toca os outros. Prefira-a para atualizar. O `PUT` em `issue-field-values` troca a lista inteira. Se usar o PUT, repita no preview os valores que devem permanecer.

Projeto: a issue precisa virar item do projeto antes de receber campo. Não use `--project` no `gh issue create`, ele consulta Projects classic e falha. Crie a issue, leia `projectItems` e, se ela ainda não estiver no projeto, use `gh project item-add`. A automação do board pode já tê-la adicionado.

Campos do projeto: `updateProjectV2ItemFieldValue` no item da issue naquele projeto. Seleção usa o id da opção. Sprint usa o id da iteração. Data usa `YYYY-MM-DD`. Campo com nome de campo da organização é gravado como campo da organização.

Milestone com prazo: envie `due_on` como `YYYY-MM-DDT12:00:00Z`. Meia-noite UTC no POST grava o dia anterior. Leia de volta e compare com a data pedida.

Sub-issue: `POST` em `/issues/{numero-do-pai}/sub_issues` com o id numérico da filha. O número da issue não serve. `-f` manda texto e a API recusa. Mande JSON.

Fechar a issue pode mover o Status do board para Done. Reabrir a issue não devolve o Status. Não feche sem pergunta própria, separada do sim da criação.

Os detalhes dos comandos estão em [reference.md](reference.md).
