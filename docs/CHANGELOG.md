# Changelog

As mudanças relevantes de cada release do DesconfIA ficam neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), e as versões seguem o [Semantic Versioning](https://semver.org/lang/pt-BR/). O processo de release está em [VERSIONING.md](./VERSIONING.md).

## [0.5.0] - 2026-12-23

### Adicionado

- Level design do andar 2 da Fase 2, na [#396](https://github.com/somosbolder/desconfia/issues/396)
- Level design do andar 3 da Fase 2, com lasers, botão de peso e porta, na [#397](https://github.com/somosbolder/desconfia/issues/397)
- Andar 4 da Fase 2, com a luta contra o chefe, na [#398](https://github.com/somosbolder/desconfia/issues/398)
- Trilha sonora por fase, música da luta contra o chefe e silêncio no escritório, na [#467](https://github.com/somosbolder/desconfia/issues/467)
- Insígnias das fases 1 e 2 e quadro de conquistas, na [#432](https://github.com/somosbolder/desconfia/issues/432)
- Tutorial da mochila ao entrar na Fase 2, na [#442](https://github.com/somosbolder/desconfia/issues/442)
- Tela de créditos, na [#472](https://github.com/somosbolder/desconfia/issues/472)
- Escolha da fase no computador depois do último diálogo, na [#474](https://github.com/somosbolder/desconfia/issues/474)
- Aviso de que o jogo é gratuito no carregamento e na introdução, na [#485](https://github.com/somosbolder/desconfia/issues/485)
- A Sof-IA digita as respostas no computador da Marli, na [#490](https://github.com/somosbolder/desconfia/issues/490)
- Slots vazios no quadro de badges, na [#489](https://github.com/somosbolder/desconfia/issues/489)
- O painel compara os retries da instituição com o geral, na [#388](https://github.com/somosbolder/desconfia/issues/388)
- O painel mostra recomendações de capacitação por competência, na [#278](https://github.com/somosbolder/desconfia/issues/278)
- O painel mostra os desafios e o funil da Fase 2, na [#304](https://github.com/somosbolder/desconfia/issues/304)
- O painel mostra a luta contra o chefe e os tokens de IA, na [#462](https://github.com/somosbolder/desconfia/issues/462)

### Alterado

- A câmera não dá mais zoom nas falas, na [#317](https://github.com/somosbolder/desconfia/issues/317)
- Os blocos de contexto continuam na mochila depois do acerto do laser, na [#414](https://github.com/somosbolder/desconfia/issues/414)
- As plataformas móveis são de mão única por padrão, na [#424](https://github.com/somosbolder/desconfia/issues/424)
- As baterias do andar 3 da Fase 2 viraram chips, na [#437](https://github.com/somosbolder/desconfia/issues/437)
- A mochila tem três espaços, com arraste e lixeira, na [#441](https://github.com/somosbolder/desconfia/issues/441)
- O desafio dos carregadores do andar 1 da Fase 2 foi adaptado, na [#433](https://github.com/somosbolder/desconfia/issues/433)
- O desafio dos interruptores do andar 2 da Fase 2 foi adaptado, na [#434](https://github.com/somosbolder/desconfia/issues/434)
- O desafio dos chips do andar 3 da Fase 2 foi adaptado, na [#435](https://github.com/somosbolder/desconfia/issues/435)
- A tela de pontuação fica centralizada, com barras mais estreitas, na [#439](https://github.com/somosbolder/desconfia/issues/439)
- As falas da Fase 1 foram revisadas, com personagem e humor, na [#454](https://github.com/somosbolder/desconfia/issues/454)
- O mapa do escritório ganha mais andares e céu, na [#428](https://github.com/somosbolder/desconfia/issues/428)
- As falas da Fase 2 foram revisadas, com o apagão e o invasor, na [#460](https://github.com/somosbolder/desconfia/issues/460)
- O balão de diálogo foi redesenhado, com retratos por humor, na [#464](https://github.com/somosbolder/desconfia/issues/464)
- Os terminais de reparo da Fase 2 foram ajustados, na [#470](https://github.com/somosbolder/desconfia/issues/470)
- A fonte e o azul da interface valem também no carregando, na [#488](https://github.com/somosbolder/desconfia/issues/488)
- Os créditos foram reescritos, com as licenças do código e dos assets, na [#444](https://github.com/somosbolder/desconfia/issues/444)

### Corrigido

- O ENTER avança os diálogos, na [#266](https://github.com/somosbolder/desconfia/issues/266)
- O estado do laser zera ao reiniciar a cena, na [#419](https://github.com/somosbolder/desconfia/issues/419)
- O terminal de bloco não abre com mais de dois blocos na mochila, na [#422](https://github.com/somosbolder/desconfia/issues/422)
- A animação de pulo termina quando a Marli aterrissa, na [#423](https://github.com/somosbolder/desconfia/issues/423)
- O aviso de badge aparece abaixo da caixa de diálogo, na [#491](https://github.com/somosbolder/desconfia/issues/491)
- A API aceita a conclusão de fase com fração de estrela, na [#483](https://github.com/somosbolder/desconfia/issues/483)
- A API aceita os eventos dos reparos de contexto, ambiguidade e protocolo da Fase 2, que antes eram recusados, na [#456](https://github.com/somosbolder/desconfia/issues/456)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/somosbolder/desconfia/issues/105)

## [0.4.0] - 2026-12-07

### Adicionado

- Cadastro da instituição, com confirmação de e-mail, login e troca de senha, na [#337](https://github.com/bolder42/desconfia/pull/337)
- Login da instituição com Google, na [#342](https://github.com/bolder42/desconfia/pull/342)
- Uma instituição nova só entra no painel em produção depois da liberação da Bolder, na [#384](https://github.com/bolder42/desconfia/pull/384)
- Links de convite por grupo, que ligam a sessão do jogador à instituição, na [#356](https://github.com/bolder42/desconfia/pull/356)
- Indicadores do jogo no painel da instituição, nos PRs [#351](https://github.com/bolder42/desconfia/pull/351) e [#352](https://github.com/bolder42/desconfia/pull/352)
- O jogo envia os eventos da Fase 1 para a API, com banner de consentimento e aviso de privacidade, na [#349](https://github.com/bolder42/desconfia/pull/349)
- A API grava cada evento uma vez só, mesmo quando ele chega repetido, na [#350](https://github.com/bolder42/desconfia/pull/350)
- Back e banco de dados na homologação e na produção, nos PRs [#334](https://github.com/bolder42/desconfia/pull/334), [#336](https://github.com/bolder42/desconfia/pull/336) e [#355](https://github.com/bolder42/desconfia/pull/355)
- O escritório abre com o briefing do Rodrigo, o terminal da Sof-IA e um vídeo de introdução, nos PRs [#318](https://github.com/bolder42/desconfia/pull/318) e [#370](https://github.com/bolder42/desconfia/pull/370)
- As conversas do Rodrigo no escritório viram ligações, e a Marli vai até a Sof-IA antes de cada conversa, nos PRs [#347](https://github.com/bolder42/desconfia/pull/347) e [#332](https://github.com/bolder42/desconfia/pull/332)
- Fase 2, com o tileset vermelho e as sirenes, na [#330](https://github.com/bolder42/desconfia/pull/330)
- Relógio regressivo e Game Over na Fase 2, na [#335](https://github.com/bolder42/desconfia/pull/335)
- Mochila de contexto, com peso, coleta e soltura, na [#348](https://github.com/bolder42/desconfia/pull/348)
- Andares da Fase 2: medidor de contexto no andar 1, formas incompletas no andar 2 e circuito do protocolo no andar 3, nos PRs [#354](https://github.com/bolder42/desconfia/pull/354), [#358](https://github.com/bolder42/desconfia/pull/358) e [#365](https://github.com/bolder42/desconfia/pull/365)
- Vídeos de vitória e de derrota da Fase 2, na [#385](https://github.com/bolder42/desconfia/pull/385)
- A Marli passa da Fase 1 para a Fase 2 pelo escritório, na [#374](https://github.com/bolder42/desconfia/pull/374)
- Tokens de IA na Fase 1, com o saldo levado para a Fase 2, nos PRs [#360](https://github.com/bolder42/desconfia/pull/360) e [#387](https://github.com/bolder42/desconfia/pull/387)
- Level design novo dos andares 1, 2 e 4 da Fase 1 e do andar 1 da Fase 2, nos PRs [#399](https://github.com/bolder42/desconfia/pull/399), [#400](https://github.com/bolder42/desconfia/pull/400), [#404](https://github.com/bolder42/desconfia/pull/404) e [#406](https://github.com/bolder42/desconfia/pull/406)
- Plataformas móveis e laser temporizado que faz a Marli renascer, nos PRs [#389](https://github.com/bolder42/desconfia/pull/389) e [#394](https://github.com/bolder42/desconfia/pull/394)
- Elevador entre os andares, no lugar do fade dos portais, na [#326](https://github.com/bolder42/desconfia/pull/326)
- HUD novo e menu de pausa, no lugar da barra lateral, na [#372](https://github.com/bolder42/desconfia/pull/372)
- Explicação da pontuação e aviso de fim da fase, na [#265](https://github.com/bolder42/desconfia/pull/265)
- Som ao ganhar pontuação, na [#328](https://github.com/bolder42/desconfia/pull/328)
- Fundo sorteado na tela de carregamento da fase, na [#367](https://github.com/bolder42/desconfia/pull/367)

### Alterado

- A Verificação separa conferir, contestar e sem evidência, na [#260](https://github.com/bolder42/desconfia/pull/260)
- Os terminais de reparo destacam a instrução e separam as fontes, na [#262](https://github.com/bolder42/desconfia/pull/262)
- O andar 2 mostra onde arrastar e soltar o terminal, na [#263](https://github.com/bolder42/desconfia/pull/263)
- Os reparos usam o relatório de risco, e a Sof-IA entra no lugar da Maria, na [#333](https://github.com/bolder42/desconfia/pull/333)
- Carregadores e terminais mais curtos, e um carregador novo no andar 1, na [#316](https://github.com/bolder42/desconfia/pull/316)
- Os eventos do jogo passam a contar a progressão em cada desafio, na [#264](https://github.com/bolder42/desconfia/pull/264)
- Termos de uso e aviso de privacidade reescritos para a LGPD, na [#401](https://github.com/bolder42/desconfia/pull/401)
- O CI e o CD rodam nos runners do GitHub, e o deploy pelo Coolify sai, na [#407](https://github.com/bolder42/desconfia/pull/407)
- O build do CD usa cache de camadas, não tem limite de tempo e cancela a execução anterior da mesma branch, nos PRs [#324](https://github.com/bolder42/desconfia/pull/324), [#329](https://github.com/bolder42/desconfia/pull/329), [#357](https://github.com/bolder42/desconfia/pull/357) e [#361](https://github.com/bolder42/desconfia/pull/361)
- A conta producao@somosbolder.com.br e o SMTP de homologação e produção estão documentados, nos PRs [#359](https://github.com/bolder42/desconfia/pull/359) e [#403](https://github.com/bolder42/desconfia/pull/403)
- Documentação do time: datas e refinamento das tasks, esquema do dashboard, storyboard da Fase 1 e a skill github-planejamento, nos PRs [#307](https://github.com/bolder42/desconfia/pull/307), [#314](https://github.com/bolder42/desconfia/pull/314), [#320](https://github.com/bolder42/desconfia/pull/320), [#325](https://github.com/bolder42/desconfia/pull/325), [#323](https://github.com/bolder42/desconfia/pull/323) e [#345](https://github.com/bolder42/desconfia/pull/345)
- Testes no navegador com Playwright e testes do back contra o Postgres, nos PRs [#250](https://github.com/bolder42/desconfia/pull/250), [#363](https://github.com/bolder42/desconfia/pull/363) e [#376](https://github.com/bolder42/desconfia/pull/376)
- O git ignora a pasta worktrees, na [#386](https://github.com/bolder42/desconfia/pull/386)

### Corrigido

- Frames do pulo e do idle de frente, e o tileset do escritório, na [#309](https://github.com/bolder42/desconfia/pull/309)
- A animação de pulo recomeça a cada pulo, na [#310](https://github.com/bolder42/desconfia/pull/310)
- A jogadora não anda com a galeria de conquistas aberta, na [#306](https://github.com/bolder42/desconfia/pull/306)
- O login da instituição funciona na homologação e na produção, na [#375](https://github.com/bolder42/desconfia/pull/375)
- O banner de consentimento aparece só no jogo e no aviso de privacidade, na [#383](https://github.com/bolder42/desconfia/pull/383)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Os andares 2, 3 e 4 da Fase 2 ainda não têm o level design final, nas [#396](https://github.com/bolder42/desconfia/issues/396), [#397](https://github.com/bolder42/desconfia/issues/397) e [#398](https://github.com/bolder42/desconfia/issues/398)

## [0.3.0] - 2026-10-27

### Adicionado

- Gravação das sessões no PostHog, com a imagem do jogo, na [#247](https://github.com/bolder42/desconfia/issues/247)
- Erros de JS não tratados chegam ao Error Tracking do PostHog, na [#247](https://github.com/bolder42/desconfia/issues/247)
- Tempo de cada andar e de cada reparo nos eventos do PostHog, na [#247](https://github.com/bolder42/desconfia/issues/247)
- O endereço `/game?participante=P03` liga a sessão ao participante P03 no PostHog, na [#247](https://github.com/bolder42/desconfia/issues/247)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)

## [0.2.1] - 2026-10-23

### Removido

- Sons herdados sem licença ou sem uso comercial liberado, que o jogo carregava sem tocar, na [#142](https://github.com/bolder42/desconfia/issues/142) e na [#143](https://github.com/bolder42/desconfia/issues/143)
- Sprite de interrogação herdado, que o jogo carregava sem desenhar, na [#145](https://github.com/bolder42/desconfia/issues/145)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)

## [0.2.0] - 2026-10-21

### Adicionado

- Música em loop no escritório e no Arquivo Interno
- Falas da Marli e da Maria na Fase 1
- Favicon com o ícone da mariposa

### Alterado

- Ajustes na Maria, na Marli e nos elevadores do Arquivo Interno
- A homologação abre em https://staging.desconf-ia.com

### Corrigido

- Os diálogos, as confirmações e os avisos abrem fora de HTTPS, na [#208](https://github.com/bolder42/desconfia/issues/208)
- O início do jogo e a conclusão da fase geram um evento cada no PostHog, na [#197](https://github.com/bolder42/desconfia/issues/197)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)

## [0.1.0] - 2026-10-21

Primeira versão jogável da Fase 1.

### Adicionado

- Escritório como fase inicial, com a conversa com a Maria no computador
- Arquivo Interno com quatro andares, cada um com um desafio e um reparo: Instrução, Evidência, Verificação e Supervisão
- Tela de resultado com pontuação, estrelas e rubrica
- Insígnia da Fase 1, salva no navegador

### Problemas conhecidos

- Os diálogos não abrem fora de HTTPS, na [#208](https://github.com/bolder42/desconfia/issues/208)
- Os eventos de início do jogo e de conclusão da fase saem duplicados no PostHog, na [#197](https://github.com/bolder42/desconfia/issues/197)
- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)
