# Comandos do planejamento

Troque `OWNER/REPO` pelo repositório que a pessoa confirmou. `ORG` e `OWNER` são o dono desse repositório. Leia antes de perguntar. Não reuse id de outra conversa.

## Ler

Conta:

```bash
gh api user --jq .login
```

Labels:

```bash
gh label list --repo OWNER/REPO --limit 100
```

Milestones, abertas e fechadas. Sem `state=all` a API devolve só as abertas e um nome repetido passa despercebido.

```bash
gh api "repos/OWNER/REPO/milestones?state=all" --jq '.[] | {number, title, due_on, state}'
```

Épicos abertos, pelo tipo. A label `epic` não marca todos.

```bash
gh api graphql -f query='
query {
  repository(owner:"OWNER", name:"REPO") {
    issues(first:100, states:OPEN) { nodes { number title issueType { name } } }
  }
}' --jq '.data.repository.issues.nodes[] | select(.issueType.name=="Epic") | "\(.number) \(.title)"'
```

Tipos de issue da organização. O `node_id` entra em `issueTypeId`. O `id` numérico a mutation recusa.

```bash
gh api orgs/ORG/issue-types --jq '.[] | {name, node_id}'
```

Campos da organização. O `id` numérico entra em `field_id`. Mostre `options[].name`.

```bash
gh api orgs/ORG/issue-fields --jq '.[] | {name, id, options: [.options[]?.name]}'
```

Projetos do dono:

```bash
gh project list --owner OWNER --limit 30
```

Campos de um projeto. Guarde o id do campo, o id de cada opção e o id de cada iteração. Pergunte só os de `dataType` `SINGLE_SELECT`, `ITERATION`, `DATE`, `TEXT` e `NUMBER`.

```bash
gh api graphql -f query='
query($id:ID!) {
  node(id:$id) {
    ... on ProjectV2 {
      fields(first:40) {
        nodes {
          __typename
          ... on ProjectV2FieldCommon { id name dataType }
          ... on ProjectV2SingleSelectField { options { id name } }
          ... on ProjectV2IterationField {
            configuration { iterations { id title startDate duration } }
          }
        }
      }
    }
  }
}' -f id=PROJECT_NODE_ID
```

Sprint atual: a iteração em que `startDate <= hoje < startDate + duration`, com `duration` em dias.

Campo do projeto com o mesmo nome de um campo da organização é o da organização. Grave com `updateIssueFieldValue` ou com o PUT de `issue-field-values`.

Item da issue no projeto:

```bash
gh api graphql -f query='
query {
  repository(owner:"OWNER", name:"REPO") {
    issue(number:N) {
      id
      projectItems(first:10) {
        nodes { id project { title } }
      }
    }
  }
}'
```

O `id` da issue entra em `updateIssue`. O `id` do `projectItems` entra na mutation do board.

Valores gravados no item:

```bash
gh api graphql -f query='
query($id:ID!) {
  node(id:$id) {
    ... on ProjectV2Item {
      fieldValues(first:30) {
        nodes {
          ... on ProjectV2ItemFieldSingleSelectValue { name field { ... on ProjectV2FieldCommon { name } } }
          ... on ProjectV2ItemFieldIterationValue { title field { ... on ProjectV2FieldCommon { name } } }
          ... on ProjectV2ItemFieldDateValue { date field { ... on ProjectV2FieldCommon { name } } }
        }
      }
    }
  }
}' -f id=ITEM_NODE_ID
```

Tipo e épico pai:

```bash
gh api graphql -f query='
query {
  repository(owner:"OWNER", name:"REPO") {
    issue(number:N) { issueType { name } parent { number } }
  }
}' --jq .data.repository.issue
```

Campos da organização gravados:

```bash
gh api repos/OWNER/REPO/issues/N/issue-field-values \
  -H "X-GitHub-Api-Version: 2026-03-10" \
  --jq '[.[] | {issue_field_name, valor: (.single_select_option.name // .value)}]'
```

## Gravar

Milestone. Omita `due_on` quando a pessoa pediu sem prazo.

```bash
gh api --method POST repos/OWNER/REPO/milestones \
  -H "Accept: application/vnd.github+json" \
  --input - << 'EOF'
{"title":"TITULO","description":"DESCRICAO","due_on":"YYYY-MM-DDT12:00:00Z"}
EOF
```

`due_on` sempre com `T12:00:00Z`. O GitHub guarda `YYYY-MM-DDT00:00:00Z` e a tela mostra esse dia. No POST, `T00:00:00Z` volta com um dia a menos. `T12:00:00Z` preserva o dia no POST e no PATCH. Leia de volta e compare.

Issue. Sem `--project`: ele consulta Projects classic e a criação falha.

```bash
gh issue create --repo OWNER/REPO --title "TITULO" --body-file CORPO.md
```

Issue no projeto. Leia `projectItems` antes, a automação do board pode já ter adicionado. `PROJECT_NUMBER` é o número da lista `gh project list`.

```bash
gh project item-add PROJECT_NUMBER --owner OWNER --url https://github.com/OWNER/REPO/issues/N
```

Tipo, com o node id da issue e o `node_id` do tipo:

```bash
gh api graphql -f query='
mutation($id:ID!, $type:ID!) {
  updateIssue(input:{id:$id, issueTypeId:$type}) { issue { number } }
}' -f id=ISSUE_NODE_ID -f type=TYPE_ID
```

Campos da organização. Inclua todo campo que deve continuar preenchido.

```bash
gh api --method PUT repos/OWNER/REPO/issues/N/issue-field-values \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2026-03-10" \
  --input - << 'EOF'
{"issue_field_values":[{"field_id":123,"value":"XS"},{"field_id":456,"value":"2026-11-17"}]}
EOF
```

Data vai como string ISO. Seleção vai como o nome da opção, não o id.

Um campo da organização só, sem reenviar os outros. `FIELD_NODE_ID` é o `node_id` de `orgs/ORG/issue-fields`. Troque `dateValue` por `singleSelectOptionId`, `textValue` ou `numberValue` conforme o tipo. `delete:true` esvazia.

```bash
gh api graphql -f query='
mutation($issue:ID!, $field:ID!, $value:String!) {
  updateIssueFieldValue(input:{
    issueId:$issue,
    issueField:{ fieldId:$field, dateValue:$value }
  }) { issueFieldValue { ... on IssueFieldDateValue { value } } }
}' -f issue=ISSUE_NODE_ID -f field=FIELD_NODE_ID -f value=YYYY-MM-DD
```

Board. Uma mutation por campo. Troque o `value`.

```bash
gh api graphql -f query='
mutation($project:ID!, $item:ID!, $field:ID!, $option:String!) {
  updateProjectV2ItemFieldValue(input:{
    projectId:$project, itemId:$item, fieldId:$field,
    value:{ singleSelectOptionId:$option }
  }) { projectV2Item { id } }
}' -f project=PROJECT_NODE_ID -f item=ITEM_NODE_ID -f field=FIELD_ID -f option=OPTION_ID
```

Sprint: `value:{ iterationId:$option }`.

Data, com variável tipada:

```bash
gh api graphql -f query='
mutation($project:ID!, $item:ID!, $field:ID!, $date:Date!) {
  updateProjectV2ItemFieldValue(input:{
    projectId:$project, itemId:$item, fieldId:$field,
    value:{ date:$date }
  }) { projectV2Item { id } }
}' -f project=PROJECT_NODE_ID -f item=ITEM_NODE_ID -f field=FIELD_ID -f date=YYYY-MM-DD
```

Sub-issue. `SUB_ID` é o id numérico da filha, o campo `id` do REST, não o `number`.

```bash
gh api repos/OWNER/REPO/issues/N --jq .id
```

```bash
gh api --method POST repos/OWNER/REPO/issues/NUMERO_DO_PAI/sub_issues \
  -H "Accept: application/vnd.github+json" \
  -H "X-GitHub-Api-Version: 2026-03-10" \
  --input - << 'EOF'
{"sub_issue_id": 1234567890}
EOF
```

## O que já quebrou

- `-f sub_issue_id=123` envia string. A API pede inteiro. Use `--input` com JSON.
- PUT de `issue-field-values` apaga campo que não vier no corpo.
- Fechar a issue pode pôr o Status do board em Done. Reabrir não tira de Done.
- A lateral do projeto pode mostrar vazio depois de uma mutation que a leitura já confirma.
- Priority e Área do projeto podem existir sem nenhuma opção. O campo de Área da organização é outra lista e não repete as labels do repositório.
- Criar sprint nova pela API não foi feito. Não tente um payload novo.
- `gh issue create --project` falha com `Projects (classic) is being deprecated`. Nada é criado.
- `gh project item-add` em issue que a automação já adicionou devolve `Content already exists in this project`. Não é falha.
- Start date e Target date no board recusam `updateProjectV2ItemFieldValue` com `must be updated using the updateIssueFieldValue mutation`. São os campos da organização. Grave com `updateIssueFieldValue` ou com o PUT de `issue-field-values`.
- POST de milestone com `due_on` em `T00:00:00Z` grava um dia a menos. Use `T12:00:00Z`.
