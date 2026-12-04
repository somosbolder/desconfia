# Arquitetura e estrutura do repositório

> Decisão da spike [#3](https://github.com/bolder42/desconfia/issues/3). Data de referência: 25/09/2026. A stack está em [stack.md](./stack.md).
>
> Base: `Labs-de-Games/gameplate`, commit `8376df17`. Este documento descreve o layout que o DesconfIA terá depois da importação da [#32](https://github.com/bolder42/desconfia/issues/32). Atualize-o no mesmo PR que mudar a estrutura.

## Decisão

O DesconfIA mantém o monorepo da Rouanet: workspaces npm orquestrados pelo Turborepo, com `nginx/` e os arquivos de Compose na raiz. A [#116](https://github.com/bolder42/desconfia/issues/116) tirou o back NestJS e o Postgres do repositório, porque o PRD v1.1 tira o backend da Fase 1. A [#269](https://github.com/bolder42/desconfia/issues/269) trouxe os dois de volta para o dashboard institucional do épico [#267](https://github.com/bolder42/desconfia/issues/267). Os workspaces são `front` e `back`. Nada de Nx, `apps/` ou `libs/`, que aparecem no Architecture Decision Document histórico mas nunca chegaram ao código.

O código entra no `bolder42/desconfia` como cópia de `8376df17`, em um único commit que registra o SHA de origem. O histórico da Rouanet fica no gameplate. Correções da Rouanet entram uma a uma, como descreve [Upstream do gameplate](#upstream-do-gameplate).

## Respostas da spike

**P.1. Workspaces separados ou app único?** Na spike, separados, como vieram da Rouanet: o front em Next.js com o jogo dentro e o back em NestJS. Com a saída do back na #116, o repositório ficou com um app só, o front. A #269 recolocou o back como segundo workspace.

**P.2. Qual gerenciador de workspaces?** npm workspaces com Turborepo, que é o que a base usa. O Turborepo roda `dev`, `lint`, `typecheck`, `build` e `test` no workspace `front` e guarda cache de build.

**P.3. Qual a estrutura de pastas?** A da seção abaixo.

**P.4. O repositório precisa de um documento de arquitetura próprio?** Sim, é este. O `docs/ARCHITECTURE.md` do gameplate não vem na importação: ele está em inglês, descreve os minijogos culturais da Rouanet e já diverge do código em pontos como o quiz. Os contratos de API que ele documenta eram do back, que o DesconfIA não tem mais.

## Estrutura

```
desconfia/
├── front/                    # workspace Next.js
│   ├── src/
│   │   ├── app/              # rotas do App Router, incluindo /login, /register, /verify-email, /forgot-password, /reset-password e /institution
│   │   ├── game/             # Phaser: cenas, sistemas, mecânicas, objetos
│   │   ├── ui/               # overlays React: HUD e painéis
│   │   ├── components/       # componentes React compartilhados
│   │   ├── lib/              # persistência do convidado, PostHog, envio de eventos, áudio e indicadores do painel
│   │   └── shared/           # tipos e utilitários do front
│   ├── public/assets/        # arte, som, mapas e dados por fase
│   └── AGENTS.md
├── back/                     # workspace NestJS: API em /api/v1 e migrations do Postgres
│   ├── src/core/             # config, banco, logger, e-mail, health e guard global de JWT
│   ├── src/modules/          # users, auth e consent: conta, login, confirmação de e-mail e reset de senha da instituição
│   ├── src/shared/           # constantes espelhadas no front, como a versão dos termos
│   ├── test/
│   └── AGENTS.md
├── nginx/                    # proxy reverso e templates por ambiente
├── docs/                     # documentação do DesconfIA
├── .agents/skills/           # skills de agente herdadas (Phaser 4 e Next)
├── .github/                  # CI/CD, templates de issue e PR
├── compose.{development,staging,production}.yaml
├── Makefile
├── turbo.json
├── biome.json
├── package.json              # raiz dos workspaces
└── AGENTS.md
```

## Fronteiras

- **Phaser e React conversam só pelo EventBus tipado.** O jogo fica em `front/src/game` e não importa componentes React. Os overlays em `front/src/ui` não mexem em cenas. Um painel novo (resposta de IA, pistas, feedback) escuta e emite eventos.
- **Conteúdo fica fora do código.** Falas de NPC, colecionáveis, abertura em quadrinhos e configuração de fase ficam em `front/public/assets/data/levels/<fase>/` como JSON. Trocar o conteúdo de uma fase não deve exigir mudar uma cena.
- **O painel da instituição é isolado por instituição.** O front guarda o token do back só no cookie de sessão criptografado do NextAuth e o envia como Bearer. O back lê a instituição do token, nunca de um slug enviado pelo cliente. O `InstitutionScopeGuard` recusa com 403 um pedido que cite o slug de outra instituição. O `proxy.ts` passa só as rotas de `/institution` pelo `institutionGate.ts`, então o jogo segue sem login.
- **O painel lê os indicadores só do back.** O resumo em `/institution` chama o BFF `/api/institution/dashboard/metrics`, que repassa o token ao `GET /api/v1/dashboard/metrics`. Nenhum card lê o PostHog. Com menos de 10 jogadores no recorte, o painel mostra "amostra insuficiente" em vez dos números.
- **O gameplay roda no cliente.** Progresso, pontuação e badges do convidado ficam no localStorage. Os eventos do jogo saem do `analytics` de `front/src/game/systems/AnalyticsSystem.ts` para a API do DesconfIA, em `POST /api/v1/events`, e para o PostHog. A fila de reenvio fica em `front/src/lib/gameEventsApi.ts`. A lista está em [Instrumentação](../produto/primeira-fase.md#instrumentação).

## Runner do CI

Os workflows de `.github/workflows/` rodam por padrão nas labels `self-hosted`, `linux` e `desconfia`, em três runners registrados só no repositório `bolder42/desconfia`. O registro está na [#148](https://github.com/bolder42/desconfia/issues/148), e a troca dos nomes para `desconfia` está na [#186](https://github.com/bolder42/desconfia/issues/186). O motivo da troca para um runner self-hosted está em [runner-self-hosted.md](./runner-self-hosted.md).

Os três runners têm a mesma label, e o GitHub manda cada job para o primeiro que estiver livre. Cada runner roda um job por vez, então a VPS roda até três jobs ao mesmo tempo. O segundo e o terceiro runner existem para que jobs curtos, como Branch policy e Docs policy, não esperem atrás de CI e CD.

| Runner | Pasta | Serviço |
|---|---|---|
| `contabo-desconfia` | `/home/desconfia-runner/actions-runner` | `actions.runner.bolder42-desconfia.contabo-desconfia.service` |
| `contabo-desconfia-2` | `/home/desconfia-runner/actions-runner-2` | `actions.runner.bolder42-desconfia.contabo-desconfia-2.service` |
| `contabo-desconfia-3` | `/home/desconfia-runner/actions-runner-3` | `actions.runner.bolder42-desconfia.contabo-desconfia-3.service` |

O que os três dividem:

| Item | Valor |
|---|---|
| Máquina | VPS da Contabo, a mesma do Coolify e do Guardião da Cultura, com 4 vCPU e 7,8 GB de memória |
| Usuário | `desconfia-runner`, sem sudo |
| Docker | Rootless, do próprio `desconfia-runner`, em `unix:///run/user/1002/docker.sock` |
| Limites dos runners | 3 núcleos e 3 GB de memória no `desconfia-runners.slice`, somados para os três |
| Limites dos containers | 3 núcleos e 4 GB de memória no `user-1002.slice`, que só cobre o Docker rootless |
| Piso da produção | `MemoryLow=1536M` no `system.slice` |
| Prioridade de CPU | `CPUWeight=50` no `desconfia.slice` e no `user.slice`, contra 100 do `system.slice` |

Os serviços dos runners rodam no slice `/etc/systemd/system/desconfia-runners.slice`. Pelo hífen no nome, o systemd o põe dentro do `desconfia.slice`. O limite vale para o slice inteiro, não para cada runner. Com três jobs pesados ao mesmo tempo, os três dividem os 3 núcleos e os 3 GB, e cada um fica mais lento.

Cada serviço entra no slice por um drop-in `20-slice.conf` com `Slice=desconfia-runners.slice`. O serviço do `contabo-desconfia` também tem limite próprio de 3 núcleos e 5 GB, mas o teto de 3 GB do slice vale antes. Os serviços do `contabo-desconfia-2` e do `contabo-desconfia-3` não têm limite próprio. Eles têm só os drop-ins `10-rootless-docker.conf` e `20-slice.conf`.

Os containers que os jobs sobem não ficam no `desconfia-runners.slice`. Eles rodam no Docker rootless, dentro do `user-1002.slice`, que tem o próprio limite. O CI roda direto no runner, no `desconfia-runners.slice`. O build da imagem do CD roda num container do Buildx, no `user-1002.slice`.

Os tetos de memória foram ajustados para caber juntos na VPS:

```bash
systemctl set-property desconfia-runners.slice MemoryMax=3G
systemctl set-property user-1002.slice MemoryMax=4G
systemctl set-property system.slice MemoryLow=1536M
```

Somados, os tetos ficam em 7 GB, numa máquina de 7,8 GB. Um teto não reserva memória, e os dois slices só chegam ao pico juntos com três CIs e um CD no mesmo minuto. Fora do CI, a VPS usa menos de 1 GB de `anon`. O `MemoryLow` do `system.slice` protege a produção. Se a memória faltar, o kernel tira dos slices do CI antes. Os dois slices mantêm `CPUQuota=300%`.

Um job que bate no teto de memória não falha. O kernel manda parte da memória dele para o swap, e o job fica mais lento. Em 12/11, com o teto de 2 GB no `user-1002.slice`, o build da imagem bateu no teto quase 59 mil vezes, e o CD Staging chegou a 17 minutos. A seção [Supervisão](#supervisão) mostra como conferir.

O systemd só compara o peso de CPU entre slices do mesmo nível. No topo ficam o `system.slice`, o `user.slice` e o `desconfia.slice`. Por isso a prioridade foi ajustada nos slices do topo:

```bash
systemctl set-property desconfia.slice CPUWeight=50
systemctl set-property user.slice CPUWeight=50
```

Com a CPU cheia, o `system.slice` fica com cerca de metade da CPU. Nele rodam a produção, o Coolify e o Docker do sistema. O CI divide a outra metade. O `desconfia-runners.slice` e o `user-1002.slice` também têm `CPUWeight=50`, mas esse peso só conta contra slices do mesmo nível e não muda a divisão com a produção.

As sessões SSH de root também ficam no `user.slice`. Quando o CI estiver pesado, elas perdem prioridade e podem ficar lentas.

O Docker rootless dá aos jobs um daemon separado. Os jobs não enxergam os containers do Coolify e do Guardião, que rodam no Docker do sistema. Os três runners usam o mesmo daemon.

Os comandos abaixo rodam como root na VPS. O padrão `actions.runner.bolder42-desconfia.*` pega os três serviços.

Para ver o estado dos três runners e do slice:

```bash
systemctl status 'actions.runner.bolder42-desconfia.*'
systemctl status desconfia-runners.slice
```

Para acompanhar os logs dos três runners:

```bash
journalctl -u 'actions.runner.bolder42-desconfia.*' -f
```

Para reiniciar os três runners:

```bash
systemctl restart 'actions.runner.bolder42-desconfia.*'
```

Para ver ou reiniciar um runner só, troque o padrão pelo nome do serviço na tabela.

Se um job falhar ao falar com o Docker, reinicie o Docker rootless. O reinício derruba os jobs que estiverem rodando nos três runners:

```bash
systemctl --user -M desconfia-runner@ restart docker.service
```

### Supervisão

Para ver os jobs que esperam runner:

```bash
gh run list --status queued
```

Para ver o uso de CPU e memória por slice, como root na VPS:

```bash
systemd-cgtop -d 3
```

O `systemd-cgtop` aceita no máximo um caminho. Sem argumento, ele mostra todos os slices, e os do CI aparecem como `desconfia.slice` e `user.slice`.

Para saber se um slice está batendo no teto, confira os contadores `max` e `oom_kill` do `memory.events`. O `max` conta as vezes em que o kernel teve de tirar memória do slice. Se ele sobe durante um job, o job está mais lento do que poderia. O `oom_kill` acima de zero indica que o kernel matou um processo:

```bash
grep -E '^(max|oom_kill) ' /sys/fs/cgroup/desconfia.slice/desconfia-runners.slice/memory.events
grep -E '^(max|oom_kill) ' /sys/fs/cgroup/user.slice/user-1002.slice/memory.events
```

Para ver quanto do slice já foi para o swap:

```bash
systemctl --no-pager show desconfia-runners.slice user-1002.slice -p MemoryCurrent -p MemorySwapCurrent -p MemoryMax
```

Antes de mudar um teto de memória, olhe o `anon` do slice durante um build. O número do `systemd-cgtop` inclui o cache de arquivos, que o kernel libera antes de matar um processo. O `anon` é a memória que os processos usam de fato:

```bash
grep -E '^(anon|file) ' /sys/fs/cgroup/desconfia.slice/desconfia-runners.slice/memory.stat
grep -E '^(anon|file) ' /sys/fs/cgroup/user.slice/user-1002.slice/memory.stat
```

Medições de referência: um build do CI chegou a 2,3 GB num único runner. O `desconfia-runners.slice` chegou a 2,9 GB, contando o cache. O build da imagem do CD, sem cache de camadas, chegou a 3,6 GB no `user-1002.slice`.

Para mudar um teto:

```bash
systemctl set-property <slice> MemoryMax=<valor>
```

Para ver os logs dos três runners:

```bash
journalctl -u 'actions.runner.bolder42-desconfia.*'
```

### Fila de jobs

Os workflows usam `concurrency` para não acumular runs velhos na fila e para nunca rodar dois deploys do mesmo ambiente ao mesmo tempo, mesmo com três runners livres.

| Workflow | Grupo | Comportamento |
|---|---|---|
| CI, Docs policy e Branch policy | Um por workflow e por PR | Um push novo ou uma edição do PR cancela o run anterior do mesmo PR |
| CD Staging | Um só para o workflow | O deploy em andamento termina. Dos runs que esperam, só o mais recente fica na fila |
| CD Production | Um só para o workflow | Igual ao CD Staging |

No CD, um run que espera é cancelado quando chega um mais novo. Assim um commit antigo nunca é publicado na homologação depois de um commit novo. Para publicar um commit específico, rode o workflow de novo na aba Actions depois que a fila esvaziar.

### Trocar de runner

O `runs-on` de todos os jobs lê a variable `RUNNER_LABELS` do repositório, em Settings, Secrets and variables, Actions. Sem a variable, os jobs vão para os runners da VPS.

O valor é JSON. Para mandar os jobs aos runners hospedados pelo GitHub, crie a variable com o valor `"ubuntu-latest"`, com as aspas. Para voltar aos runners da VPS, apague a variable. Um array, como `["self-hosted","linux","desconfia"]`, também é aceito.

Os runners do GitHub são cobrados da organização, e a cobrança foi o motivo da saída para o runner próprio. Use a variable só enquanto os runners da VPS estiverem fora do ar.

Nenhum passo dos workflows depende dos runners da VPS. O `ubuntu-latest` já traz Docker, e o build da imagem usa o Buildx do próprio job, sem o Docker rootless. O passo de deploy chama o webhook do Coolify pela URL do secret. Num runner do GitHub, ele só funciona se essa URL abre pela internet.

## O que a importação traz e o que fica de fora

| Item do gameplate | Na importação |
|---|---|
| `front/`, `back/`, `nginx/`, Compose, `Makefile`, `turbo.json`, `biome.json`, `tsconfig.json`, `package*.json` | Entra |
| `.github/workflows/`, `.husky/`, `commitlint.config.js`, `.env.example`, `.dockerignore`, `.gitattributes`, `.gitignore` | Entra, com destinos e segredos da Rouanet trocados |
| `front/AGENTS.md`, `back/AGENTS.md`, `.agents/skills/`, `skills-lock.json` | Entra |
| `AGENTS.md` da raiz | Não entra. O do DesconfIA já é derivado dele. As seções de comandos e estrutura entram no do DesconfIA |
| `README.md` | Reescrito para o DesconfIA |
| `docs/` inteiro, `prompt.md`, `EVENTS.md` | Não entra. A taxonomia do DesconfIA está em [Instrumentação](../produto/primeira-fase.md#instrumentação) |
| `.github/ISSUE_TEMPLATE`, template de PR | Não entra. O DesconfIA já tem os seus |
| Arte, som, mapas e textos culturais | Entram e saem na limpeza da [#54](https://github.com/bolder42/desconfia/issues/54). Ver a seção abaixo |

O `back/`, o `back/AGENTS.md` e a skill de NestJS entraram na importação e saíram na [#116](https://github.com/bolder42/desconfia/issues/116).

## O que sai da Rouanet na limpeza

Depois da importação, a base perde o conteúdo e as mecânicas que só faziam sentido na Rouanet. A estrutura, os sistemas genéricos e os assets de player, NPC, tileset do museu, HUD e SFX ficam.

| Sai | Fica |
|---|---|
| As três fases, os mapas do Teatro Amazonas e de São João, o parallax e as missões do curador | Uma fase vazia, `level_01`, no tilemap do museu só com chão, paredes, plataformas de mão única e spawn |
| Música de menu e de fase | `AudioManager`, SFX genéricos e o controle de volume |
| Quadrinhos, legendas e imagens de loading de cada fase | `LevelCinematic`, `IntroSequence` e `ComicSequence`. Sem `intro_config.json`, a fase abre direto |
| Seleção no mapa do Brasil, créditos e diálogo de interesse | A rota `/` redireciona para `/game` |
| Quiz final e quizzes intermediários | A missão termina quando todos os objetivos são coletados, e a fase termina quando todas as missões terminam |
| Minijogos de pinturas, esculturas, cartazes, foto, figurinos, holofotes, banda, genius e quadrilha | `MechanicsManager`, `ObjectLayerProcessor`, `PlaceholderSystem`, `InteractiveType` vazio, itens arrastáveis e carregáveis |
| Quadro de evidências, pistas do vilão e o rato | `CollectibleSystem` com o tipo genérico `COLLECTIBLE` |
| Plataformas móveis, portais, trampolins, luzes com interruptor e plataformas que somem | Colisão e plataformas de mão única do Tiled |
| Escadas cinematográficas, barras de luz, lustres e placas do museu | `TutorialSystem`, `HintKeySystem`, iluminação da cena |
| Badges Explorador, Restaurador, Curador, Detetive e Persistente | `BadgeSystem` e galeria, com catálogo vazio |
| Falas, textos de obras, mensagens de sistema e o título Guardião da Cultura | `DialoguePanel`, `ConfirmationPanel`, TTS |

### Onde entra o conteúdo do DesconfIA

- **Fase:** `LEVEL_REGISTRY` e `LEVEL_ASSETS` em `front/src/game/data/LevelConfig.ts`, com o mapa em `front/public/assets/maps/`. A Fase 1 usa `maps/archive-mvp/`, com tiles de 16px. Cada peça de 32px do tileset ocupa um bloco de 2x2 tiles. O `tilesetName` da fase precisa ser igual ao nome do tileset dentro do `map.json`, hoje `archive`. A Fase 2, `level_02`, usa `maps/archive2-mvp/`, o mesmo mapa com o tileset vermelho `archive2`. As missões de cada fase ficam em `FLOOR_MISSIONS`, em `front/src/game/data/MissionRegistry.ts`. O jogo abre no escritório, a fase `office`, com o mapa em `maps/office-mvp/` e tiles de 16px. `START_LEVEL_ID` no mesmo arquivo define a fase inicial
- **Troca de mapa:** um retângulo do tipo `LevelTransition` no Tiled, com a propriedade `targetLevelId`. Perto dele aparece a tecla de dica. A tecla de interação abre o terminal da Sof-IA, um painel React em `front/src/ui/levelTransition/` que cobre a tela do jogo. Ao confirmar, a cena escurece e reinicia com a fase de destino. O computador do escritório leva ao `level_01`
- **Personagem:** os sprites da Marli ficam em `front/public/assets/player/animations/` e são registrados em `PLAYER_ASSETS` em `front/src/game/objects/PlayerConfig.ts`, com o tamanho de cada frame. O `Player` carrega todas as entradas de `PLAYER_ASSETS`. Ao trocar um sprite, confira os paddings em `PLAYER_PHYSICS`, que descontam o espaço transparente sob os pés para a hitbox seguir o desenho
- **Câmera:** o zoom e o enquadramento ficam em `LayoutConfig.GAME.CAMERA`, em `front/src/game/constants/LayoutConfig.ts`. O `FOLLOW_OFFSET_Y` é medido em pixels de tela. O `resolveFollowOffsetY`, em `front/src/game/utils/CameraFraming.ts`, converte o valor para o zoom atual e o limita para manter visível o chão sob a personagem. A cena do jogo e os portais usam a mesma função
- **Missões:** `MissionRequirements` e `MissionRegistry` em `front/src/game/data/MissionRegistry.ts`, ligadas à fase por `activeMissions`. Cada andar tem uma missão, como a `andar_1`, e `FLOOR_MISSIONS` liga o número do andar às chaves que o desafio e o reparo do andar coletam. A missão de um andar começa quando a Sof-IA termina a fala de apresentação dela no andar, e só então entra no HUD. Sem NPC no mapa, as missões ativas começam junto com a fase
- **HUD:** o canto superior esquerdo mostra as estrelas, os tokens de IA e a mochila. O relógio fica no meio do topo, na fase que tem relógio. O canto superior direito mostra o andar da Marli sobre o total de andares, o botão de pausa e o objetivo atual. O andar vem da linha de chão dos elevadores, medida no meio do corpo da Marli, e muda quando ela sai do elevador. O objetivo atual é o primeiro passo não concluído da primeira missão que tem um. O código fica em `front/src/ui/hud/`
- **Pausa:** a tecla ESC e o botão de pausa abrem o menu de pausa no meio da tela, fora de diálogos e de outros painéis. Com um diálogo ou um painel aberto, ESC fecha esse diálogo ou painel e não pausa. A regra fica em `front/src/ui/pause/pauseRules.ts`. Enquanto o menu está aberto, a cena do jogo e a cena de UI ficam pausadas, então o relógio, a física, os tweens e os timers param. Ao continuar, a cena solta as teclas presas. O menu tem CONTINUAR, os controles e o volume de música, efeitos e narração. Numa fase, ele também tem VOLTAR AO ESCRITÓRIO, que pede confirmação e avisa que todo o progresso da fase será perdido. Confirmado, o jogo fecha o círculo e carrega o escritório sem a ligação do Rodrigo, que só vem depois de uma fase concluída. ESC continua o jogo, ou volta da confirmação para o menu. TAB circula entre os controles do menu. O código fica em `front/src/ui/pause/`
- **Minijogo:** um valor novo em `InteractiveType`, um handler registrado no `MechanicsManager` e um painel React que conversa pelo EventBus
- **Objeto do mapa:** uma factory registrada com `ObjectLayerProcessor.registerFactory`, ou um `PlaceholderInstance` na camada `PlaceHolder` do Tiled
- **Plataforma móvel:** um objeto da classe `MovingPlatform` no Tiled, em qualquer camada de objetos, no ponto de partida da plataforma. A propriedade `image`, do tipo arquivo, é opcional e segue a regra do objeto `Image`. Com ela, o canto superior esquerdo do objeto posiciona a imagem, e a imagem aparece na escala do mapa. A colisão é um retângulo do tamanho da imagem desenhada. O tamanho do objeto no Tiled não conta. Sem `image`, o objeto é um retângulo que dá a posição e o tamanho da plataforma, desenhada como um retângulo cinza. As propriedades `distanceX` e `distanceY` dão o deslocamento até o ponto final, em px do mapa. A `speed` é a velocidade em px do mapa por segundo. A `pauseMs` é a pausa em cada ponta do trajeto. A `startDelayMs` atrasa o primeiro movimento, para defasar plataformas vizinhas. A `mode` vale `pingpong` ou `loop`, e as duas vão até o ponto final e voltam pelo mesmo caminho. A `pingpong` para de uma vez em cada ponta. A `loop` freia antes de cada ponta e acelera ao sair dela, ao longo de `EASE_DISTANCE` px do mapa. Uma propriedade ausente ou inválida usa o valor de `MOVING_PLATFORM.DEFAULTS`, em `front/src/game/objects/MovingPlatformConfig.ts`. A plataforma anda a cada passo da física, que tem taxa fixa, então ela se move igual a 30 e a 60 quadros por segundo. A Marli parada sobre a plataforma vai junto com ela, na horizontal e na vertical. Ao pular ou sair pela borda, ela mantém a velocidade horizontal da plataforma até pousar ou bater numa parede. A plataforma empurra a Marli pela lateral. Se prensar a Marli contra uma parede ou um teto, a plataforma para e só volta a andar quando a Marli sai da frente dela. Só a Marli colide com as plataformas. O código está em `front/src/game/systems/MovingPlatformSystem.ts`, e as regras sem Phaser estão em `front/src/game/systems/movingPlatform.ts`
- **Laser:** um ponto da classe `Laser` no Tiled, em qualquer camada de objetos, no emissor do feixe. O feixe sai do ponto na direção de `direction`, que vale `up`, `down`, `left` ou `right`, e alcança `range` px do mapa. Ele não para em paredes. O laser fica desligado até `startOffsetMs` e depois repete `onMs` ligado e `offMs` desligado. O feixe ligado é um raio magenta que crepita, com um brilho em volta, um núcleo claro e faíscas na ponta. O canhão aparece atrás do ponto, com a boca no ponto. Com a propriedade `receptor`, do tipo bool, um receptor aparece logo depois do fim do alcance, virado para o canhão. Sem ela, não há receptor. O receptor não muda a área que acerta a Marli. Os sprites ficam em `front/public/assets/laser/`. Os lasers `left` e `up` usam os sprites de `right` e `down` espelhados. A `warningMs` é o aviso antes de cada vez que ele liga, com uma linha fina piscando. Com `warningMs` 0, não há aviso. Os tempos são em milissegundos de jogo, então o ciclo para quando o jogo pausa. Uma propriedade ausente ou inválida usa o valor de `LASER.DEFAULTS`, em `front/src/game/objects/LaserConfig.ts`. O feixe ligado acerta a Marli que encosta nele, exceto numa conversa, num elevador, numa caminhada até alguém, numa espera ou ao telefone. No acerto, a Marli fica parada e pisca em vermelho, a câmera treme e o som de erro toca. A tela escurece, e a Marli vai com velocidade zero para o objeto da propriedade `respawnPoint`, do tipo objeto. Sem ela, a Marli vai para o `SpawnPoint` do mapa. A tela clareia e um anel cresce em volta dela antes de ela voltar a se mover. Um acerto gera um só renascimento. A bateria que ela carrega e o objeto que ela empurra voltam ao lugar onde a fase os criou. Os blocos de contexto da mochila voltam ao ponto deles no conteúdo da fase. Cada acerto envia o evento `laser_hit`. Um objeto sem classe recebe o tipo do nome da camada, então um ponto de renascimento sem classe numa camada `Lasers` vira um laser. Dê a ele uma classe, como `RespawnPoint`, ou ponha em outra camada. O código está em `front/src/game/systems/LaserSystem.ts`, e as regras sem Phaser estão em `front/src/game/systems/laser.ts`
- **Imagem solta no mapa:** um retângulo do tipo `Image` no Tiled, com a propriedade `image` do tipo arquivo. O Tiled grava o caminho relativo ao `map.json`, e o jogo carrega a imagem a partir de `front/public/assets/`. O retângulo define a posição e o tamanho da imagem. A propriedade `depth` é opcional. Sem ela, a imagem fica sobre as camadas de tiles e atrás da Marli. O escritório usa o objeto `Controls`, com `misc/controls.png`, na camada `Images`
- **Insígnia no mapa:** um retângulo do tipo `Badge` no Tiled, com a propriedade `badge` igual ao `id` da insígnia no catálogo. O jogo desenha a imagem da insígnia no retângulo só depois que a jogadora a desbloqueia. O escritório usa o objeto `PrimeiraManutencao`, no quadro da direita, na camada `Images`
- **Sirene:** um ponto ou retângulo do tipo `Siren` no Tiled, sobre o tile da lâmpada. O jogo acende dois feixes vermelhos opostos no centro do objeto, girando no plano do mapa, o tempo todo. As propriedades `color`, `radius` em px do mapa, `intensity`, `turnsPerSecond`, `beamAngle` e `beamFade` são opcionais. Um `turnsPerSecond` negativo gira para o outro lado. O `beamAngle` é a abertura de cada feixe com luz plena, em graus. O `beamFade` é a borda suave em volta dele, também em graus. Cada feixe abre no máximo 180 graus, somando as duas. A propriedade `floor` é opcional e vale para sirenes e luzes de área. Com ela, a luz só fica acesa enquanto a jogadora está naquele andar. Ao passar por um portal, o andar de destino acende antes de a câmera chegar, e o andar de origem apaga quando ela sai do portal. Sem `floor`, a luz fica sempre acesa. A luz só existe em WebGL. O código está em `front/src/game/systems/mapLights.ts`
- **Luz de área:** um ponto ou retângulo do tipo `Light` no Tiled. O jogo acende uma luz redonda no centro do objeto. As propriedades `color`, `radius` em px do mapa, `intensity` e `floor` são opcionais. Um `Light` vermelho no mesmo ponto de um `Siren` dá o brilho fixo da lâmpada sob os feixes. O código está no mesmo arquivo das sirenes
- **Luz ambiente:** a propriedade `ambientColor` da fase, em `LevelConfig.ts`, define a luz ambiente. Sem ela, vale `0xd9d9d9`. A Fase 2 usa uma luz mais escura, para os feixes das sirenes aparecerem
- **Relógio da fase:** a propriedade `clock` da fase, em `LevelConfig.ts`, liga a contagem regressiva. Ela traz a duração e os tempos restantes que disparam os alertas. Sem ela, a fase não tem relógio. A Fase 2 começa em 12:00, com alertas em 06:00 e 02:00, como pede o Mini-GDD da Fase 2. O relógio aparece no alto da tela, com o texto RESTABELECER ENERGIA, e só nas fases com `clock`. Ele começa quando a jogadora ganha o controle: quando o círculo abre ou, sem círculo, quando a tela de carregamento some. Ele corre na exploração, nas falas e nos terminais. Ele para enquanto a janela está sem foco ou a aba está oculta, e durante um tutorial que trava o movimento. Ele congela quando a fase termina. Cada alerta mostra o aviso "TEMPO CRÍTICO: restam N minutos." e toca `sfx.timer.alert`, que por enquanto usa o som de erro dos desafios. Do primeiro alerta em diante, o relógio mostra o ícone e o texto TEMPO CRÍTICO, além da cor. Em 00:00, o jogo fecha o painel ou a fala aberta e trava a cena. Se a fase tem `defeatVideo`, o vídeo de derrota toca antes do painel. Depois, o jogo abre o painel MISSÃO NÃO CONCLUÍDA, em `front/src/ui/gameOver/`. O painel não fecha e ignora ESC. O botão TENTAR NOVAMENTE, ou ENTER, fecha o círculo e reinicia a fase do começo, com o relógio cheio e andares, missões, estrelas e terminais zerados. Recarregar a página também começa uma partida nova. A contagem fica em `front/src/game/systems/missionClock.ts`, sem Phaser. O tempo segue o delta dos quadros do Phaser. Uma travada longa do navegador conta como um quadro comum e não desconta o tempo parado
- **NPC e colecionáveis:** `npcs.json` e `collectibles.json` na pasta da fase. No `npcs.json`, o `intro` da Sof-IA é a apresentação que ela faz antes da primeira missão, e o `outro` é a despedida dela no fim da fase
- **Abertura:** `intro_config.json` e as imagens em `front/public/assets/data/levels/<fase>/intro/`
- **Música da fase:** uma entrada em `LEVEL_AUDIO_MANIFESTS`, em `front/src/game/audio/registry.ts`, com a chave igual ao id da fase. O arquivo fica em `front/public/assets/sound/music/`. A cena do jogo carrega a música da fase e a toca em loop, com fade-in. Ao sair da fase, pela troca de mapa ou pelo botão do resultado, a música some junto com o círculo que fecha. O escritório toca `office-ambience.mp3`, e o `level_01` toca `suspense-sci-fi.mp3`. Todo arquivo de som novo entra no [CREDITS.md](../../CREDITS.md) com a fonte e a licença
- **Briefing do Rodrigo:** o `briefing` do `chat.json` é a conversa entre o Rodrigo e a Marli no escritório. Cada fala começa com o nome de quem fala e dois pontos. A fala que começa com `Marli: ` aponta para a Marli. O Rodrigo ainda não tem arte nem lugar no mapa, então as falas dele aparecem no alto da tela, sem ponta, com as iniciais no lugar do rosto. O briefing toca uma vez por partida, quando a tela de carregamento some. Se a fase tem vídeo de abertura, ele toca quando o vídeo acaba. Ele é uma ligação do Rodrigo para o celular da Marli. O celular toca o `front/public/assets/sound/sfx/phone.ring.mp3` em loop. Depois de `PHONE_RING_MS`, em `Game.ts`, a Marli atende com a animação `marli_answer_phone.png`, de `front/public/assets/player/animations/`. O toque para quando a animação termina. A `marli_answer_phone_idle.png` fica em loop enquanto as falas passam. Quando as falas acabam, a Marli guarda o celular com a `marli_answer_phone.png` de trás para frente. Da abertura do escritório até ela guardar o celular, a Marli fica parada e não responde às teclas. A flag `office_briefing_played` no registry do Phaser impede que ele toque de novo na volta do Arquivo Interno. ESC pula o briefing e conta como ouvido. Recarregar a página começa uma partida nova e toca o briefing de novo
- **Vídeo de abertura:** a propriedade `introVideo` da fase, em `LevelConfig.ts`, aponta um vídeo dentro de `front/public/assets/`. Hoje só o escritório tem um, o `videos/Introducao_fase_1.mp4`. Ele toca em tela cheia uma vez por partida, quando a tela de carregamento some, antes do briefing do Rodrigo. O player fica em `front/src/ui/cutscene/` e monta por trás da tela de carregamento, para o vídeo carregar enquanto a fase carrega. A música da fase e a ligação do Rodrigo esperam o vídeo acabar. Enquanto ele passa, o HUD some e nenhuma tecla chega ao jogo. O botão Pular ou ESC pulam o vídeo. Ele toca com metade do volume, porque a mixagem dele é mais alta que a música do jogo. Com o som do jogo desligado, ele toca mudo. Quando o navegador recusa o som antes de um clique ou de uma tecla, o vídeo toca mudo e um aviso pede um clique ou uma tecla. O primeiro gesto liga o som. Se o vídeo não carrega, o jogo segue quando a tela de carregamento some. A flag `intro_video_played` no registry do Phaser impede que ele toque de novo. A volta do Arquivo Interno e os atalhos `?andar` e `?fase` não tocam o vídeo
- **Vídeo do plantão:** a propriedade `debriefingVideo` de uma fase, em `LevelConfig.ts`, aponta um vídeo dentro de `front/public/assets/` para a ligação do Rodrigo na volta dessa fase. O `afterLine` dela é o índice da fala do `debriefing` que o vídeo segue. Hoje só a `level_01` tem um, o `videos/Introducao_fase_2.mp4`, depois da fala em que o Rodrigo vê o plantão do apagão na TV. Quando a ligação passa dessa fala, o vídeo toca em tela cheia no mesmo player do vídeo de abertura, com o botão Pular, o ESC e o aviso de som. A fala seguinte espera o vídeo acabar, ser pulado ou não carregar. A música da fase para enquanto ele passa. Quando ele acaba, a ligação fica fora da tela por `CALL_VIDEO_BEAT_MS`, 1 s, e a luz do escritório muda em `CALL_VIDEO_DIM_MS`, 1,5 s, para a cor do `ambientAfter` do vídeo. Na `level_01`, é um cinza azulado escuro: o apagão chega ao escritório. Depois disso, a fala seguinte aparece e a música volta com fade-in. O escritório fica com essa luz pelo resto da partida, na volta da `level_02` e depois de recarregar a página com a `level_01` concluída. Na volta da `level_01`, ele só escurece depois do vídeo. Se o ESC encerra a ligação antes dessa fala, o vídeo toca logo em seguida, a luz muda do mesmo jeito, e a Marli desliga depois. Nesse caso, as falas depois do vídeo não tocam. Nas falas e no vídeo, só um novo aperto do ESC pula. O ESC segurado pula só o que está na tela, não o que vem em seguida. O `npm test` confere que a fala em `afterLine` é a do plantão na TV e que outra fala vem depois dela
- **Vídeos do fim da fase:** as propriedades `victoryVideo` e `defeatVideo` da fase, em `LevelConfig.ts`, apontam vídeos dentro de `front/public/assets/`. Hoje só a `level_02` tem os dois, o `videos/Vitoria_fase_2.mp4` e o `videos/Derrota_fase_2.mp4`. Eles tocam em tela cheia no mesmo player do vídeo de abertura, com o botão Pular, o ESC e o aviso de som. A música da fase para enquanto eles passam e volta quando eles acabam, são pulados ou não carregam. O vídeo de vitória toca quando a última missão da fase termina e o painel do último terminal fecha. A Marli fica parada durante o vídeo. Depois dele, vêm a despedida da Sof-IA e o painel do resultado. O botão do resultado leva a Marli ao escritório, e o computador ainda leva à `level_02`. Os créditos e o fim do jogo ficam para depois. O vídeo de derrota toca quando o relógio chega a 00:00, antes do painel MISSÃO NÃO CONCLUÍDA, descrito no item Relógio da fase
- **Volta do Arquivo Interno:** o botão do resultado leva a Marli ao escritório com o id da fase concluída, em `returnFrom`. Ela aparece ao lado do computador que leva àquela fase, `RETURN_OFFSET_X` à esquerda do centro dele, em `levelTransition.ts`. Dali o E já abre o computador. Ela também volta para esse computador quando a fase dela é uma das seguintes pela `nextLevelId`, como a `level_02`. O Rodrigo liga de novo, do mesmo jeito do briefing, com o `debriefing` do `chat.json` da fase de onde ela volta. Sem `debriefing`, como na `level_02`, ninguém liga. A Marli conta que o relatório está pronto, e o Rodrigo conta do apagão que viu no plantão. Depois da fala do plantão, a ligação toca o vídeo da Fase 2, descrito no item Vídeo do plantão. A flag `office_debriefing_played:<fase>` toca cada uma dessas ligações uma vez por partida. A volta nunca toca o briefing, nem quando a partida começou no Arquivo Interno pelo atalho `?andar=5`
- **Terminal da Sof-IA:** o `aiChat` do escritório no `LevelConfig.ts` tem uma conversa para cada fase a que o computador leva, com a chave igual ao id da fase. Cada conversa aponta três arquivos da pasta dessa fase: o `terminal.json`, o `chat.json` e o `repairs/sources.json`. O `terminal.json` é a moldura que o terminal do escritório e os terminais de reparo compartilham: os nomes de quem fala, o menu lateral, o cabeçalho, o rodapé e os títulos dos painéis. O formato dele está em `front/src/shared/terminal/content.ts`, e a moldura em `front/src/ui/terminal/TerminalShell.tsx`. O `chat.json` traz o nome do terminal, a ajuda do escritório, o alerta do plantão de notícias, o card da missão, as falas da Marli e da Sof-IA, o rascunho da Sof-IA e as respostas da barra de baixo. O terminal abre com o alerta do plantão de notícias no alto e o card da missão logo abaixo. O alerta fica no alto da conversa até o fim. Cada passo espera um botão ou ENTER: abrir o terminal, enviar o pedido, apontar a dúvida e entrar no Arquivo Interno. As fontes do terminal são os registros E01 a E03 do `repairs/sources.json`, os mesmos dos reparos, e só aparecem no painel Fontes disponíveis. O rascunho da Sof-IA é o `draft` do `chat.json`. Na `level_01`, o `npm test` confere que ele é igual aos trechos do `verification.json`, que o Arquivo Interno verifica. O painel Histórico da missão lista as falas do `briefing` do `chat.json`. Sem `briefing`, ele lista o `debriefing` da fase anterior, a ligação que levou a Marli até ali. O painel Progresso da investigação lista as missões da fase, como o painel do jogo, e no escritório mostra o aviso de que ainda não há objetivo. Nova conversa volta ao card da missão. ESC fecha o painel aberto e, sem painel, fecha o terminal. O cabeçalho acende uma luz por missão concluída. O avatar da Sof-IA é `front/public/assets/npcs/maria/sof-ia_avatar.png`, de 21x21 pixels, desenhado em dobro. As fontes Sora, Pixelify Sans e Press Start 2P do terminal são carregadas em `front/src/app/layout.tsx`. O `briefing` e o `debriefing` são opcionais. Hoje só o `chat.json` da `level_01` tem os dois. O formato do `chat.json` está em `front/src/shared/aiChat/content.ts`. Para trocar um texto, edite o JSON e rode `npm test`, que confere o formato e o limite de 144 caracteres por fala das ligações. Se um dos arquivos de uma conversa não passa na validação, o computador mostra só o botão que leva àquela fase. Se for a da `level_01`, o escritório também fica sem briefing
- **Próxima fase:** a propriedade `nextLevelId` de uma fase, em `LevelConfig.ts`, aponta a fase que vem depois dela. A `level_01` aponta a `level_02`. O computador do escritório leva ao `targetLevelId` do Tiled, a `level_01`, até ela ser concluída. Depois disso, leva à `level_02`. A fase conta como concluída na partida, pela flag `level_completed:<fase>` do registry, ou no progresso salvo no `localStorage`. Por isso, a regra vale depois de recarregar a página. Com a `level_01` concluída no progresso salvo, o escritório abre sem o vídeo de abertura e sem o briefing do Rodrigo. Quem concluiu a `level_01` não volta a ela pelo escritório. Os atalhos `?andar` ainda abrem a `level_01`. O cálculo fica em `resolveLevelTarget`, em `front/src/game/systems/levelTransition.ts`
- **Insígnias:** o catálogo fica em `BADGE_CATALOG`, em `front/src/lib/badgeCatalog.ts`. A imagem fica em `front/public/assets/badges/`, com o nome igual ao `icon_key`. Ao terminar uma fase, o jogo grava `level_completed:<fase>` com valor 1 no registry do Phaser, e o `BadgeSystem` desbloqueia a insígnia que pede esse dado. A insígnia aparece no aviso de conquista, na galeria da tecla B e no mapa. O `level_01` dá a `primeira_manutencao`. O desbloqueio fica no `localStorage`
- **Terminais de reparo:** um JSON por terminal em `front/public/assets/data/levels/<fase>/repairs/`, mais o `sources.json` com as fontes que eles compartilham e o `terminal.json` da moldura. O formato está em `front/src/shared/repairs/content.ts`. Para trocar um texto, edite o JSON e rode `npm test`, que confere o formato e a coerência entre os reparos. Cada terminal abre sobre a tela inteira, na moldura do terminal da Sof-IA. O `terminal` do JSON dá o nome no cabeçalho, o `hint` preenche a barra de baixo e o `help` preenche o painel Ajuda. Nova conversa apaga o progresso do terminal e recomeça o reparo. Os erros já registrados continuam contando. O painel Histórico da missão lista as falas ditas no andar do terminal durante a partida, da mais antiga à mais recente. O jogo guarda essas falas pelo andar em que a Sof-IA está quando elas são ditas. Os painéis Fontes disponíveis e Progresso da investigação são os mesmos do escritório. Os minijogos usam as cores e as fontes do terminal, em `front/src/ui/repairs/repairTokens.ts`. Nas instruções e nos controles, `*palavra*` destaca a ação do jogador e `[TECLA]` desenha uma tecla. Os grupos do campo `controls` são separados por `·`. Os painéis são validados na menor resolução suportada, 1366×768. No `prompt.json`, cada campo aceita `zoneCapacity` blocos, hoje um. Cada bloco tem a `category` do seu campo ou, se é um pedido inadequado, um `why`. O `npm test` confere que cada campo tem exatamente `zoneCapacity` blocos certos. O botão de enviar libera quando todos os campos estão cheios. Depois de enviar, cada bloco errado ganha um aviso da Sof-IA, montado com os modelos de `warnings`: o pedido inadequado diz o `why`, e o bloco no campo errado diz o `describes` dos dois campos. O aviso some quando o bloco sai do campo. No `grounding.json`, cada afirmação tem a fonte certa em `answer` e o `why`, que aparece em verde depois de conferir. Cada afirmação errada mostra em vermelho uma das frases de `feedback`. Depois de uma conferência com erro, as afirmações certas ficam travadas. O cursor passa só pelas que faltam. No `verification.json`, cada trecho tem um `verdict`: `confere`, `contestar` ou `sem-evidencia`. Os dois primeiros pedem uma evidência das fontes em `evidence`. O `sem-evidencia` não leva evidência, e o carrossel fica cinza e travado enquanto essa resposta está selecionada. Quando um trecho é resolvido, os registros do `evidence` dele saem do carrossel, menos os que um trecho seguinte também usa. Eles voltam quando o interrogatório recomeça. A `explanation` do trecho aparece no primeiro erro. As `rules` trazem a regra de cada resposta, e o terminal mostra só a da resposta selecionada. O `supervision.json` é o terminal do andar 4. Ele mostra os trechos do `verification.json` cujo `verdict` não é `confere`, marcados como falha, guarda as decisões, a decisão certa e a fala da Sof-IA para cada uma. Cada decisão registrada envia ao PostHog o evento `supervision_submit`, com a decisão, se ela está certa e os erros até ali. A decisão certa leva ao retorno ao chat, como no protótipo do Lovable: a Sof-IA manda a resposta revisada, com cada falha trocada pelo `fixed` do `verification.json`, e fecha o caso com as falas do `chatReturn`
- **Terminais de bloco:** os terminais da Fase 2 leem os blocos de contexto que a Marli leva até eles. O formato comum fica em `front/src/shared/repairs/blockPuzzle.ts`, e o painel comum fica em `front/src/ui/repairs/blocks/`. No mapa da Fase 2, a propriedade `id` vale `contexto`, `ambiguidade` ou `protocolo`. Uma fase só abre esses terminais quando o `LevelConfig.ts` aponta o JSON deles. Ao abrir, o terminal recebe os dois primeiros blocos da mochila. O painel mostra os dois blocos no alto, a área do quebra-cabeça no meio e o botão CONFIRMA embaixo. Cada trecho de um bloco vira uma peça. O texto do trecho fica no `context_blocks.json`. O JSON do terminal guarda o valor de cada peça no quebra-cabeça, pela `id` do trecho. Ele também guarda o `feedback` das peças que não respondem ao pedido. O `blocks` lista os três blocos do andar, e o `answer` diz qual deles resolve o quebra-cabeça. No terminal de protocolo, o `answer` lista as peças certas. Um bloco de outro andar aparece apagado. Sem bloco, a Sof-IA pede contexto e o CONFIRMA fica desligado. O mouse arrasta e clica as peças. O teclado anda pelas linhas com WASD ou as setas, e ENTER ou ESPAÇO colocam e tiram as peças. Depois de um CONFIRMA errado, a área treme. A Sof-IA explica cada peça errada, e o botão volta a funcionar quando a montagem muda. Depois do CONFIRMA certo, o botão fecha o terminal. O `npm test` confere que cada trecho dos blocos tem uma entrada no JSON do terminal e cabe em duas linhas do painel

- **Terminal de contexto:** o terminal do andar 1 da Fase 2 lê o `repairs/context.json`. Cada peça tem uma barra de `units`, desenhada embaixo do texto. A área tem a bandeja e a janela de contexto, de `capacity` unidades. O jogador põe na bandeja quantas peças quiser. No CONFIRMA, as barras enchem a janela uma a uma. Só a janela cheia até a borda resolve o reparo. Com menos peças, sobra um vão. Com mais, as barras transbordam. O `under` e o `over` são as falas da Sof-IA nesses dois casos. As barras das peças e a janela usam a mesma escala. Cada peça tem uma cor própria, que a barra dela leva para a janela. A cor sai da ordem da peça no `pieces`, na paleta de nove cores do `pieceColor`, em `repairTokens.ts`. Com mais de nove peças, as cores se repetem. O `npm test` confere que só as peças do `answer` enchem a janela, em qualquer mistura de dois blocos

- **Terminal de clareza:** o terminal do andar 2 da Fase 2 lê o `repairs/ambiguity.json`. O `request` é o pedido vago da Marli. Cada item de `shapes` liga uma expressão vaga do pedido a uma forma: quadrado, triângulo ou círculo. O `cut` diz quanto da forma falta. Cada peça traz um fragmento, com a forma e o `cut` dele, desenhado ao lado do texto. Cada peça tem uma cor própria, a mesma do medidor de contexto, pela posição dela em `pieces`. As formas são só um contorno branco. Acima do pedido há um espaço para cada forma, na ordem das formas. O jogador põe qualquer peça em qualquer espaço, e a peça devolve a que estava ali. O CONFIRMA liga quando os três espaços têm peça. No CONFIRMA, cada fragmento desce do seu espaço para a forma abaixo. O fragmento menor deixa parte do vão aberta, e o maior passa da forma. O fragmento de outra forma para acima do vão, e a Sof-IA diz o `misplaced`. A forma que o fragmento exato fecha fica preenchida com a cor da peça. Só os três fragmentos exatos resolvem o reparo. O `npm test` confere que só as peças do `answer` fecham as formas. Ele também confere que cada fragmento errado fica pelo menos 15% longe do vão

- **Terminal de protocolo:** o terminal do andar 3 da Fase 2 lê o `repairs/protocol.json`. Os rótulos, as teclas e as contagens dele usam a fonte normal do terminal, não a pixelada. O `sansLabels` do `BlockPuzzlePanel` faz essa troca. A energia sai da Sof-IA na linha do `source` e cruza três etapas em ordem. Cada peça liga a linha `from`, à esquerda, à linha `to`, à direita, e custa `tokens`. O desenho da ligação e o custo aparecem ao lado do texto. Cada peça tem uma cor própria, a mesma dos andares 1 e 2, pela posição dela em `pieces`. A ligação da peça e o custo dela no medidor usam essa cor. O medidor soma o custo das peças nas etapas e compara com o `budget`. O custo acima do `budget` fica vermelho. O jogador escolhe a peça e depois a etapa. No CONFIRMA, a energia percorre as etapas. Em cada etapa, a ligação que não continua a linha interrompe o circuito e fica vermelha. Depois, a etapa gasta os tokens dela, e um orçamento negativo para a energia. Por fim, a peça com `divert` desvia a energia para o invasor, mesmo encaixando. Ao fim das etapas, a ponta com `goal` resolve o reparo, e as outras pontas são o destino errado. Com o circuito certo, o painel mostra o plano gerado. O botão AUTORIZAR PROTOCOLO é a aprovação humana e fecha o terminal depois do carimbo do `authorized`. O `answer` lista as três peças certas, na ordem das etapas. Elas vêm de dois blocos, e nenhum bloco sozinho fecha o circuito. O `npm test` confere que só as peças do `answer`, nessa ordem, levam a energia aos hospitais

- **Placeholder do mapa para terminal:** `REPAIR_BY_PLACEHOLDER_ID` em `front/src/game/data/RepairConfig.ts` liga a propriedade `id` do `PlaceholderInstance` ao terminal que ela abre
- **Arte do terminal no mapa:** a propriedade `texture` do `PlaceholderInstance` define o sprite do terminal. As propriedades `alpha`, `scale` e `yOffset` ajustam o desenho. Sem `texture`, o jogo usa a textura de chave `<id>_ph`. Se a textura não foi carregada, o console mostra um aviso. O PH_1 usa `repair_terminal_turning_on`, cujo primeiro frame é o quiosque apagado
- **Terminal empurrável:** com a propriedade `pushable`, o `PlaceholderInstance` vira um item que a Marli empurra com a tecla E. O ponto do Tiled marca onde a base do item fica no chão. A propriedade `bodyWidth` dá a largura da colisão em pixels da arte. O PH_2 usa `bodyWidth` 32, a largura do quiosque dentro do frame de 86px
- **Desafio do andar:** um JSON por andar em `front/public/assets/data/levels/<fase>/floors/`, listado em `floorPuzzles` no `LevelConfig.ts`. O formato está em `front/src/game/data/FloorContent.ts`. O JSON aponta o terminal que o desafio liga e traz uma variante por cor de interruptor, por marca de carregador ou por tipo de bateria, com as dicas que a Sof-IA dá. A cada carregamento da fase, o jogo sorteia uma variante, e a cor ou a marca dela é a certa. A fala do terminal apagado só vale para o terminal fixo, porque a tecla E segura o terminal empurrável. O `lockedPortalLines` é a fala do portal para o andar de cima enquanto o terminal do andar não está consertado. O `carryingPortalLines` é a fala de qualquer portal enquanto a Marli carrega uma bateria do andar, e todo andar com baterias precisa dele. O `tokenCost` diz quantos tokens de IA a Sof-IA gasta ao ligar o terminal do andar. O `tokenPortalLines` é a fala da Sof-IA ao lado do portal para o andar de cima enquanto o andar de cima custa mais tokens do que a Marli coletou. O andar logo abaixo de um andar com `tokenCost` precisa dele. Um andar sem desafio, como o andar 4, troca `variants` por `clues`, a fala com que a Sof-IA entrega a missão. O terminal dele liga quando a missão começa. O `rubric` traz o nome da dimensão da rubrica que o andar pontua, a `description` com o que o andar avalia em uma linha de linguagem comum e quantos quartos de estrela valem o desafio, em `challengeQuarters`, e o reparo, em `repairQuarters`. Só um andar com `variants` tem `challengeQuarters`. Cada parte vale o máximo sem erro, um quarto a menos por erro e pelo menos um quarto depois de concluída. Na fase 1, os quatro andares somam 20 quartos, ou 5 estrelas, e cada quarto vale 5 dos 100 pontos da rubrica. Para trocar um texto, edite o JSON e rode `npm test`, que confere o formato, o limite de 144 caracteres por fala, se cada variante tem o seu interruptor, carregador ou bateria no mapa e se o mapa tem tokens bastantes abaixo de cada andar com `tokenCost`
- **Interruptores e carregadores do andar:** o jogo encontra os objetos `Switch` e `Charger` do Tiled pela classe, em qualquer camada de objetos. Todos têm a propriedade `placeholder_id` com o nome do terminal do andar, como `PH_1`. O `texture` do interruptor, como `switch_blue`, define a cor dele. O `mark` do carregador, como `folder`, define a marca desenhada sobre a base. A marca é a imagem `charger_mark_<marca>.png`, do mesmo tamanho da base. O `Charger` sem `mark` é o carregador do terminal fixo do andar, que é posto em cima dele ao carregar a fase. Num andar sem baterias, como os andares 1 e 4, esse carregador é desenhado com `charger_base_off` e troca para `charger_base_on` quando o terminal liga. Sem a propriedade `scale`, esses objetos usam a escala do mapa
- **Encaixe no carregador:** o terminal empurrável solto a menos de 150px de um carregador conta como tentativa. No carregador certo, o terminal encaixa, a base troca para `charger_base_on` e o terminal liga. No errado, a tela treme, o andar conta um erro e o terminal continua solto. Solto longe dos carregadores, nada acontece. Antes de a Sof-IA entregar a missão do andar, os interruptores e os carregadores não respondem. Enquanto a Marli segura o terminal, uma seta animada `arrow_indicator` pisca sobre cada carregador com marca, mesmo antes de a Sof-IA entregar a missão. A seta some quando ela solta o terminal
- **Baterias e encaixe do andar:** o objeto `Battery` do Tiled tem `placeholder_id` e `mark`, que escolhe a imagem `battery_<marca>.png`, de 8x20 pixels. Sem a propriedade `scale`, a bateria fica da altura do encaixe. Num andar com baterias, o `Charger` sem `mark` tem o encaixe e é desenhado com `charger_base_battery_off`. O encaixe fica 27px à direita do ponto do carregador, com a base 4px acima dele, em pixels da arte
- **Inserir a bateria:** a tecla E pega a bateria, e a tecla E de novo a solta. A bateria solta com os pés da Marli a menos de 150px do encaixe conta como tentativa. Na bateria errada, a tela treme, o andar conta um erro e a bateria salta para a direita. Na certa, ela fica presa no encaixe, a base troca para `charger_base_battery_on` e o terminal liga. Solta longe do encaixe, a bateria só cai. Com a bateria nas mãos, os portais recusam a Marli e a Sof-IA pede para soltá-la. Antes de a Sof-IA entregar a missão do andar, o encaixe não responde
- **Mochila de contexto:** os blocos de contexto da fase ficam em `front/public/assets/data/levels/<fase>/context_blocks.json`, apontado por `contextBlocks` no `LevelConfig.ts`. O formato está em `front/src/game/data/ContextBlockContent.ts`. Cada bloco tem a posição em pixels do mapa, com `y` no chão, o título, a data, o tema, o peso, os trechos e uma fonte opcional. Cada trecho tem uma `id` única na fase, um `label` opcional e o texto. Hoje os andares 1 a 3 da `level_02` têm blocos. As posições nos andares 2 e 3 são provisórias. Ao alcance da tecla E, aparecem a tecla e a etiqueta do bloco, com o título, a data e o tema. A tecla E coleta o bloco. A tecla TAB, com a Marli no chão, abre a mochila sobre a tela e trava o jogo. A mochila mostra cada bloco carregado como um quadrado em forma de pasta, três por linha, e os trechos do bloco escolhido. O espaço livre até a capacidade aparece como um quadrado tracejado. A e D escolhem o bloco ao lado, W e S o da linha de cima ou de baixo. ENTER ou ESPAÇO soltam o bloco aos pés da Marli, e TAB ou ESC fecham. Se já houver um bloco ali, o bloco solto vai para o lado, primeiro o lado para onde ela olha. Ele não passa de uma parede nem de um vão. O bloco solto pode ser coletado de novo. O HUD mostra o peso sobre a capacidade, hoje 1. Acima dela, os quadrados ficam vermelhos e aparece o texto salto reduzido. O peso reduz a velocidade e a altura do salto pela tabela `BACKPACK_LOAD`, em `front/src/game/objects/PlayerConfig.ts`. A conta fica em `front/src/game/systems/contextBackpack.ts`. A mochila dura enquanto a cena dura. Ela volta vazia quando a fase recomeça. Quando o terminal de um andar é reparado, a mochila se esvazia. Os blocos desse andar que ficaram no chão também somem. Os blocos do andar são os que o `blocks` do JSON do terminal lista. Um bloco que some assim não volta
- **Tokens de IA:** cada token é um ponto da classe `Token` no Tiled, em qualquer camada de objetos. A Fase 1 usa a camada `Tokens`, com dois tokens em cada um dos andares 1 a 3. A Fase 2 também usa a camada `Tokens`, com um token em cada um dos andares 1 a 3, nos pontos do `T_1`, do `T_3` e do `T_5` da Fase 1. O ponto marca o meio da base da moeda. A folha `front/public/assets/misc/token_spritesheet.png` tem 8 frames de 20x21px, e o frame 0 mostra a face da moeda. A moeda gira em loop, na escala do mapa. A Marli coleta o token ao encostar nele, sem tecla. O jogo toca o som `sfx.token.collect` e mostra `+1 token de IA` acima do token. O HUD mostra o saldo abaixo das estrelas, com a face da moeda e `x N`. O saldo soma os tokens herdados da fase anterior e os coletados na fase, menos os que a Sof-IA gastou. O portal para um andar com `tokenCost` só leva a Marli depois que os tokens herdados e os coletados na fase somam ao menos esse número. Uma placa acima do elevador mostra a moeda e `x c/r`, com essa soma e os tokens pedidos. A placa fica âmbar enquanto falta token. Com tokens bastantes, ela fica verde e mostra um sinal de confirmação. Nas Fases 1 e 2, o andar 4 custa 3 tokens, então o elevador do andar 3 pede 3. No andar de um elevador que pede tokens, enquanto faltam tokens, o HUD mostra abaixo do saldo um ícone de alerta e o texto `SALDO INSUFICIENTE: colete N tokens para subir ao andar M`. A regra fica em `tokenShortfall`. Quando o terminal do andar 4 liga, a Sof-IA gasta os 3 tokens, e o jogo mostra `-3 tokens de IA` acima dele. O elevador continua aberto depois do gasto, porque a soma de herdados e coletados nunca cai. Se o mapa tiver menos tokens no andar do portal e abaixo dele do que o portal pede, o jogo registra um erro no console e deixa o portal aberto. O saldo da fase segue entre os andares. O jogo grava o saldo só quando a fase termina, no progresso salvo, no campo `aiTokens`, separado das estrelas e das insígnias. Cada registro fica sob o id da fase e traz `version`, `balance`, `collected`, `spent` e `completedAt`. O `collected` conta os tokens herdados e os coletados naquela partida. O contrato está em `AiTokenLevelRecord`, em `front/src/game/types/ProgressionTypes.ts`, e o `version` muda quando o formato mudar. O `ProgressionManager` descarta um registro de outra versão ou com contagem inválida. Uma fase começa com o `balance` gravado da fase cujo `nextLevelId` aponta para ela. A Fase 1 começa com zero. Ao jogar de novo uma fase já concluída, o registro só muda se a nova partida terminar com mais tokens. Quando a fase recomeça, quando a Marli sai pela pausa ou quando a página recarrega no meio da fase, os tokens coletados nessa partida se perdem, e a fase volta a começar com o mesmo saldo herdado. Cada coleta envia o evento `token_collect` ao PostHog. O código está em `front/src/game/systems/AiTokenSystem.ts`, e as regras sem Phaser estão em `front/src/game/systems/aiTokens.ts`
- **Sof-IA nos hologramas:** a Sof-IA é o objeto `Npc` do Tiled, com o `NPC1` do `npcs.json`. O `MariaGuideSystem`, em `front/src/game/systems/MariaGuideSystem.ts`, escolhe onde ela fica e o que ela diz a partir do JSON do andar. Cada ponto onde ela aparece é um objeto `HologramSpot` com a propriedade `placeholder_id` do terminal do andar. A propriedade `step` vale `puzzle` para o ponto da apresentação e do desafio, ou `repair` para o ponto do reparo. Num andar com carregadores, cada ponto `repair` tem a propriedade `charger` com o nome do carregador ao lado dele. Quando o terminal liga, a Sof-IA some do ponto do desafio e aparece no ponto do reparo. Num andar sem desafio, ela troca de ponto ao fim da fala que entrega a missão. Enquanto troca de ponto, ela não responde. Depois do reparo, ela fica no ponto do reparo até a Marli pegar o elevador para o andar de cima. Quando a câmera parte, a Sof-IA some do ponto antigo e aparece no andar de cima enquanto a câmera chega. As duas animações somam 1,3 s, e a viagem da câmera dura 1,5 s, então a Sof-IA termina de aparecer antes de as portas abrirem. A espera entre a partida da câmera e a troca de andar da Sof-IA fica em `ELEVATOR.SOFIA_DELAY_MS`, em `front/src/game/objects/ElevatorConfig.ts`. Com até 1,6 s de espera, a Sof-IA termina de aparecer antes de a Marli sair do elevador. Quando a animação de aparecer termina com a Sof-IA na tela, ela entrega a missão sozinha, mesmo com a Marli longe. Se a animação termina com a Marli ainda no elevador ou numa conversa, a Sof-IA espera a Marli ficar livre. Se a Sof-IA ainda está na tela nesse momento, ela fala. Fora da tela, ela espera a Marli chegar perto. Quando a fase abre com o círculo, vindo do escritório, a Sof-IA fica escondida por 400 ms e então começa a aparecer no ponto do andar 1, quando o círculo já chegou até ela. Essa espera fica em `SOFIA_APPEAR_DELAY_MS`, em `front/src/game/scenes/Game.ts`. A Sof-IA entrega a missão assim que termina de aparecer. Até a caminhada até a Sof-IA começar, a Marli fica parada e as teclas não respondem. Se a caminhada não começar até o círculo abrir, a Marli fica livre. O atalho de teste não tem círculo, e ela já começa no ponto. Quando o elevador recusa a Marli por falta de tokens de IA, a Sof-IA some do ponto dela e aparece à esquerda do elevador, na altura dos pontos do andar. A distância fica em `ELEVATOR.SOFIA_BESIDE_X`. Ela diz o `tokenPortalLines` do andar e fica ali. Enquanto ela troca de lugar, o elevador não chama a Sof-IA de novo. Enquanto faltar token, as conversas seguintes com ela no andar repetem essa fala. A primeira conversa depois do reparo ainda traz as falas de conclusão do andar
- **Caminhada até a Sof-IA:** antes de cada conversa com a Sof-IA no Arquivo Interno, pela tecla E ou quando ela fala sozinha, a Marli anda até ficar a 180px dela e se vira para ela. A Marli para do lado em que está. Mais perto que isso, ela se afasta da Sof-IA. Enquanto anda, ela fica virada para onde anda, e se vira para a Sof-IA ao chegar. Durante a caminhada, as teclas e as outras interações não respondem. No ar, a Marli pousa antes de andar. Empurrando o terminal, ela conversa de onde está. Se a Sof-IA trocar de ponto durante a caminhada, a conversa não começa. A tecla E fala com a Sof-IA a até 130px. Sozinha, a Sof-IA começa a falar quando a Marli chega a 260px dela. Esse alcance passa da distância da conversa, então a Marli chega andando em vez de se afastar. Contra uma parede ou depois de 3 s, a caminhada para onde a Marli estiver, e a conversa começa dali. A caminhada é o `approach` do `Player`, e o ponto onde ela para sai do `approachSpot`, em `front/src/game/utils/Approach.ts`. A distância e o alcance ficam em `NPC_TALK`, em `front/src/game/objects/NpcConfig.ts`. A velocidade e o tempo máximo da caminhada ficam em `PLAYER_MOVEMENT`, em `front/src/game/objects/PlayerConfig.ts`
- **Falas da Marli:** no Arquivo Interno, a Marli fala só dentro das conversas com a Sof-IA. Num JSON de andar ou no `npcs.json`, a fala que começa com `Marli: ` é dela, e o balão aponta para a Marli nessa fala. No `npcs.json`, as falas sem nome são da Sof-IA. As falas da Marli ficam nas listas que a Sof-IA diz uma vez: o `intro` e o `outro` do `npcs.json`, o `solvedClues` das variantes e o `clues` do andar 4. Também ficam no `repairSolvedClues`, a conversa que fecha o andar. O `clues` dos andares com desafio e o `repairClues` se repetem a cada conversa, então não levam fala da Marli. O nome dela fica em `PLAYER_NAME`, em `front/src/game/utils/DialogueSpeaker.ts`, e é o mesmo do `speakers.player` do `terminal.json`. O `npm test` confere que toda fala do Arquivo Interno começa com `Sof-IA: ` ou `Marli: `
- **Animações de sumir e aparecer:** a folha `front/public/assets/npcs/maria/maria-appear.png`, com frames de 61x46px, toca uma vez quando a Sof-IA aparece num ponto novo. Ao sair de um ponto, a mesma folha toca de trás para frente. A animação de sumir termina inteira no ponto antigo antes de a de aparecer começar no novo. A animação de sumir toca mesmo fora da tela, então toda troca de ponto dura o mesmo tempo. O tamanho e a velocidade ficam em `NPC_ASSETS` e `NPC_ANIMS`, em `front/src/game/objects/NpcConfig.ts`. Sem o arquivo, ela pula direto para o ponto novo
- **Fim da fase:** quando a última missão termina e o painel do último reparo fecha, a Sof-IA fala o `outro` sozinha. Ao fim da fala, ou com ESC, abre o painel de resultado em `front/src/ui/levelResult/`. O título anuncia que a fase foi concluída. O painel mostra os pontos de um total de 100 e as estrelas em quartos, de um total de 5. Cada dimensão da rubrica mostra os pontos, a `description` do andar e quantos erros teve, com os pontos que eles custaram. Uma linha explica que cada erro desconta 5 pontos e que cada desafio e cada terminal concluídos valem pelo menos 5. O painel não tem botão de fechar e ignora ESC. O botão Retornar para o escritório fecha o círculo sobre a cena e carrega o escritório, como o computador faz com a fase. As missões do HUD voltam vazias a cada fase carregada
- **Atalho de teste:** fora de produção, `/game?andar=4` abre direto o Arquivo Interno, dá os andares abaixo do 4 como feitos sem erro e põe a Marli e a Sof-IA no andar 4. Vale para qualquer andar a partir do 1. Com `/game?andar=1`, nenhum andar conta como feito e a Marli começa no ponto inicial do Arquivo Interno, sem passar pelo escritório. Com `/game?andar=5`, os quatro andares contam como feitos, e a fase abre direto na despedida da Sof-IA e no painel de resultado. O código está em `front/src/game/data/devStart.ts`. Os andares pulados enviam ao PostHog os mesmos eventos de um andar jogado
- **Tokens no atalho de teste:** o atalho `?andar` não dá tokens de IA. Com `/game?andar=4`, a Sof-IA gasta zero token ao ligar o terminal do andar 4, porque o gasto nunca passa do saldo
- **Atalho da Fase 2:** fora de produção, `/game?fase=2` abre a `level_02` sem jogar a Fase 1. Combinado com `?andar`, abre o andar pedido da Fase 2, como em `/game?fase=2&andar=3`. O código está em `front/src/game/data/devStart.ts`. No jogo, o escritório leva à `level_02` depois da `level_01`
- **Participante de entrevista:** `/game?participante=P03` identifica a pessoa no PostHog como `P03`. Os eventos e a gravação da sessão ficam ligados a esse id. Só vale um id pseudônimo de até 32 letras, números, `_` ou `-`. Um e-mail ou um nome completo é ignorado. Quando o navegador já tem outra pessoa, o PostHog é reiniciado antes, e o participante começa com um id e uma sessão novos. O código está em `front/src/lib/posthog/participant.ts`
- **Gancho de teste:** fora de produção, a cena `Game` instala `window.__desconfiaTest` para os testes no navegador. O `placeMarli` põe a Marli ao lado do objeto do Tiled com o nome pedido, como `Computer`, `PH_1`, `SW_2` ou `HS_1_P`, e espera ela pisar no chão. O `challengeAnswer` devolve o nome do interruptor, carregador ou bateria certo do andar. O `solveChallenge` resolve o desafio do andar sem erro, pelo mesmo caminho de quem joga, e espera o terminal ligar. O `missionClockMs` devolve o tempo restante do relógio da fase, ou nulo numa fase sem relógio. O `skipMissionClock` desconta tempo do relógio pelo mesmo caminho de um quadro, então os alertas e o fim de jogo acontecem como no jogo. A janela sem foco não segura o desconto, porque o console do DevTools tira o foco da página. Enquanto o relógio está parado por outro motivo, ele não desconta nada. O `collectAiTokens` coleta até o número pedido de tokens de IA que ainda estão no mapa, na ordem do Tiled, como se a Marli encostasse neles. Os tipos e as contas que não dependem do Phaser estão em `front/src/game/data/testApi.ts`
- **Portais entre andares:** cada portal é um ponto do tipo `Portal` na camada `Portals` do Tiled. O `pairID` liga o portal ao do outro andar. A propriedade `floor` diz o andar onde ele fica. O jogo desenha um elevador centrado em cada portal. O elevador se apoia na primeira borda de tile no ponto ou abaixo dele, então o ponto vai na linha de tiles logo acima do piso. A folha do elevador é `front/public/assets/misc/elevator-animation.png`, com 17 frames de 60x63px. O frame 0 mostra as portas fechadas com a luz vermelha. O frame 1 mostra as portas fechadas com a luz verde. Os frames 2 a 16 abrem as portas. O portal para um andar acima fica fechado, com a luz vermelha, enquanto o terminal do andar dele não está consertado. Um portal sem `floor` nunca fecha. O portal para um andar com `tokenCost` também recusa a viagem, sem mudar a luz, enquanto a Marli coletou menos tokens de IA do que o andar custa. A recusa chama a Sof-IA, como descrito em Tokens de IA. Enquanto a Marli carrega uma bateria, todo portal recusa a viagem sem mudar a luz. Enquanto ela segura um objeto, o portal não responde. Na viagem, as portas abrem e a Marli anda até o meio delas. Ela entra de costas, encolhe um pouco e vira de frente. As portas fecham na frente dela. A câmera vai até o outro elevador, que abre. A Marli sai de frente e volta ao tamanho normal. O jogador volta a mover a Marli nesse momento. As portas fecham atrás dela. A cabine aberta fica numa camada atrás da Marli, e as portas ficam numa camada na frente dela. O jogo recorta a camada das portas da própria folha na primeira vez que a cena `Game` abre. O vão que cada frame já mostra aberto fica transparente. Os tempos e as camadas ficam em `ELEVATOR`, em `front/src/game/objects/ElevatorConfig.ts`

## Upstream do gameplate

O gameplate agora é público com o nome `Labs-de-Games/guardiao-da-cultura`. O endereço antigo, `Labs-de-Games/gameplate`, redireciona para o novo. O DesconfIA continua uma cópia privada, sem fork. Do upstream entram só correções pontuais de engine, Phaser, EventBus, CI e segurança, escolhidas uma a uma.

### Configurar o remote

```bash
git remote add upstream https://github.com/Labs-de-Games/guardiao-da-cultura.git
git fetch upstream
```

O `upstream` serve só para leitura. Nenhuma branch do DesconfIA vai para ele.

### Commit de origem no histórico novo

O upstream reescreveu o histórico depois da importação. O commit de origem do DesconfIA, `8376df17`, não é ancestral de `upstream/develop` e não vem no `git fetch upstream`. O equivalente no histórico novo é `f5b39bd5`, o merge do PR #803, com a mesma data e a mesma mensagem.

As árvores dos dois commits são iguais fora de `docs/`. Dentro de `docs/`, 36 arquivos diferem: `docs/handoff/`, `docs/VERSIONING.md` e cinco imagens de `docs/screenshots/`. O DesconfIA não importou `docs/`, então `f5b39bd5` vale como origem do código.

Para ver o que mudou num arquivo do upstream desde a importação:

```bash
git diff f5b39bd5 upstream/develop -- <caminho>
```

### Trazer uma correção

1. Encontre o commit da correção em `upstream/develop`.
2. Numa branch do DesconfIA, rode `git cherry-pick -x <sha>`. O `-x` grava o SHA de origem na mensagem do commit.
3. Se o cherry-pick não aplicar, rode `git cherry-pick --abort` e porte a mudança à mão. O corpo do commit cita o link do PR do upstream.

### Autenticação diverge

O PR #810 do upstream trocou a autenticação por NextAuth v5, com login de instituição por Google e senha. O DesconfIA remove a autenticação e roda só como visitante. Não traga patches de autenticação ou de NextAuth.

Por causa dessa troca, a maior parte dos patches do front não aplica. Patches de infraestrutura costumam aplicar, menos os que mexem no back ou no Postgres, que o DesconfIA não tem.

### Peças removidas que a matriz 7.1 manda adaptar

A limpeza da [#69](https://github.com/bolder42/desconfia/issues/69), no PR [#70](https://github.com/bolder42/desconfia/pull/70), tirou da `main` peças que a matriz 7.1 do [PRD da Fase 1](https://drive.google.com/file/d/1NgremSDCOrSQc04MubaVbdFtZtWiorA8/view) manda adaptar. Elas continuam fora da `main`. Todos os caminhos abaixo existem em `f5b39bd5`. `level_0N` vale para `level_01`, `level_02` e `level_03`.

| Item do PRD | O que existia na Rouanet | Caminho em `f5b39bd5` |
|---|---|---|
| Quiz final vira decisão humana com justificativa | Quiz final e quizzes intermediários por fase, com perguntas embaralhadas | `front/src/game/systems/QuizManager.ts`, `front/src/ui/quiz/Quiz.tsx`, `front/src/game/constants/QuizConstants.ts`, `front/src/game/utils/shuffleQuiz.ts`, `front/public/assets/data/levels/level_0N/quizzes.json`, `front/public/assets/data/levels/level_0N/intermediate-quizzes.json` |
| Pistas e inventário viram fontes e Fragmentos de Contexto | Pistas do vilão com o tipo `CLUE_VILLAIN`. Coletar uma pista abre o quadro de evidências, e um card do HUD conta as pistas coletadas. O minijogo de foto tinha um inventário de fragmentos arrastáveis para uma grade | `front/src/ui/overlay/EvidenceBoardOverlay.tsx`, `front/src/ui/hud/HintCard.tsx`, `front/src/game/systems/CollectibleSystem.ts`, `front/src/ui/state/game-ui-store.ts`, `front/public/assets/data/levels/level_0N/collectibles.json`, `front/src/ui/panels/ChunkSelectorPanel.tsx`, `front/src/ui/panels/DraggableInventoryItem.tsx`, `front/src/ui/panels/InventoryDropZone.tsx`, `front/src/ui/panels/chunk-selector-types.ts`, `front/src/game/objects/ui/chunkSelectorNavigation.ts` |
| Portas e elevadores liberam os andares | Portais em pares que levam o jogador de um ponto a outro. Plataformas móveis na horizontal ou na vertical | `front/src/game/objects/Portal.ts`, `front/src/game/objects/MovingPlatform.ts` |
| Pontuação | Quartos de estrela por andar, pelo quiz final e pelos quizzes intermediários, com nota por faixa fixa de quartos. Na `main`, a nota virou proporção do máximo dos andares | `front/src/game/objects/ScoreManager.ts`, `front/src/game/types/ScoringTypes.ts`, `back/src/modules/scoring/scoring.service.ts` |
| Badges | Catálogo Explorador, Restaurador, Curador, Detetive e Persistente, com ícones | `front/src/lib/badges.mock.ts`, `BADGE_ASSETS` em `front/src/game/data/LevelConfig.ts`, `front/public/assets/data/badges/`, `front/src/components/dashboard/BadgeProgress.tsx`, `back/src/core/database/migrations/1777927558353-SeedBadges.ts` |

Para ler um arquivo como ele era na Rouanet:

```bash
git show f5b39bd5:front/src/game/systems/QuizManager.ts
```

O diff de cada remoção também está no histórico do DesconfIA. `git show 0d63b5c4` mostra a saída do quiz. `git show 75431bfc` mostra a saída das mecânicas, das pistas, dos portais e das plataformas móveis. `git show 4eb32551` mostra a saída das badges.
