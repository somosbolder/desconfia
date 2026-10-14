# Fluxo da fase e dos minijogos

> Espelha o [documento do Drive](https://docs.google.com/document/d/1xoX2t9M_JfgSz8qm02xzgyFl9SNp2vYSs7R3edwStSI/edit), que é a fonte oficial. O Drive prevalece.
>
> Proposta para a issue [#43](https://github.com/bolder42/desconfia/issues/43). Nada aqui está aprovado. A classificação por bloco de dor e as decisões pendentes estão em [minijogos-blocos.md](./minijogos-blocos.md). A narrativa segue a [proposta da #30](./narrativa.md): Marli entra no arquivo interno, uma representação do funcionamento da Maria, a IA que ela usa, para corrigir os bugs.

## Premissas do fluxo

- A ordem dos minijogos é fixa. Consertar um componente libera o próximo.
- O jogo não pontua. As tentativas são livres, e a fase termina quando todos os componentes estão consertados.
- A rubrica da #27 serve só para escolher os minijogos. Se for preciso medir aprendizagem, a medição sai dos eventos da #35.

Cada premissa aparece em [Decisões em aberto](./minijogos-blocos.md#decisões-em-aberto) para aprovação. Este documento trata só de minijogos, mecânicas e da ordem entre eles. Roteiro, falas e origem da falha da Maria ficam com a narrativa da #30. A fase é curta de propósito.

## Fluxo da fase

| # | Etapa | O que acontece | Entrada | Saída | Base na Rouanet |
|---|---|---|---|---|---|
| 1 | Início | A rota `/` abre o jogo direto, sem tela inicial | Abrir o jogo | Carregamento da fase | Redirecionamento de `/` para `/game` |
| 2 | Abertura | Quadrinhos com o roteiro da #30. Termina com a Marli no arquivo interno | Carregamento da fase | Último quadro, ou pular | `ComicSequence` |
| 3 | Chegada | O arquivo interno aparece em tons de cinza. A Maria explica a missão. A lista de objetivos mostra os componentes com defeito. O painel de controles ensina a andar e a interagir | Fim da abertura | Fim do diálogo da Maria | `initialGrayscale`, `DialoguePanel`, `ObjectiveList`, `ControlsPanel` |
| 4 | Exploração | A Marli anda pelo mapa. Só o próximo componente fica ativo e destacado. Os outros aparecem apagados. Ao se aproximar de um apagado, a Maria diz qual precisa ser consertado antes | Fim da chegada, ou fim de um minijogo | Interação com o componente ativo | `MapManager`, `InteractionComponent` |
| 5 | Minijogo | O minijogo segue o [loop comum](#loop-comum) | Interação com o componente ativo | Acerto | Novo, em overlay |
| 6 | Conserto | O cartão do conceito aparece. O colecionável entra no HUD. A área do mapa em volta do componente ganha cor. O objetivo é marcado, e o próximo componente fica ativo. Uma fala curta da Maria aponta o próximo defeito | Acerto no minijogo | Fim da fala da Maria | `CollectibleGrid`, `ObjectiveList`, `ToastNotification` |
| 7 | Conclusão | O arquivo interno está todo colorido. Cena final com o roteiro da #30 | Acerto no Evals | Fim da cena | `LevelCinematic` |
| 8 | Resultado | Tela com os colecionáveis e as opções de jogar de novo e sair | Fim da conclusão | Clique em uma das opções | `BadgeGalleryPanel` |

As etapas 4, 5 e 6 se repetem uma vez para cada minijogo.

Se algum minijogo for cortado, o seguinte assume a posição dele na ordem.

### Estados fora do caminho principal

| Situação | Comportamento |
|---|---|
| O jogador fecha o minijogo sem acertar | Volta ao mapa. O componente continua ativo e o minijogo recomeça do início |
| O jogador erra várias vezes | Nada bloqueia. O feedback de cada erro continua dizendo o que está errado, sem entregar a resposta |
| O jogador pula a abertura | Vai direto para a chegada. A missão explicada pela Maria cobre o contexto mínimo |
| O jogador sai do jogo no meio da fase | Ver [Decisões em aberto](./minijogos-blocos.md#decisões-em-aberto) |

### Eventos sugeridos para a #35

| Evento | Quando |
|---|---|
| `phase_started` | Carregamento da fase |
| `intro_skipped` | Abertura pulada |
| `minigame_started` | Abertura de um minijogo, com o id |
| `minigame_attempt` | Cada validação, com o id e se acertou |
| `minigame_completed` | Acerto, com o id e o número de tentativas |
| `minigame_closed` | Minijogo fechado sem acerto |
| `phase_completed` | Chegada à tela de resultado, com o tempo total |

O número de tentativas por minijogo é o dado mais próximo de uma medida de aprendizagem sem pontuação no jogo.

## Loop comum

1. **Objeto.** A Marli encontra no mapa um componente da Maria com defeito.
2. **Sintoma.** A Maria descreve o que sai errado, sem dizer a causa.
3. **Jogada.** O minijogo abre em overlay.
4. **Validação.** A jogada é conferida contra uma resposta roteirizada.
5. **Feedback.** No erro, o jogo diz o que está errado sem entregar a resposta, e a Marli tenta de novo. No acerto, a Maria mostra o efeito do conserto.
6. **Conceito.** Um cartão curto explica o conceito e dá o nome técnico.
7. **Colecionável.** A Marli recebe o componente consertado e volta ao mapa.

Regras que valem para todos: dificuldade mediana e fixa, conteúdo roteirizado sem IA ao vivo, tentativas livres e sem pontuação.

## Como os cinco sugeridos se amarram

Cada minijogo conserta o defeito que aparece no passo anterior de um pedido da Marli à Maria.

| Ordem | Minijogo | Na história | O que a Marli aprende |
|---|---|---|---|
| 1 | Prompt | O pedido chega embaralhado, e a Maria responde qualquer coisa. A Marli reorganiza o pedido | Um pedido claro tem partes |
| 2 | Janela de contexto | A Maria esquece partes do pedido porque a janela está cheia. A Marli escolhe o que fica | O contexto tem limite |
| 3 | Alucinação | A Maria responde, mas inventa trechos. A Marli risca o que foi inventado | Uma resposta plausível pode ter partes falsas |
| 4 | RAG/grounding | A Marli liga cada afirmação à sua fonte. O que não tem fonte fica solto | Afirmação sem fonte é suspeita |
| 5 | Evals | Chegam várias versões da resposta. A Marli escolhe a que pode ser entregue. A fase termina | Quem entrega é responsável por verificar |

Os minijogos 1 e 2 consertam o que entra na IA, o 3 e o 4 consertam o que sai dela, e o 5 é a decisão.

A amarração é narrativa. Cada minijogo tem conteúdo próprio e não depende do resultado do anterior. Sem a Janela de contexto, a história vai do pedido direto à resposta.

Se um minijogo do bloco 1 entrar na fase, o lugar dele é entre a chegada e o Prompt, quando a Marli decide se vale pedir aquilo à IA.

## Fluxo de cada minijogo

### Sugeridos para a fase 1

**Prompt ↔ ordenar blocos.** Bloco 2.
- Sintoma: "Me pediram um relatório, mas não entendi para quem nem em que formato."
- Jogada: arrastar quatro blocos de texto para objetivo, contexto, restrições e formato.
- Validação: cada bloco na área certa.
- Erro: o bloco volta, e a Maria diz qual área ficou sem sentido.
- Acerto: a Maria mostra a resposta que o pedido montado produz.
- Conceito: prompt e os quatro elementos de um bom pedido.

**Janela de contexto ↔ quebra-cabeça.** Bloco 2.
- Sintoma: "Estou esquecendo o começo da conversa."
- Jogada: montar uma imagem numa janela de poucas peças. As novas empurram as antigas para fora, e as que não pertencem à imagem devem ser descartadas.
- Validação: a imagem completa, com todas as peças necessárias dentro da janela.
- Erro: a janela enche e uma peça necessária cai. A Maria aponta a lacuna.
- Acerto: a imagem completa, e a Maria lembra da conversa inteira.
- Conceito: janela de contexto e seu limite.

**Alucinação ↔ Hallucination Lab.** Bloco 3.
- Sintoma: "Acho que eu disse coisas que não estavam no material."
- Jogada: riscar os três trechos inventados de uma resposta curta.
- Validação: os três riscados, e nenhum trecho verdadeiro riscado.
- Erro: a Maria diz quantos faltam ou que um trecho riscado era verdadeiro, sem dizer qual.
- Acerto: a resposta limpa, com os trechos inventados destacados.
- Conceito: alucinação e por que ela parece plausível.

**RAG/grounding ↔ conecte os fios.** Bloco 3.
- Sintoma: "Não sei de onde tirei algumas dessas afirmações."
- Jogada: ligar cada afirmação à fonte que a sustenta e deixar soltas as que não têm fonte.
- Validação: todas as ligações certas, e as afirmações sem fonte sem ligação.
- Erro: a ligação errada se desfaz. Numa afirmação sem fonte, a Maria pergunta se a fonte diz mesmo aquilo.
- Acerto: a resposta com as fontes marcadas e as afirmações sem fonte sinalizadas.
- Conceito: RAG, grounding e desconfiança do que não tem evidência.

**Evals ↔ Tentação.** Bloco 3.
- Sintoma: "Tenho várias versões da resposta. Qual posso entregar?"
- Jogada: conferir cada versão contra uma lista de requisitos e marcar as que cumprem todos.
- Validação: as versões certas marcadas, e nenhuma errada.
- Erro: a Maria diz qual requisito a versão marcada não cumpre.
- Acerto: a versão aprovada é entregue, e a fase segue para a conclusão.
- Conceito: evals e a responsabilidade de quem entrega.

### Bloco 1. Saber quando usar IA e quando não usar

**Agentes ↔ Cookie Clicker**
- Sintoma: "Tem trabalho repetitivo demais aqui."
- Jogada: fazer a tarefa à mão, investir em autômatos e corrigir os erros deles.
- Validação: meta de produção cumprida, sem erros pendentes.
- Erro: um erro não corrigido contamina a produção, e a Maria aponta o autômato.
- Acerto: meta cumprida com supervisão.
- Conceito: agentes e supervisão humana.

**Skills ↔ Othello**
- Sintoma: "Estou usando ferramentas demais para uma tarefa simples."
- Jogada: ativar só as casas das capacidades que a tarefa precisa.
- Validação: todas as casas necessárias ativas, e nenhuma a mais.
- Erro: casa sobrando deixa a Maria lenta e cara. Casa faltando deixa o resultado incompleto.
- Acerto: a tarefa feita com o mínimo de capacidades.
- Conceito: skills e ferramentas da IA.

**Guardrails ↔ Bubble Shield**
- Sintoma: "Estou indo em direção a respostas perigosas."
- Jogada: criar barreiras para a bolha não chegar aos espinhos.
- Validação: a bolha chega ao fim sem tocar nos espinhos.
- Erro: a bolha estoura, e a Maria mostra a trajetória que faltou bloquear.
- Acerto: a bolha chega protegida.
- Conceito: guardrails.

### Bloco 2. Saber pedir

**Memória ↔ jogo da memória**
- Sintoma: "Esqueço o que você me disse lá atrás."
- Jogada: formar pares com cartas mostradas por alguns segundos e revisitar os antigos antes que desbotem.
- Validação: todos os pares formados e ativos no fim.
- Erro: um par desbota e precisa ser refeito.
- Acerto: a Maria lembra de tudo o que foi reforçado.
- Conceito: memória da IA numa conversa.

### Sem bloco

**Modelo ↔ jogo do equilíbrio**
- Sintoma: "Não sei qual modelo aguenta essa tarefa."
- Jogada: equilibrar numa balança caixas de pesos não revelados.
- Validação: a balança equilibrada.
- Erro: a balança pende ou uma caixa cai.
- Acerto: a balança equilibrada.
- Conceito: modelos de IA. A descrição atual precisa de correção antes de virar conteúdo.

**Embedding ↔ Connections**
- Sintoma: "Misturei ideias que não têm nada a ver."
- Jogada: agrupar elementos em três ou quatro temas por significado.
- Validação: cada grupo com os elementos certos.
- Erro: o grupo errado se desfaz, e a Maria diz quantos estavam certos.
- Acerto: os grupos se organizam no mapa de significados da Maria.
- Conceito: embeddings.

**Orquestração ↔ Word Factori**
- Sintoma: "Cada parte do trabalho está saindo de um jeito."
- Jogada: ordenar as estações de uma linha de produção, como resumir, traduzir e formatar, para o bloco sair pronto.
- Validação: o bloco sai pronto.
- Erro: o bloco sai com defeito, e a Maria mostra a estação.
- Acerto: a linha funciona do começo ao fim.
- Conceito: orquestração de agentes.

**Tokenização ↔ Bonza**
- Sintoma: "Não estou lendo palavras, estou lendo pedaços."
- Jogada: remontar uma mensagem a partir de fragmentos irregulares de palavras.
- Validação: a mensagem remontada.
- Erro: o fragmento não encaixa e volta.
- Acerto: a mensagem aparece inteira.
- Conceito: tokens.
