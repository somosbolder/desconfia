# Minijogos por bloco de dor

> Proposta para a issue [#43](https://github.com/bolder42/iss/issues/43), pedida pela Ana na daily de 25/09/2026. Parte da versão de 25/09 das [Ideias de minijogos + IA](https://docs.google.com/document/d/17S9BKDBYJLl0fN2b-QXOq42IPa1N2pv71S63P1laoYc/edit), de César Nascimento. **Nada aqui está decidido.** O corte acontece na planilha de impacto e esforço de 28/09, e a decisão final é da Ana. O fluxo de cada minijogo está em [minijogos-fluxo.md](./minijogos-fluxo.md).

Todos os minijogos são construídos do zero e encaixados na esteira do jogo, conforme a daily de 25/09. Nenhum reaproveita um minijogo da Rouanet. Continuam da Rouanet o mapa, a abertura de overlays, os diálogos e o HUD de colecionáveis.

## Como ler

- **Encaixe na dor.** *Direto*: o jogador pratica o que a dor pede. *Parcial*: ensina um conceito vizinho, mas o jogador não pratica a decisão. *Fraco*: a ligação depende de explicação.
- **Esforço.** P, M ou G. É uma estimativa preliminar do Yuri para construir do zero sobre a esteira, e deve ser calibrada com o time na planilha.
- **Rubrica.** A dimensão do [resultado de aprendizagem](../produto/primeira-fase.md#resultado-de-aprendizagem) da #27 que o bloco exercita.

## Resumo

| Bloco | Minijogos | Rubrica | Situação do bloco |
|---|---|---|---|
| 1. Saber quando usar IA e quando não usar | Agentes, Skills, Guardrails | Adequação da tarefa, 20% | Fraco. Nenhum minijogo pratica a decisão |
| 2. Saber pedir | Prompt, Janela de contexto, Memória | Brief da tarefa, 25% | Forte. Prompt é o núcleo |
| 3. Detectar alucinação e informação falsa | Alucinação, RAG/grounding, Evals | Avaliação da resposta, 35%, e decisão e justificativa, 20% | O mais forte e o mais próximo do resultado de aprendizagem |
| Sem bloco | Modelo, Embedding, Orquestração, Tokenização | Nenhuma | Explicam como a IA funciona, não uma dor. Candidatos a uma segunda etapa |

## Bloco 1. Saber quando usar IA e quando não usar

| Minijogo | O que o jogador faz | Encaixe | Ponto forte | Ponto fraco | Esforço |
|---|---|---|---|---|---|
| Agentes ↔ Cookie Clicker | Faz uma tarefa à mão, investe em autômatos e corrige os erros que eles cometem de tempos em tempos | Parcial | É o mais próximo da dor: mostra delegar o que é repetitivo e que a supervisão humana continua necessária | O jogo recompensa automatizar cada vez mais. Não há momento em que o jogador decide que uma tarefa não deve ir para a IA. Uma economia incremental exige balanceamento e é difícil de testar em três semanas | G |
| Skills ↔ Othello | Ativa só as casas do tabuleiro que representam as capacidades necessárias para a tarefa | Parcial | Mostra que ativar capacidades demais custa e que ativar de menos compromete o resultado | Escolhe *como* a IA faz, não *se* a tarefa deve ir para a IA. A regra do Othello, de virar peças, compete com a regra de ativar casas, e o jogador precisa aprender as duas | M |
| Guardrails ↔ Bubble Shield | Cria barreiras para uma bolha que se move sozinha não chegar aos espinhos | Fraco | É visual e fácil de entender | Guardrail é regra de quem constrói o sistema, não decisão de quem usa. É jogo de ação em tempo real, com física e trajetória, bem diferente do resto da fase | G |

**Leitura do bloco.** Nenhum dos três pratica a dor. O jogador sai sabendo que agentes erram e precisam de supervisão, mas não treina o gesto de olhar para uma tarefa e decidir que ela deve ficar com uma pessoa. Se nenhum minijogo do bloco entrar na fase, a dimensão "adequação da tarefa" da rubrica fica sem minijogo que a exercite.

Não existe um candidato bom nesta lista, e o documento não tenta compensar isso. Cabe à Ana decidir entre, por exemplo:

- aceitar a lacuna na primeira fase e ajustar a rubrica da #27;
- incluir Agentes mesmo com encaixe parcial e esforço G;
- pedir uma ideia nova para o bloco, sabendo que o César sai em 30/09.

## Bloco 2. Saber pedir

| Minijogo | O que o jogador faz | Encaixe | Ponto forte | Ponto fraco | Esforço |
|---|---|---|---|---|---|
| Prompt ↔ ordenar blocos | Aloca quatro blocos de texto nas áreas objetivo, contexto, restrições e formato | Direto | Pratica os quatro elementos que a rubrica cobra no brief | Com quatro blocos e dificuldade fixa, pode ficar fácil. A variante em que a peça errada gera uma resposta errada da IA ensina mais, mas custa mais | P, ou M na variante com resposta |
| Janela de contexto ↔ quebra-cabeça | Monta uma imagem numa janela de poucas peças, em que as mais antigas caem quando chegam novas, e descarta as irrelevantes | Direto | Mostra que a capacidade é limitada e que guardar o que não importa expulsa o que importa | Usa slots, como o Prompt, e precisa de um visual diferente para não parecer o mesmo jogo. A regra de que a peça mais antiga cai precisa ficar clara sem texto longo | M |
| Memória ↔ jogo da memória | Forma pares e revisita os pares antigos antes que eles desbotem | Parcial | Regra conhecida e construção barata | Testa a memória do jogador. A ligação com a memória da IA depende dos pares que desbotam, que é a parte menos familiar da mecânica | P |

**Leitura do bloco.** Prompt é o minijogo com o encaixe mais direto de toda a lista. Janela de contexto completa o bloco, porque escolher o que entra no contexto é parte de pedir bem. Memória está no bloco pelo conceito, mas o jogador pratica pouco.

## Bloco 3. Detectar alucinação e informação falsa

| Minijogo | O que o jogador faz | Encaixe | Ponto forte | Ponto fraco | Esforço |
|---|---|---|---|---|---|
| Alucinação ↔ Hallucination Lab | Risca os três trechos de um texto que a IA inventou sem evidência | Direto | Pratica exatamente o gesto de desconfiar de um trecho | A descrição atual diz que os trechos "não têm nada a ver com o contexto". Isso os torna óbvios, e alucinação real é plausível. O conteúdo exige revisão cuidadosa | M |
| RAG/grounding ↔ conecte os fios | Liga cada afirmação à fonte que a sustenta e deixa soltas as que não têm fonte | Direto | As afirmações sem fonte ensinam a desconfiar do que não tem evidência, que é uma das falhas do briefing | Desenhar fios à mão é mais caro que arrastar e fica difícil em telas pequenas | M |
| Evals ↔ Tentação | Verifica quais de várias respostas cumprem os requisitos | Direto | Fecha o ciclo com a decisão de usar ou não a resposta. Pode fazer o papel do quiz final | A descrição no Drive tem uma linha. Faltam os requisitos, quantas respostas aparecem e o que conta como acerto | P |

**Leitura do bloco.** É o bloco mais completo: cobre achar a falha, conferir a fonte e decidir, que somam 55% da rubrica.

## Sem bloco

| Minijogo | Por que não entra num bloco | Observação | Esforço |
|---|---|---|---|
| Modelo ↔ jogo do equilíbrio | Explica o que é um modelo, não uma dor de quem usa | A descrição associa o peso do modelo à "quantidade de tokens no banco de dados", que não é como modelos funcionam. Do jeito que está, ensinaria um conceito errado | M a G, por causa da física |
| Embedding ↔ Connections | Explica como a IA organiza significado | Regra conhecida e barata. Bom candidato para uma segunda etapa | P |
| Orquestração ↔ Word Factori | Coordenar vários agentes é avançado para o público da primeira fase | Faz mais sentido depois de Agentes | G |
| Tokenização ↔ Bonza | Curiosidade técnica, sem efeito no trabalho do jogador | Pode virar um momento curto da narrativa em vez de um minijogo | M |

## Sugestão para a fase 1

Esta é a sugestão do Yuri para levar à planilha de 28/09. A Ana decide.

| Minijogo | Bloco | Encaixe | Esforço |
|---|---|---|---|
| **Prompt** | 2 | Direto | P |
| **Janela de contexto** | 2 | Direto | M |
| **Alucinação** | 3 | Direto | M |
| **RAG/grounding** | 3 | Direto | M |
| **Evals** | 3 | Direto | P |

**Por que estes cinco**
- São os únicos com encaixe direto na dor.
- Nenhum tem esforço G.
- Juntos, cobrem 80% da rubrica.
- Seguem a vida de um pedido à IA: pedir, dar contexto, receber a resposta, verificar e decidir. A amarração com a história da Marli está em [minijogos-fluxo.md](./minijogos-fluxo.md#como-os-cinco-sugeridos-se-amarram).

**O que a sugestão não resolve**
- **O bloco 1 fica de fora.** A dimensão "adequação da tarefa", que vale 20% da rubrica, não tem minijogo (ver [bloco 1](#bloco-1-saber-quando-usar-ia-e-quando-não-usar)).
- **Cinco é a meta, quatro é o compromisso.** Com todos os minijogos construídos do zero por duas pessoas entre 01 e 20/10, entregar menos é aceitável. Se precisar cortar, Janela de contexto sai primeiro, porque é o que mais se parece com outro minijogo, o Prompt.
- **O conteúdo pesa tanto quanto o código.** Alucinação, RAG e Evals dependem de textos plausíveis e revisados, e ainda não está definido quem os escreve depois de 30/09 (#31).

## Para decidir na reunião de 28/09

1. Os três blocos e a distribuição dos minijogos estão certos?
2. Quais minijogos entram na fase 1. A sugestão está acima.
3. O que fazer com o bloco 1.
4. Ordem dos minijogos, quiz final e colecionáveis. As sugestões estão em [minijogos-fluxo.md](./minijogos-fluxo.md#decisões-em-aberto).
