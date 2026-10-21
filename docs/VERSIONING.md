# Versionamento e release

Como o DesconfIA numera versões, abre releases e publica em produção. Adaptado do `docs/pt-BR/VERSIONING.md` do [Guardião da Cultura](https://github.com/Labs-de-Games/guardiao-da-cultura). O DesconfIA não tem back nem banco, então os passos de backup e de migração do Guardião não entram.

## Ambientes

| Ambiente | Branch | Como publica | Versão |
|---|---|---|---|
| Homologação | `develop` | `cd-staging.yml`, a cada merge na `develop` | Sem tag. A imagem sai como `develop-<sha curto>` |
| Produção | `main` | `cd-production.yml`, por disparo manual | Tag SemVer no commit da `main`. A imagem sai como `main-<sha curto>` |

O `cd-production.yml` falha se for disparado de qualquer branch que não seja a `main`.

## Números de versão

O DesconfIA segue o [Semantic Versioning](https://semver.org/lang/pt-BR/), no formato `MAJOR.MINOR.PATCH`.

- **MAJOR** sobe quando a versão nova quebra algo que o jogador ou quem integra o jogo já usa, como o progresso salvo no navegador
- **MINOR** sobe quando entra funcionalidade nova compatível, como uma fase ou um minijogo
- **PATCH** sobe quando entra só correção compatível

Enquanto o MAJOR for 0, o jogo está em desenvolvimento, e um MINOR também pode quebrar compatibilidade. A primeira release é a `v0.1.0`, com a Fase 1.

## Branches e tags

- `main` reflete o que está em produção
- `develop` tem o código mais recente, em validação na homologação
- `hotfix/vX.Y.Z` corrige produção com urgência. Sai da `main` e abre PR para a `main`

A release sai da própria `develop`, por um PR da `develop` para a `main`. A branch `release/*` não é mais usada.

Toda release publicada ganha uma tag imutável `vX.Y.Z` no commit de merge da `main`.

Numa release normal, a `develop` já tem tudo o que vai para a `main`. Por isso, não há back-merge. O commit de merge fica só na `main` e não gera conflito no PR da release seguinte.

Depois de um hotfix, o back-merge da `main` para a `develop` é obrigatório. Sem ele, a correção sai de produção na release seguinte.

## Janelas de release

Por enquanto, o DesconfIA usa as janelas do Guardião, no horário de Brasília.

| Tipo | Dias | Horário |
|---|---|---|
| MINOR ou PATCH | Segunda | 13h a 15h |
| MINOR ou PATCH | Terça e quinta | 13h a 19h |
| MAJOR | Quinta | 13h a 15h |
| Hotfix | Qualquer dia, com aprovação | Logo depois da validação, evitando o fim do dia |

Release fora de hotfix não sai na sexta, em véspera de feriado nem em dia de divulgação pública.

## Como fazer uma release

### Preparação

A preparação é um PR comum para a `develop`.

1. Confira que o CI está verde na `develop` e que a homologação roda o código que vai sair
2. Crie a branch `chore/release-vX.Y.Z` a partir da `develop`
3. Mova as entradas de `[Não lançado]` do [CHANGELOG](./CHANGELOG.md) para uma seção `[X.Y.Z]` com a data. A seção `[Não lançado]` continua no topo, vazia
4. Suba a versão em `front/package.json` e no `package-lock.json` da raiz. O comando abaixo, rodado na raiz, muda os dois arquivos:

   ```bash
   npm version X.Y.Z --no-git-tag-version --workspace front
   ```

5. Abra o PR para a `develop` com o título `chore(release): prepara a vX.Y.Z` e a label `release`
6. Faça o merge como qualquer PR para a `develop`

### Publicação

1. Abra o PR da `develop` para a `main` com o título `chore(release): vX.Y.Z` e a label `release`
2. Faça o merge com "Create a merge commit", para a tag apontar para o commit que vai para produção
3. Crie a tag anotada `vX.Y.Z` no commit de merge e publique a tag:

   ```bash
   git checkout main
   git pull
   git tag -a vX.Y.Z -m vX.Y.Z
   git push origin vX.Y.Z
   ```

4. Publique a GitHub Release da tag com o título `vX.Y.Z`. As notas são o conteúdo da seção `[X.Y.Z]` do CHANGELOG, sem o título da seção:

   ```bash
   gh release create vX.Y.Z --title vX.Y.Z --notes-file notas.md
   ```

5. Rode o workflow CD Production na aba Actions, com a `main` selecionada
6. Acompanhe o deploy no Coolify até o container do front ficar saudável

### Depois

1. Abra o jogo em produção e jogue a fase do início ao fim como convidado
2. Confira no PostHog se os eventos da sessão chegaram

## Hotfix

1. Crie a branch `hotfix/vX.Y.Z` a partir da `main`. O PATCH sobe em relação à versão em produção
2. Faça a correção na branch
3. Na mesma branch, adicione a seção `[X.Y.Z]` ao CHANGELOG e suba a versão com o mesmo comando da preparação
4. Abra o PR para a `main` com a label `release`
5. Faça o merge com "Create a merge commit"
6. Siga os passos 3 a 6 da publicação e os passos de depois da release
7. Abra o back-merge, um PR da `main` para a `develop` com o título `chore(release): traz a vX.Y.Z de volta para a develop` e a label `release`
8. Faça o merge do back-merge com "Create a merge commit". Se o CHANGELOG conflitar, mantenha as entradas de `[Não lançado]` da `develop` e a seção nova do hotfix

> **Atenção.** No PR de back-merge, nunca clique em "Delete branch" depois do merge. A branch de origem desse PR é a `main`. Em 2026-10-21, esse botão apagou a `main`, que precisou ser recriada.

## Rollback

Volte para a versão anterior quando a release deixar o jogo indisponível sem diagnóstico rápido ou quebrar um fluxo central, como abrir a fase, completar um reparo ou concluir a fase.

1. Abra uma `hotfix/vX.Y.Z` a partir da `main`, com o revert do que quebrou
2. Siga a seção [Hotfix](#hotfix) até o back-merge
3. Avise o time no canal do projeto
4. Registre a causa no card da release em até 24 horas

As imagens anteriores continuam no GHCR como `main-<sha curto>`. A tag da release anterior diz qual commit, e portanto qual imagem, estava em produção.
