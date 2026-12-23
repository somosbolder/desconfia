# DesconfIA

<p align="center">
  <img src="./docs/images/readme/player-idle.gif" width="160" alt="Marli, a personagem controlada pelo jogador, em animação de espera">
  <img src="./docs/images/readme/npc-idle.gif" height="108" alt="Sof-IA, a IA do jogo, em animação de espera">
</p>

Jogo que treina profissionais a verificar respostas de IA antes de usá-las no trabalho.

Você controla Marli em duas fases. Em cada uma, você faz reparos e decisões que pedem checagem do que a IA respondeu. Cada desafio mede uma competência de uso crítico de IA.

## Jogue

Uma instituição cria links de convite por grupo. O link abre o jogo sem cadastro.

Para rodar o jogo na sua máquina, veja [Para desenvolvedores](#para-desenvolvedores).

## O que tem no jogo

O jogo tem duas fases.

- **Fase 1:** Reparo de Instrução, Reparo de Evidências, Reparo de Verificação e Decisão de Supervisão.
- **Fase 2:** Reparo de Contexto, Reparo de Clareza, Reparo de Protocolo e Decisão de Supervisão. A Fase 2 também tem a luta contra o chefe.

Tokens de IA são coletados no mapa e pagam o terminal de Supervisão no andar 4.

## Personagens

- **Marli** é a personagem que você controla.
- **Sof-IA** é a IA do jogo.

## Painel da instituição

Uma instituição se cadastra em `/register`, com e-mail e senha ou com uma conta Google, e entra em `/login`. O login só entra depois de confirmar o e-mail.

O painel mostra só números agregados. Nenhum número identifica uma pessoa. Um recorte com menos de 10 jogadores aparece como "amostra insuficiente".

O painel conta só as partidas jogadas pelos links de convite da instituição. O menu tem Resumo, Links de convite, Conta e Termos de uso.

Em Links de convite, a instituição cria um link por grupo, copia e apaga. O nome do grupo é livre.

Os filtros são Período, com padrão de últimos 30 dias, e Grupo, com toda a instituição como padrão.

### Resumo

<img src="./docs/images/readme/painel-resumo.png" alt="Página Resumo do painel da instituição, com os cartões de participação, conclusão das fases e tempo mediano">

Os cartões de Participação medem:

- **Jogadores únicos:** pessoas distintas que começaram a jogar no período, contadas pelo identificador anônimo do navegador.
- **Sessões iniciadas:** sessões de jogo no período. Uma pessoa pode abrir mais de uma.
- **Conclusão da Fase 1 e da Fase 2:** pessoas que concluíram a fase, divididas pelas que a iniciaram.
- **Jogadores com retry:** pessoas com duas ou mais tentativas em algum desafio, divididas pelas que iniciaram algum desafio.
- **Tempo mediano da Fase 1 e da Fase 2:** mediana do tempo de jogo registrado na conclusão da fase, entre quem concluiu.

### Diagnóstico por desafio

<img src="./docs/images/readme/painel-diagnostico.png" alt="Tabela Diagnóstico por desafio, com uma linha para cada um dos oito desafios das duas fases">

Cada linha é um desafio. As colunas são:

- **Iniciaram:** pessoas distintas que abriram o desafio.
- **Conclusão:** pessoas que concluíram o desafio, divididas pelas que o iniciaram.
- **Retry:** pessoas com duas ou mais tentativas, divididas pelas que iniciaram o desafio.
- **Total de retries:** soma das tentativas além da primeira, pessoa a pessoa. Conta tentativas, não pessoas.
- **Tentativas:** média e mediana de tentativas por pessoa no desafio.
- **Acerto na 1ª:** pessoas que acertaram na primeira tentativa, divididas pelas que fizeram alguma tentativa.
- **Tempo mediano:** mediana do tempo de resolução registrado na conclusão do desafio, entre quem concluiu.

### Funil

<img src="./docs/images/readme/painel-funil.png" alt="Funil de cada fase, com o número de pessoas e as porcentagens em cada etapa">

O funil mostra as pessoas distintas que chegaram a cada etapa de cada fase. A primeira porcentagem é sobre quem iniciou a fase. A segunda é sobre a etapa anterior.

### Chefe e tokens

<img src="./docs/images/readme/painel-chefe-e-tokens.png" alt="Cartões da luta contra o chefe da Fase 2 e dos tokens de IA nas duas fases">

A luta mede o jogo, não uma competência de uso de IA. Por isso ela fica fora do diagnóstico, do funil e das recomendações.

Os cartões da luta contra o chefe da Fase 2 são:

- **Vitória contra o chefe:** pessoas que derrotaram o chefe, divididas pelas que começaram a luta.
- **Lutas por pessoa:** mediana de lutas por pessoa, entre quem terminou pelo menos uma.
- **Tempo da luta vencida:** mediana do tempo da primeira luta vencida, entre quem derrotou o chefe.

Os cartões de tokens de IA mostram cada fase. Jogar a fase de novo não conta o mesmo token duas vezes.

- **Tokens coletados:** média de tokens diferentes por pessoa, entre quem coletou algum.
- **Tokens gastos:** média gasta no terminal de Supervisão, na primeira vez que ele liga para cada pessoa.
- **Custo inteiro pago:** pessoas que tinham tokens para o custo inteiro do terminal, divididas pelas que o ligaram.

## Integrações opcionais

- **Login com Google:** o botão só aparece com `AUTH_GOOGLE_ID` e `AUTH_GOOGLE_SECRET` definidos.
- **E-mail:** sem `SMTP_HOST`, nenhum e-mail sai. Em desenvolvimento, o link de confirmação ou de troca de senha aparece no log do back.

## Para desenvolvedores

Você precisa de Node.js 24.15.0 com npm 11, Docker com Compose e Git. Peça acesso à organização bolder42 no GitHub antes de clonar.

```bash
git clone git@github.com:bolder42/desconfia.git
cd desconfia
cp .env.example .env
make up
make db-migrate
```

Abra http://localhost e clique em Jogar.

- [Ambiente local](./docs/tecnico/ambiente-local.md): passos completos, variáveis de ambiente e testes no navegador
- [Índice da documentação](./docs/INDEX.md)

## Como contribuir

Crie a sua branch a partir de `develop` e abra o pull request para `develop`. Siga o [CONTRIBUTING](./docs/CONTRIBUTING.md).

## Segurança

Relate vulnerabilidades de forma privada, pelo reporte privado do GitHub, e não em issue pública. Veja o [SECURITY.md](./SECURITY.md).

## Licença e créditos

**Código-fonte: [MIT](./LICENSE).**

**Assets não são MIT.** Os arquivos de arte, som e conteúdo seguem o [ASSETS-LICENSE.md](./ASSETS-LICENSE.md). A maior parte exige atribuição. O crédito de cada arquivo está em [CREDITS.md](./CREDITS.md).

O DesconfIA herda o codebase e as mecânicas do Guardião da Cultura. Os créditos dessa parte também estão em CREDITS.md.

Marcas e nomes institucionais não são licenciados. Veja o [NOTICE](./NOTICE).

> **Vai reutilizar algum asset?** Os assets da equipe são CC BY 4.0, e o uso exige crédito. Os créditos estão em [CREDITS.md](./CREDITS.md), e o termo completo está em [ASSETS-LICENSE.md](./ASSETS-LICENSE.md).

## Mantenedora

**Mantenedora:** [@anacarla-42](https://github.com/anacarla-42), responsável padrão pelas revisões em `.github/CODEOWNERS`.
