# Minijogos por bloco de dor

> Espelha o [documento do Drive](https://docs.google.com/document/d/1uEgANl3Wt_wpiOKSm9lWMywVNBhqaMWr9bEDI1ZoHs0/edit), que é a fonte oficial. O Drive prevalece.
>
> Proposta para a issue [#43](https://github.com/bolder42/desconfia/issues/43), a partir da versão de 25/09/2026 das [Ideias de minijogos + IA](https://docs.google.com/document/d/17S9BKDBYJLl0fN2b-QXOq42IPa1N2pv71S63P1laoYc/edit). Nada aqui está aprovado. O fluxo da fase e de cada minijogo está em [minijogos-fluxo.md](./minijogos-fluxo.md). O que falta decidir está em [Decisões em aberto](#decisões-em-aberto).

Todos os minijogos são construídos do zero e encaixados na esteira herdada da Rouanet: mapa, overlays, diálogos e HUD de colecionáveis.

## Legenda

- **Encaixe.** Direto: o jogador pratica o que a dor pede. Parcial: o minijogo ensina um conceito vizinho, sem praticar a decisão. Fraco: a ligação com a dor depende de explicação.
- **Esforço.** P, M ou G, uma estimativa para calibrar na planilha de impacto e esforço.
- **Rubrica.** A dimensão do [resultado de aprendizagem](../produto/primeira-fase.md#resultado-de-aprendizagem) que o bloco exercita.

## Resumo

| Bloco | Minijogos | Rubrica | Situação |
|---|---|---|---|
| 1. Saber quando usar IA e quando não usar | Agentes, Skills, Guardrails | Adequação da tarefa, 20% | Fraco. Nenhum minijogo pratica a decisão |
| 2. Saber pedir | Prompt, Janela de contexto, Memória | Brief da tarefa, 25% | Forte |
| 3. Detectar alucinação e informação falsa | Alucinação, RAG/grounding, Evals | Avaliação da resposta, 35%. Decisão e justificativa, 20% | Forte |
| Sem bloco | Modelo, Embedding, Orquestração, Tokenização | Nenhuma | Explicam como a IA funciona, não uma dor |

## Bloco 1. Saber quando usar IA e quando não usar

| Minijogo | Jogada | Encaixe | Ponto forte | Ponto fraco | Esforço |
|---|---|---|---|---|---|
| Agentes ↔ Cookie Clicker | Faz a tarefa à mão, investe em autômatos e corrige os erros deles | Parcial | Mostra delegar o que é repetitivo e que a supervisão continua necessária | Recompensa automatizar cada vez mais. Nenhum momento pede para decidir que uma tarefa fica com uma pessoa. A economia incremental exige balanceamento | G |
| Skills ↔ Othello | Ativa só as casas das capacidades que a tarefa precisa | Parcial | Mostra o custo de ativar capacidades demais ou de menos | Trata de como a IA faz a tarefa, não de se ela deve fazer. A regra do Othello compete com a regra de ativar casas | M |
| Guardrails ↔ Bubble Shield | Cria barreiras para uma bolha não chegar aos espinhos | Fraco | Visual e fácil de entender | Guardrail é regra de quem constrói o sistema, não de quem usa. Jogo de ação em tempo real, diferente do resto da fase | G |

Nenhum minijogo do bloco pratica a decisão de não usar IA.

## Bloco 2. Saber pedir

| Minijogo | Jogada | Encaixe | Ponto forte | Ponto fraco | Esforço |
|---|---|---|---|---|---|
| Prompt ↔ ordenar blocos | Aloca quatro blocos nas áreas objetivo, contexto, restrições e formato | Direto | Pratica os quatro elementos que a rubrica cobra no brief | Com quatro blocos e dificuldade fixa, pode ficar fácil. A variante em que a peça errada gera uma resposta errada ensina mais e custa mais | P. M na variante com resposta |
| Janela de contexto ↔ quebra-cabeça | Monta uma imagem numa janela de poucas peças. As mais antigas caem quando chegam novas | Direto | Mostra que o contexto tem limite e que o irrelevante expulsa o necessário | Usa slots como o Prompt e precisa de visual próprio. A regra de descarte precisa ficar clara sem texto longo | M |
| Memória ↔ jogo da memória | Forma pares e revisita os antigos antes que desbotem | Parcial | Regra conhecida, construção barata | Testa a memória do jogador. A ligação com a memória da IA depende só dos pares que desbotam | P |

## Bloco 3. Detectar alucinação e informação falsa

| Minijogo | Jogada | Encaixe | Ponto forte | Ponto fraco | Esforço |
|---|---|---|---|---|---|
| Alucinação ↔ Hallucination Lab | Risca os três trechos inventados de um texto | Direto | Pratica o gesto de desconfiar de um trecho | Na descrição atual, os trechos "não têm nada a ver com o contexto" e ficam óbvios. Alucinação real é plausível | M |
| RAG/grounding ↔ conecte os fios | Liga cada afirmação à sua fonte e deixa soltas as que não têm fonte | Direto | Ensina a desconfiar de afirmação sem evidência | Desenhar fios custa mais que arrastar e é difícil em tela pequena | M |
| Evals ↔ Tentação | Marca quais respostas cumprem os requisitos | Direto | Fecha o ciclo com a decisão de usar a resposta. Pode substituir o quiz final | A descrição no Drive não define os requisitos, o número de respostas nem o critério de acerto | P |

## Sem bloco

| Minijogo | Motivo | Observação | Esforço |
|---|---|---|---|
| Modelo ↔ jogo do equilíbrio | Explica o que é um modelo, não uma dor | A descrição associa o peso do modelo à "quantidade de tokens no banco de dados", o que está incorreto | M a G |
| Embedding ↔ Connections | Explica como a IA organiza significado | Barato. Candidato a uma segunda etapa | P |
| Orquestração ↔ Word Factori | Conceito avançado para a primeira fase | Depende de Agentes | G |
| Tokenização ↔ Bonza | Curiosidade técnica, sem efeito no trabalho | Pode virar um momento da narrativa | M |

## Sugestão para a fase 1

| Minijogo | Bloco | Encaixe | Esforço |
|---|---|---|---|
| Prompt | 2 | Direto | P |
| Janela de contexto | 2 | Direto | M |
| Alucinação | 3 | Direto | M |
| RAG/grounding | 3 | Direto | M |
| Evals | 3 | Direto | P |

- São os únicos com encaixe direto.
- Nenhum tem esforço G.
- Cobrem 80% da rubrica.
- Seguem a sequência de um pedido à IA: pedir, dar contexto, receber a resposta, verificar e decidir. Ver [minijogos-fluxo.md](./minijogos-fluxo.md#como-os-cinco-sugeridos-se-amarram).

## Decisões em aberto

Todas as decisões e lacunas de minijogos e mecânicas estão aqui. Decisões de narrativa ficam na #30, e a autoria dos textos, na #31.

| # | Decisão ou lacuna | Opções ou sugestão |
|---|---|---|
| 1 | Distribuição dos minijogos nos três blocos | Tabela de resumo acima |
| 2 | Quais minijogos entram na fase 1 | Sugestão: os cinco acima. A meta é 5 e o compromisso é 4. Se for preciso cortar, Janela de contexto sai primeiro, por ser o mais parecido com o Prompt |
| 3 | Bloco 1 sem candidato forte. Sem ele, a adequação da tarefa, que vale 20% da rubrica, fica sem minijogo | Aceitar a lacuna na fase 1. Incluir Agentes com encaixe parcial e esforço G. Pedir uma ideia nova antes de 30/09 |
| 4 | Ordem dos minijogos | O fluxo assume ordem fixa, porque a narrativa depende da sequência. Custo: exploração mais guiada |
| 5 | Quiz final | Sugestão: o Evals cumpre esse papel e o quiz sai. Custo: perde-se a revisão geral no fim |
| 6 | Colecionáveis | Sugestão: um componente consertado da Maria por minijogo, com o nome do conceito e arte simples. Custo: uma arte por minijogo |
| 7 | Pontuação e critério de sucesso | O fluxo assume tentativas livres e nenhuma pontuação no jogo. A rubrica da #27 serve só para escolher os minijogos. O critério de sucesso da #27, 80% com uma nova tentativa, precisa ser revisto. Se for preciso medir aprendizagem, a medição sai dos eventos da #35 |
| 8 | Progresso quando o jogador sai no meio da fase | Salvar os componentes consertados, como a Rouanet faz, ou recomeçar a fase |
| 9 | Plausibilidade dos trechos inventados na Alucinação | Definir se os trechos são óbvios ou plausíveis. Plausível ensina mais e exige revisão de conteúdo |
| 10 | Regras do Evals | Definir os requisitos, o número de respostas e o critério de acerto |
| 11 | Descrição incorreta de Modelo | Corrigir antes de qualquer uso, mesmo numa segunda etapa |
