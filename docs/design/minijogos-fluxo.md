# Fluxo mínimo dos minijogos

> Proposta para a issue [#43](https://github.com/bolder42/iss/issues/43). Nada aqui está aprovado. A classificação por bloco de dor e as decisões pendentes estão em [minijogos-blocos.md](./minijogos-blocos.md). A narrativa segue a [proposta da #30](./narrativa.md): Marli entra numa representação do funcionamento da Maria, a IA que ela usa, para corrigir os bugs.

## Loop comum

1. **Objeto.** A Marli encontra no mapa um componente da Maria com defeito.
2. **Sintoma.** A Maria descreve o que sai errado, sem dizer a causa.
3. **Jogada.** O minijogo abre em overlay.
4. **Validação.** A jogada é conferida contra uma resposta roteirizada.
5. **Feedback.** No erro, o jogo diz o que está errado sem entregar a resposta, e a Marli tenta de novo. No acerto, a Maria mostra o efeito do conserto.
6. **Conceito.** Um cartão curto explica o conceito e dá o nome técnico.
7. **Colecionável.** A Marli recebe o componente consertado e volta ao mapa.

Regras que valem para todos: dificuldade mediana e fixa, conteúdo roteirizado sem IA ao vivo, e o erro não bloqueia a fase.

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

Se um minijogo do bloco 1 entrar na fase, o lugar dele é antes do Prompt, quando a Marli decide se vale pedir aquilo à IA.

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
- Acerto: a versão aprovada é entregue, e a fase termina.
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
