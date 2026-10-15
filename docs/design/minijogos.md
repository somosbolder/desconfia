# Minijogos

> Espelha as [Ideias de minijogos + IA](https://docs.google.com/document/d/17S9BKDBYJLl0fN2b-QXOq42IPa1N2pv71S63P1laoYc/edit) de César Nascimento, criadas em 18/09/2026 e editadas em 25/09. **Ideias candidatas, nenhuma aprovada.** O Drive prevalece.
>
> A proposta da issue [#43](https://github.com/bolder42/desconfia/issues/43) está em dois documentos: [minijogos por bloco de dor](./minijogos-blocos.md), com a sugestão do que entra na fase 1, e [fluxo mínimo dos minijogos](./minijogos-fluxo.md).

## Loop

Explorar → encontrar um objeto → jogar o minijogo → ver o resultado → receber a explicação do conceito → desbloquear um colecionável

Restrições alinhadas em 22/09: fase única, vários minijogos ativados por objetos no cenário, dificuldade mediana e sem escalonamento dentro de cada minijogo. Na daily de 25/09 ficou combinado que todos os minijogos são construídos do zero, sem reaproveitar os minijogos da Rouanet.

## Conceito ↔ mecânica

| Conceito de IA | Mecânica | Como funciona | Referência |
|---|---|---|---|
| Prompt | Ordenar blocos | Alocar quatro blocos de texto nas áreas objetivo, contexto, restrições e formato. Para dificultar, vários prompts ao mesmo tempo, ou a IA responde errado com base na peça fora do lugar. Para facilitar, o jogo impede a peça no lugar errado | [link](https://www.liveworksheets.com/worksheet/en/english-second-language-esl/900910) |
| Janela de contexto | Quebra-cabeça | A janela comporta poucas peças por vez, e as mais antigas caem quando chegam novas. Guardar peças irrelevantes impede a entrada das necessárias, e a imagem sai incompleta | [link](https://puzzculture.com/2018/12/18/jigsaw-puzzle-art-leads-to-curious-creations/) |
| Modelo | Jogo do equilíbrio | Equilibrar numa balança caixas de pesos não revelados que representam modelos diferentes. Modelos pesados são lentos de posicionar, e os leves podem cair | [link](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiWjzi3HrUoUBSXFntB_IvEFW-mP0c3IDpGfriZqx7g3lpyJtkWotVy1xCrCvRVBzb3ZD6XwvHM3PXoz_cublp3qsFVsJWCKm7ob_nJlq3MbhX9lgJX715Z0I_5uTcbgLazHLIQyY7_eaw/s1648/Screen+Shot+2021-10-24+at+1.24.43+PM.png) |
| RAG / grounding | Conecte os fios | Ligar cada afirmação à fonte que a sustenta. Algumas afirmações não têm fonte e devem ficar sem ligação | [link](https://layton.fandom.com/wiki/Puzzle:Crossed_Connections) |
| Skills | Othello | Num tabuleiro pequeno, ativar só as casas que representam as capacidades necessárias para a tarefa. Capacidades demais deixam a IA lenta e cara, de menos comprometem o resultado | [link](https://static.wikia.nocookie.net/board-games-galore/images/c/c6/Othello_%281%29.jpg/revision/latest?cb=20160719154043) |
| Agentes | Cookie Clicker | Começa fazendo a tarefa na mão, depois investe em autômatos. De tempos em tempos um autômato erra e precisa de correção manual | [link](https://cookieclicker.com) |
| Embedding | Connections | Agrupar elementos por significado em três ou quatro temas | [link](https://static0.gamerantimages.com/wordpress/wp-content/uploads/2023/12/connections-new-york-times-solution-december-22-2023-01.jpg) |
| Alucinação | Hallucination Lab | Riscar os três trechos de um texto inventados sem evidência | [link](https://hallucinationlab.app/) |
| Guardrails | Bubble Shield | Criar barreiras para uma bolha que se move sozinha não chegar aos espinhos, que representam respostas ou ações perigosas | [link](https://play.google.com/store/apps/details?id=com.app.bubbleshield.BubbleShield) |
| Memória | Jogo da memória | Formar pares com cartas mostradas por alguns segundos. Os pares antigos desbotam e precisam ser revisitados | [link](https://screens.cdn.wordwall.net/800/6ab7bbe71e6b456eb7c68e9299d4fd26_0) |
| Orquestração | Word Factori | Ordenar as estações de uma linha de produção, cada uma um agente ou ferramenta, para o bloco sair pronto no fim | [link](https://store.steampowered.com/app/2072840/Word_Factori/) |
| Tokenização | Bonza | Remontar a mensagem a partir de fragmentos irregulares de palavras | [link](https://media.pocketgamer.com/artwork/na-xxpuc/ipad5.jpg) |
| Evals | Tentação | Verificar quais respostas cumprem os requisitos | [link](https://i.ytimg.com/vi/51EWrSFXMxY/sddefault.jpg) |
