---
name: release
description: Lança uma versão do DesconfIA em produção, do CHANGELOG ao CD Production. Use quando pedirem para fazer, lançar ou publicar uma release ou uma versão, ou com /release.
---

# Release

Leva a `develop` para produção como `vX.Y.Z`, pelo fluxo do [VERSIONING.md](../../../docs/VERSIONING.md). Hotfix e rollback seguem o VERSIONING.md, fora desta skill.

A skill para uma vez só, no passo 3. Depois do OK, ela faz push, abre e mergeia PRs, cria tag e release e roda o CD Production sem perguntar de novo. É a única exceção ao "Never merge" do [AGENTS.md](../../../AGENTS.md).

Qualquer falha de check, merge ou deploy encerra a skill. Mostre o erro e o link e devolva a decisão a quem pediu.

Todos os comandos usam `R=somosbolder/desconfia`. Os textos de PR e de CHANGELOG seguem a seção [Escrita](../../../docs/CONTRIBUTING.md#escrita). Todo corpo de PR abre com `> <sub><i>Feito com IA, sob direção e revisão humanas.</i></sub>` e segue o `.github/pull_request_template.md`.

## 1. Pré-checagem

Rode `git fetch origin --tags` e confira cada item. Se algum falhar, pare e diga qual.

- `TZ=America/Sao_Paulo date +%u` dá de 1 a 4. Sexta e fim de semana só passam com pedido explícito no chat para lançar mesmo assim
- A execução mais recente do CD Staging na `develop` terminou com `success`, e o `headSha` dela é o `origin/develop`:

  ```bash
  gh run list -R $R --workflow cd-staging.yml --branch develop --limit 1 --json conclusion,headSha
  ```

- Não há PR aberto da `develop` para a `main`: `gh pr list -R $R --base main --head develop --state open`

## 2. Rascunho

**Retomada.** Se já existe um PR aberto de `chore/release-v*` para a `develop`, a versão e o CHANGELOG são os dele. Leia o diff e confira com a lista de PRs abaixo. Se o PR deixou de fora alguma regra desta seção, inclusive a data, a correção entra no rascunho. Depois siga para o passo 3.

**Última versão.** `git tag -l 'v*' --sort=-v:refname | head -1`. A data dela sai de `git log -1 --format=%cI <tag>`.

**PRs da versão.** Os PRs mergeados na `develop` depois da última tag, sem os de título `chore(release)`:

```bash
gh pr list -R $R --base develop --state merged --search "merged:>=<data da tag>" --json number,title,closingIssuesReferences
```

**Número.** Algum PR `feat` sobe o MINOR. Sem `feat`, sobe o PATCH. Um título com `!:` ou um PR que quebra o progresso salvo leva a uma pergunta sobre o MAJOR. Um número pedido no chat vale mais que a regra.

**Seção do CHANGELOG.** Entra no topo do `docs/CHANGELOG.md`, logo depois do parágrafo de abertura, como `## [X.Y.Z] - AAAA-MM-DD`. A data é a do dia em que a release sai, em `TZ=America/Sao_Paulo date +%F`.

- As categorias são as do Keep a Changelog já usadas no arquivo: Adicionado, Alterado, Corrigido, Removido e Problemas conhecidos
- Cada linha descreve uma mudança que quem joga ou quem opera o jogo percebe. Termina com o link da issue no formato `na [#N](https://github.com/somosbolder/desconfia/issues/N)`
- PRs de documentação, CI ou processo ficam fora
- Os Problemas conhecidos da versão anterior continuam se a issue ainda está aberta

O passo termina quando cada PR da lista está numa linha do CHANGELOG ou marcado como fora, com o motivo.

## 3. OK

Mostre, nesta ordem:

1. A última versão e a versão nova
2. Os PRs, separados entre os que entram no CHANGELOG e os que ficam fora
3. A seção do CHANGELOG completa
4. As ações dos passos 4 a 6, em uma linha cada

Espere um sim claro. Um pedido de mudança refaz o passo 2 e mostra tudo de novo.

## 4. Preparação

Se o PR de preparação já existe, faça push das correções aprovadas no passo 3 na branch dele e siga para os checks.

```bash
git checkout -b chore/release-vX.Y.Z origin/develop
# escreva a seção do CHANGELOG
npm version X.Y.Z --no-git-tag-version --workspace front
git commit -am "chore(release): prepara a vX.Y.Z"
git push -u origin chore/release-vX.Y.Z
gh pr create -R $R --base develop --title "chore(release): prepara a vX.Y.Z" --label release --body-file <corpo>
```

Espere os checks e faça o merge com squash:

```bash
gh pr checks <N> -R $R --watch --fail-fast
gh pr merge <N> -R $R --squash --delete-branch
```

Se a permissão do agente bloquear o `--delete-branch`, faça o merge sem ele e cite a branch que ficou no relatório.

O passo termina quando `git show origin/develop:front/package.json` mostra a versão `X.Y.Z`.

## 5. Publicação

```bash
gh pr create -R $R --base main --head develop --title "chore(release): vX.Y.Z" --label release --body-file <corpo>
gh pr checks <N> -R $R --watch --fail-fast
gh pr merge <N> -R $R --merge
```

Este merge leva só `--merge`. A branch de origem é a `develop`, que continua existindo.

Crie a tag anotada no commit de merge e a GitHub Release. As notas são a seção do CHANGELOG sem o título:

```bash
SHA=$(gh pr view <N> -R $R --json mergeCommit -q .mergeCommit.oid)
git fetch origin main
git tag -a vX.Y.Z -m vX.Y.Z "$SHA"
git push origin vX.Y.Z
git show "$SHA":docs/CHANGELOG.md | awk '/^## \[X\.Y\.Z\]/{f=1;next} /^## \[/{f=0} f' > notas.md
gh release create vX.Y.Z -R $R --title vX.Y.Z --notes-file notas.md --verify-tag
```

O passo termina quando `gh release view vX.Y.Z -R $R` mostra a release com as notas.

## 6. Deploy

Antes de rodar o CD, guarde a lista de arquivos estáticos que produção serve hoje:

```bash
curl -s https://desconf-ia.com/game | grep -o '/_next/static/[^"]*' | sort -u > antes.txt
```

```bash
gh workflow run cd-production.yml -R $R --ref main
gh run list -R $R --workflow cd-production.yml --branch main --limit 1 --json databaseId,headSha,status
gh run watch <id> -R $R --exit-status
```

A execução certa é a que tem `headSha` igual ao commit de merge. Se a lista ainda não mostra essa execução, consulte de novo. O `gh run watch` passa de dois minutos, então rode em segundo plano.

O CD só publica as imagens. A VPS confere a imagem `main` a cada 5 minutos e troca o container depois, então produção pode servir a versão anterior por até 5 minutos depois do CD verde. Por isso, `200` em `/game` não prova o deploy.

O passo termina quando produção serve a versão nova:

- Se `git diff <tag anterior> vX.Y.Z --stat -- front` mostra mudança, consulte a lista de arquivos estáticos a cada 20 segundos até ela ficar diferente do `antes.txt`. Depois de 10 minutos sem mudança, o deploy falhou
- Se o diff do `front` está vazio, o build é igual ao anterior. Basta `curl -s -o /dev/null -w '%{http_code}' https://desconf-ia.com/game` responder `200`

## 7. Relatório

Liste os links do PR de preparação, do PR da release, da tag, da GitHub Release e da execução do CD Production.

Lembre os passos manuais do VERSIONING.md: jogar a fase em produção do início ao fim como convidado e conferir no PostHog se os eventos da sessão chegaram.
