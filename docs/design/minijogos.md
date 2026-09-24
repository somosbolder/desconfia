# Minijogos

> Espelha as [Ideias de minijogos + IA](https://docs.google.com/document/d/17S9BKDBYJLl0fN2b-QXOq42IPa1N2pv71S63P1laoYc/edit) de César Nascimento (18/09/2026, editada em 23/09). **Ideias candidatas, nenhuma aprovada.** A escolha de quais entram na fase 1 e o fluxo de execução de cada uma estão na issue [#43](https://github.com/bolder42/iss/issues/43). O Drive prevalece.

## Loop

Explorar → encontrar um objeto → jogar o minijogo → ver o resultado → receber a explicação do conceito → desbloquear um colecionável

Restrições alinhadas em 22/09 (registradas na #43): fase única, vários minijogos ativados por objetos no cenário, dificuldade mediana e sem escalonamento dentro de cada minijogo.

## Conceito ↔ mecânica

| Conceito de IA | Mecânica | Como funciona | Referência |
|---|---|---|---|
| Prompt | Ordenar blocos | Encaixar blocos de texto nas áreas objetivo, contexto, restrições e formato. Mais difícil: vários prompts ao mesmo tempo | [link](https://www.liveworksheets.com/worksheet/en/english-second-language-esl/900910) |
| Janela de contexto | Quebra-cabeça | Poucas peças ativas por vez; montar a imagem e descartar as peças que não pertencem a ela | [link](https://puzzculture.com/2018/12/18/jigsaw-puzzle-art-leads-to-curious-creations/) |
| Modelo | Balança | Equilibrar caixas de peso não declarado | [link](https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiWjzi3HrUoUBSXFntB_IvEFW-mP0c3IDpGfriZqx7g3lpyJtkWotVy1xCrCvRVBzb3ZD6XwvHM3PXoz_cublp3qsFVsJWCKm7ob_nJlq3MbhX9lgJX715Z0I_5uTcbgLazHLIQyY7_eaw/s1648/Screen+Shot+2021-10-24+at+1.24.43+PM.png) |
| RAG / grounding | Conecte os fios | Ligar cada afirmação à fonte que a sustenta | [link](https://layton.fandom.com/wiki/Puzzle:Crossed_Connections) |
| Skills | Othello | Ativar só as casas (capacidades) necessárias para a tarefa | [link](https://static.wikia.nocookie.net/board-games-galore/images/c/c6/Othello_%281%29.jpg/revision/latest?cb=20160719154043) |
| Agentes | Cookie Clicker | Começa fazendo a tarefa na mão, depois investe em autômatos que fazem por ele | [link](https://cookieclicker.com) |
| Embedding | Connections | Agrupar elementos por campo semântico | [link](https://static0.gamerantimages.com/wordpress/wp-content/uploads/2023/12/connections-new-york-times-solution-december-22-2023-01.jpg) |
| Alucinação | Hallucination Lab | Riscar os trechos da resposta inventados sem evidência | [link](https://hallucinationlab.app/) |
| Guardrails | Bubble Shield | Proteger uma bolha que se move sozinha criando barreiras (ou, mais simples, afastando com um leque) | [link](https://play.google.com/store/apps/details?id=com.app.bubbleshield.BubbleShield) |
| Memória | Jogo da memória | Memorizar cartas mostradas por n segundos e formar pares | [link](https://screens.cdn.wordwall.net/800/6ab7bbe71e6b456eb7c68e9299d4fd26_0) |
| Orquestração | Word Factori | Montar uma linha de produção que automatiza um processo | [link](https://store.steampowered.com/app/2072840/Word_Factori/) |
| Tokenização | Bonza | Remontar a mensagem a partir de fragmentos de palavras | [link](https://media.pocketgamer.com/artwork/na-xxpuc/ipad5.jpg) |
| Evals | Tentação | Verificar quais respostas cumprem os requisitos | [link](https://i.ytimg.com/vi/51EWrSFXMxY/sddefault.jpg) |

Alucinação, RAG/grounding e Evals são os que mais se aproximam das três falhas do [briefing da primeira fase](../produto/primeira-fase.md): invenção, divergência e falta de evidência.
