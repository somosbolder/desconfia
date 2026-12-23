# Política de segurança

## Como relatar uma vulnerabilidade

Não abra uma issue pública para um problema de segurança.

Relate pelo reporte privado de vulnerabilidades do GitHub:

1. Abra a [aba Security](https://github.com/somosbolder/desconfia/security) do repositório.
2. Escolha **Report a vulnerability**.
3. Descreva o problema, como reproduzi-lo e o que um atacante conseguiria fazer com ele.

O relato fica privado entre você e quem administra o repositório até a correção ser publicada. A pessoa responsável é [@anacarla-42](https://github.com/anacarla-42). Ela acompanha as notificações dos advisories.

O DesconfIA não tem e-mail de segurança. O advisory privado é o único canal.

## O que esperar

Todo relato recebe resposta na conversa do advisory. Não há prazo fixo para essa resposta. A correção ou o plano para uma vulnerabilidade confirmada é combinado com você na mesma conversa.

Se quiser crédito no advisory publicado, peça no relato.

## Escopo

Estão no escopo:

- O código deste repositório: o front em Next.js, o back em NestJS e a configuração de Docker e nginx.
- O login e as sessões do painel institucional, a confirmação de e-mail e a redefinição de senha.
- Qualquer falha que deixe alguém ler ou alterar dados de outra pessoa ou de outra instituição.
- Segredos ou credenciais expostos pelo próprio repositório.

Estão fora do escopo:

- Instâncias publicadas por terceiros. Relate a quem as mantém.
- Vulnerabilidades em dependências sem caminho explorável neste código. Relate ao projeto de origem. Se o caminho for explorável aqui, o relato está no escopo e precisa mostrar como.
- Resultados de scanners automáticos sem impacto demonstrado.
- Falta de headers de proteção ou de boas práticas sem um ataque concreto. Esses pontos podem virar issues comuns.
- Engenharia social, acesso físico e negação de serviço por volume de tráfego.

## Versões com suporte

Só a release mais recente e a branch `develop` recebem correções de segurança.

## Dados pessoais

O jogo não tem conta de jogador. O progresso fica no navegador. Os eventos do jogo levam um identificador anônimo do jogador.

As contas do painel institucional guardam e-mail, nome da instituição e hash da senha. Os tokens de sessão guardam o IP e o navegador. A lista completa está no [dicionário de dados](./docs/tecnico/dicionario-de-dados.md).

Se o relato envolver dados pessoais, diga isso no relato. Isso muda a prioridade da correção.
