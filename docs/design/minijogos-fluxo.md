# Fluxo mínimo dos minijogos

> Proposta para a issue [#43](https://github.com/bolder42/iss/issues/43), segunda parte do pedido da Ana na daily de 25/09/2026. A classificação por bloco de dor e a sugestão dos cinco minijogos estão em [minijogos-blocos.md](./minijogos-blocos.md). **Nada aqui está decidido.** A decisão final é da Ana. A narrativa segue a [proposta da #30](./narrativa.md): Marli, profissional de TI, entra numa representação imaginária do funcionamento da Maria, a IA que ela usa, para corrigir os bugs da IA.

## Loop comum

Todo minijogo segue o mesmo loop, adaptado do [documento de minijogos](./minijogos.md#loop):

1. **Objeto.** A Marli explora o mapa e encontra um objeto que representa um componente da Maria com defeito.
2. **Sintoma.** A Maria descreve o que está saindo errado, sem dizer a causa.
3. **Jogada.** O minijogo abre em overlay sobre o mapa.
4. **Validação.** O jogo confere a jogada contra uma resposta roteirizada.
5. **Feedback.** No erro, o jogo diz o que está errado sem entregar a resposta, e a Marli tenta de novo. No acerto, a Maria mostra o efeito do conserto.
6. **Conceito.** Um cartão curto explica o conceito em linguagem acessível e dá o nome técnico para o jogador pesquisar depois.
7. **Colecionável.** A Marli recebe o componente consertado e volta ao mapa.

Regras para todos os minijogos:
- dificuldade mediana e fixa;
- conteúdo roteirizado, sem IA ao vivo;
- o erro não bloqueia a fase.

## Como os cinco sugeridos se amarram

A sugestão acompanha a vida de um pedido que a Marli faz à Maria. Cada minijogo conserta o defeito que apareceu no passo anterior.

| Ordem | Minijogo | O que acontece na história | O que a Marli aprende |
|---|---|---|---|
| 1 | Prompt | O pedido chega à Maria embaralhado, e ela responde qualquer coisa. A Marli reorganiza o pedido em objetivo, contexto, restrições e formato | Um pedido claro tem partes |
| 2 | Janela de contexto | Com o pedido certo, a Maria ainda esquece partes dele, porque a janela está cheia de coisa que não importa. A Marli escolhe o que fica | O contexto tem limite, e o que entra precisa ser escolhido |
| 3 | Alucinação | A Maria responde, mas preenche lacunas com trechos inventados. A Marli risca o que foi inventado | Uma resposta plausível pode ter partes falsas |
| 4 | RAG/grounding | A Marli liga cada afirmação que sobrou à fonte que a sustenta. O que não tem fonte fica solto | Afirmação sem fonte é suspeita |
| 5 | Evals | Chegam várias versões da resposta. A Marli decide qual cumpre os requisitos e pode ser entregue. É a conclusão da fase | Quem entrega é responsável por verificar |

O jogador percebe uma progressão: primeiro conserta o que entra na IA (1 e 2), depois o que sai dela (3 e 4), e por fim decide (5).

A amarração é narrativa, não técnica. Cada minijogo tem conteúdo próprio e não depende do resultado do anterior. Se algum for cortado, a sequência continua fazendo sentido: sem a Janela de contexto, a história vai do pedido direto para a resposta.

O bloco 1 não tem lugar nesta sequência porque nenhum minijogo dele entrou na sugestão. Se a Ana incluir um, o lugar natural é antes do Prompt, quando a Marli decide se vale pedir aquilo à IA.

## Decisões em aberto

Estes itens vieram da #49. Cada um traz uma sugestão, e a decisão é da Ana.

| Decisão | Sugestão | Custo da sugestão |
|---|---|---|
| Ordem fixa ou escolhida pelo jogador | Ordem fixa, porque a história depende da sequência | A exploração do mapa fica mais guiada. O mapa pode liberar um objeto por vez |
| Quiz final ou minijogo de avaliação | O Evals faz o papel do quiz final. O quiz sai da fase | Perde-se uma revisão geral dos cinco conceitos no final |
| Colecionáveis com nome e arte ou só contador | Um componente consertado da Maria por minijogo, com o nome do conceito e arte simples | Cinco artes a mais |

## Fluxo mínimo de cada minijogo

Os cinco sugeridos aparecem primeiro. Os demais seguem a ordem dos blocos. O "sintoma" é o que a Maria diz ao abrir o minijogo.

### Sugeridos para a fase 1

**Prompt ↔ ordenar blocos** (bloco 2)
- Sintoma: "Me pediram um relatório, mas não entendi para quem nem em que formato."
- Jogada: arrastar quatro blocos de texto para as áreas objetivo, contexto, restrições e formato.
- Validação: cada bloco na área certa.
- Erro: o bloco volta, e a Maria diz qual área ficou sem sentido, sem dizer qual bloco vai lá.
- Acerto: a Maria mostra a resposta que o pedido montado produz.
- Conceito: prompt e os quatro elementos de um bom pedido.

**Janela de contexto ↔ quebra-cabeça** (bloco 2)
- Sintoma: "Estou esquecendo o começo da conversa."
- Jogada: montar uma imagem com uma janela que comporta poucas peças. Peças novas empurram as mais antigas para fora, e o jogador descarta as que não pertencem à imagem.
- Validação: a imagem fica completa com todas as peças necessárias dentro da janela.
- Erro: a janela enche e uma peça necessária cai. A Maria aponta a lacuna na imagem.
- Acerto: a imagem completa, e a Maria lembra da conversa inteira.
- Conceito: janela de contexto e seu limite.

**Alucinação ↔ Hallucination Lab** (bloco 3)
- Sintoma: "Acho que eu disse coisas que não estavam no material."
- Jogada: ler uma resposta curta e riscar os três trechos inventados.
- Validação: os três trechos riscados, e nenhum trecho verdadeiro riscado.
- Erro: a Maria diz quantos trechos inventados faltam ou que um trecho riscado era verdadeiro, sem apontar qual.
- Acerto: a resposta limpa, com os trechos inventados destacados.
- Conceito: alucinação e por que ela parece plausível.

**RAG/grounding ↔ conecte os fios** (bloco 3)
- Sintoma: "Não sei de onde tirei algumas dessas afirmações."
- Jogada: ligar cada afirmação à fonte que a sustenta. Algumas afirmações não têm fonte e devem ficar soltas.
- Validação: todas as ligações certas, e as afirmações sem fonte sem ligação.
- Erro: a ligação errada se desfaz. Se o jogador tentar ligar uma afirmação sem fonte, a Maria pergunta se aquela fonte diz mesmo aquilo.
- Acerto: a resposta com as fontes marcadas, e as afirmações sem fonte sinalizadas.
- Conceito: RAG, grounding e desconfiar do que não tem evidência.

**Evals ↔ Tentação** (bloco 3)
- Sintoma: "Tenho várias versões da resposta. Qual delas posso entregar?"
- Jogada: conferir cada versão contra uma lista de requisitos e marcar as que cumprem todos.
- Validação: as versões certas marcadas, e nenhuma errada.
- Erro: a Maria diz qual requisito a versão marcada não cumpre.
- Acerto: a versão aprovada é entregue, e a fase termina.
- Conceito: evals, verificar antes de entregar e a responsabilidade de quem entrega.

### Bloco 1. Saber quando usar IA e quando não usar

**Agentes ↔ Cookie Clicker**
- Sintoma: "Tem trabalho repetitivo demais aqui."
- Jogada: fazer a tarefa à mão, investir em autômatos e corrigir os erros que eles cometem de tempos em tempos.
- Validação: chegar à meta de produção com os erros corrigidos.
- Erro: um erro sem correção contamina a produção, e a Maria aponta o autômato que errou.
- Acerto: a meta é cumprida, com supervisão.
- Conceito: agentes e supervisão humana.

**Skills ↔ Othello**
- Sintoma: "Estou usando ferramentas demais para uma tarefa simples."
- Jogada: ativar no tabuleiro só as casas das capacidades que a tarefa precisa.
- Validação: todas as casas necessárias ativas, e nenhuma a mais.
- Erro: se sobra casa, a Maria fica lenta e cara. Se falta, o resultado sai incompleto.
- Acerto: a tarefa é feita com o mínimo de capacidades.
- Conceito: skills e ferramentas da IA.

**Guardrails ↔ Bubble Shield**
- Sintoma: "Estou indo em direção a respostas perigosas."
- Jogada: criar barreiras para a bolha, que se move sozinha, não chegar aos espinhos.
- Validação: a bolha chega ao fim sem tocar nos espinhos.
- Erro: a bolha estoura, e a Maria mostra a trajetória que faltou bloquear.
- Acerto: a bolha chega protegida.
- Conceito: guardrails e regras de segurança.

### Bloco 2. Saber pedir

**Memória ↔ jogo da memória**
- Sintoma: "Esqueço o que você me disse lá atrás."
- Jogada: formar pares com cartas mostradas por alguns segundos e revisitar os pares antigos antes que eles desbotem.
- Validação: todos os pares formados e ativos no fim.
- Erro: um par desbota e precisa ser refeito.
- Acerto: a Maria lembra de tudo o que foi reforçado.
- Conceito: memória da IA numa conversa.

### Sem bloco

**Modelo ↔ jogo do equilíbrio**
- Sintoma: "Não sei qual modelo aguenta essa tarefa."
- Jogada: equilibrar numa balança caixas de pesos não revelados.
- Validação: a balança fica equilibrada.
- Erro: a balança pende ou uma caixa cai.
- Acerto: a balança fica equilibrada.
- Conceito: modelos de IA. A descrição atual precisa ser corrigida antes de virar conteúdo (ver [minijogos-blocos.md](./minijogos-blocos.md#sem-bloco)).

**Embedding ↔ Connections**
- Sintoma: "Misturei ideias que não têm nada a ver."
- Jogada: agrupar elementos em três ou quatro temas por significado.
- Validação: cada grupo com os elementos certos.
- Erro: o grupo errado se desfaz, e a Maria diz quantos elementos estavam certos.
- Acerto: os grupos se organizam no mapa de significados da Maria.
- Conceito: embeddings.

**Orquestração ↔ Word Factori**
- Sintoma: "Cada parte do trabalho está saindo de um jeito."
- Jogada: ordenar estações de uma linha de produção (resumir, traduzir, formatar) para o bloco sair pronto no fim.
- Validação: o bloco sai pronto.
- Erro: o bloco sai com defeito, e a Maria mostra em qual estação.
- Acerto: a linha funciona do começo ao fim.
- Conceito: orquestração de agentes.

**Tokenização ↔ Bonza**
- Sintoma: "Não estou lendo palavras, estou lendo pedaços."
- Jogada: remontar uma mensagem a partir de fragmentos irregulares de palavras.
- Validação: a mensagem remontada.
- Erro: o fragmento não encaixa e volta.
- Acerto: a mensagem aparece inteira.
- Conceito: tokens.
