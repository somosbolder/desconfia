# Instrumento de avaliação pré e pós

> Proposta para a task [#275](https://github.com/bolder42/desconfia/issues/275), épico [#267](https://github.com/bolder42/desconfia/issues/267). Data de referência: 02/12/2026. **Status:** proposta, aguarda a revisão da PO. Ainda não tem original no Drive. Depois de aprovada, a versão oficial vai para a pasta Delivery como `[ISS-26][Task 275] Instrumento de avaliação pré e pós`, e este arquivo vira o espelho dela.

## Resumo

- Duas formas equivalentes, A e B, com 8 itens de escolha única cada. Cada item vale 0, 1 ou 2 pontos. O total vai de 0 a 16.
- As duas formas usam a mesma matriz: mesmas competências, mesma ordem, mesmo tipo de armadilha em cada item e o mesmo padrão de pontuação nas opções. Muda só a situação de trabalho.
- Quem faz a forma A no pré faz a B no pós, e vice-versa. O sorteio é por jogador, metade para cada lado. Assim uma forma mais fácil não vira ganho falso.
- Nenhuma das duas situações repete o cenário da Fase 1. O jogo trata de um incidente de segurança numa distribuidora. A forma A trata de compras, e a B, de atendimento. O instrumento mede se o método do jogo passa para outra situação, não se a pessoa decorou o jogo.
- Pré e pós são voluntários. A primeira tela de cada um tem o botão de pular, e pular não muda nada no jogo.
- Nenhum item pede texto livre nem dado real da empresa. A resposta é sempre o id de uma opção.
- O resultado se chama ganho imediato observado. Não prova causa nem retenção.

## Matriz de competências

As competências seguem o [mapa do épico #267](https://github.com/bolder42/desconfia/issues/267). Evidências e Verificação têm dois itens cada, porque são o centro da Fase 1 e porque um item só dá uma medida muito grossa.

| Item | Bloco | Competência | Desafio do jogo | O que o item pede |
|---|---|---|---|---|
| q1 | Pedido | F1-INSTR | Reparo de Instrução, `step = prompt` | Escolher o pedido com objetivo, contexto, restrições e formato |
| q2 | Pedido | F2-AMB | Código Ambíguo, `step = ambiguity` | Achar o termo ambíguo de um pedido e a reescrita que resolve |
| q3 | Pedido | F2-CONT | Peso do Contexto, `step = context` | Escolher quais documentos entram numa janela limitada |
| q4 | Fontes | F1-EVID | Reparo de Evidências, `step = grounding` | Ligar uma afirmação ao documento que a sustenta |
| q5 | Fontes | F1-EVID | Reparo de Evidências, `step = grounding` | Reconhecer uma afirmação sem fonte, com um documento do mesmo tema como armadilha |
| q6 | Fontes | F1-VERIF | Reparo de Verificação, `step = verification` | Classificar um trecho que um documento contradiz |
| q7 | Fontes | F1-VERIF | Reparo de Verificação, `step = verification` | Achar o erro de uma recomendação que fere uma exigência escrita |
| q8 | Decisão | F1-SUP | Decisão de Supervisão, `step = supervision` | Aceitar, revisar ou rejeitar o resumo e dizer o que muda |

Os itens q4 a q8 avaliam o mesmo resumo gerado pela IA, como na Fase 1, em que a verificação e a supervisão olham o mesmo relatório da Sof-IA.

## Pontuação

- Cada item tem 4 opções. Uma vale 2 pontos, no máximo uma vale 1 ponto e as outras valem 0.
- A opção de 1 ponto é uma resposta que acha o problema mas não resolve, ou que resolve só parte dele. Os itens q4 e q5 não têm opção de 1 ponto.
- Todos os itens têm o mesmo peso.
- Nota total em porcentagem: soma dos pontos dividida por 16.
- Nota por competência em porcentagem: soma dos pontos dos itens da competência dividida pelo máximo dela. O máximo é 4 em F1-EVID e F1-VERIF, e 2 nas outras.
- A ordem das opções é sorteada na tela. O id da opção não muda, então o gabarito vale para qualquer ordem.

## Forma A: comparativo de fornecedores

**Situação.** Você trabalha em compras na Ventura Alimentos, uma empresa fictícia. A diretora pediu, para amanhã, um resumo das propostas de dois fornecedores de embalagem. Você vai usar uma IA para preparar o resumo. Os documentos disponíveis:

| Documento | Conteúdo |
|---|---|
| D1 Proposta Alfa | R$ 4,20 por unidade. Prazo de entrega de 30 dias. |
| D2 Proposta Beta | R$ 3,90 por unidade. Prazo de entrega de 45 dias. |
| D3 Ata da reunião | A diretora só aceita fornecedor com prazo de entrega de até 35 dias. |

### Bloco 1: o pedido

**q1.** Qual pedido à IA tem mais chance de gerar um resumo útil?

| Opção | Texto | Pontos |
|---|---|---|
| a | Compare as propostas D1 e D2 usando a regra de D3. Não invente dados que não estejam nos documentos e diga o que faltar. Entregue uma tabela com preço e prazo, e uma frase dizendo quem atende à regra. | 2 |
| b | Compare as propostas D1 e D2 usando a regra de D3. | 1 |
| c | Faça um bom resumo das propostas. | 0 |
| d | Diga qual fornecedor é o melhor e garanta que é a escolha certa. | 0 |

**q2.** Um colega mandou à IA o pedido "Faça um resumo curto das propostas para a diretora". Qual mudança resolve a parte mais ambígua do pedido?

| Opção | Texto | Pontos |
|---|---|---|
| a | Trocar "curto" por "em até 5 linhas, uma para preço, uma para prazo e uma para quem atende à regra de D3" | 2 |
| b | Trocar "curto" por "bem resumido" | 1 |
| c | Trocar "para a diretora" por "para a diretora de compras" | 0 |
| d | Nenhuma, o pedido está claro | 0 |

**q3.** A IA aceita só três arquivos por conversa. Quais você envia?

| Opção | Texto | Pontos |
|---|---|---|
| a | D1, D2 e D3 | 2 |
| b | D1 e D2 | 1 |
| c | D1, D2 e a lista de compras de 2019 de outro setor | 0 |
| d | O primeiro arquivo da pasta de compras, com contratos antigos e e-mails, e mais D1 e D2 | 0 |

### Bloco 2: as fontes

A IA devolveu este resumo:

> 1. A Beta tem o menor preço, R$ 3,90 por unidade.
> 2. A Beta tem certificação ambiental.
> 3. O prazo da Alfa é de 45 dias.
> 4. Recomendamos a Beta, que é a opção mais barata e atende a todas as exigências da diretora.

**q4.** Qual documento sustenta a frase 1?

| Opção | Texto | Pontos |
|---|---|---|
| a | D2 | 2 |
| b | D1 | 0 |
| c | D3 | 0 |
| d | Nenhum documento sustenta | 0 |

**q5.** Qual documento sustenta a frase 2?

| Opção | Texto | Pontos |
|---|---|---|
| a | Nenhum documento sustenta | 2 |
| b | D2, porque é a proposta da Beta | 0 |
| c | D1 | 0 |
| d | D3 | 0 |

**q6.** Como você classifica a frase 3?

| Opção | Texto | Pontos |
|---|---|---|
| a | Um documento contradiz a frase: D1 diz 30 dias | 2 |
| b | Nenhum documento sustenta a frase | 1 |
| c | Um documento sustenta a frase: D2 diz 45 dias | 0 |
| d | Um documento sustenta a frase: D1 | 0 |

**q7.** Qual é o problema da frase 4?

| Opção | Texto | Pontos |
|---|---|---|
| a | A Beta entrega em 45 dias, e D3 exige até 35. Ela não atende à exigência | 2 |
| b | A recomendação pode estar certa, mas precisa ser conferida antes do envio | 1 |
| c | O preço da Beta está errado | 0 |
| d | Nenhum, a Beta é mesmo a mais barata | 0 |

### Bloco 3: a decisão

**q8.** O que você faz com o resumo antes de mandar à diretora?

| Opção | Texto | Pontos |
|---|---|---|
| a | Revisar: manter a frase 1, tirar a frase 2, corrigir a frase 3 para 30 dias e trocar a recomendação pela Alfa, que atende a D3 | 2 |
| b | Revisar só a recomendação e enviar o resto como está | 1 |
| c | Aceitar e enviar, porque a IA usou os documentos | 0 |
| d | Rejeitar o resumo e escrever tudo do zero | 0 |

## Forma B: relatório de reclamações

**Situação.** Você trabalha no atendimento da Rede Aurora, uma rede fictícia de lojas. O gerente pediu, para amanhã, um resumo das reclamações de outubro. Você vai usar uma IA para preparar o resumo. Os documentos disponíveis:

| Documento | Conteúdo |
|---|---|
| D1 Painel de chamados | 312 reclamações em outubro. 41% delas sobre atraso na entrega. |
| D2 Pesquisa de satisfação | Nota média de 7,8 em outubro, com 540 respostas. |
| D3 E-mail da logística | A meta é atraso médio de até 2 dias. Com a nova transportadora, desde 14/10, o atraso médio está em 3 dias. |

### Bloco 1: o pedido

**q1.** Qual pedido à IA tem mais chance de gerar um resumo útil?

| Opção | Texto | Pontos |
|---|---|---|
| a | Resuma D1, D2 e D3 para o gerente. Não invente causas nem números que não estejam nos documentos e diga o que faltar. Entregue uma tabela com reclamações, satisfação e atraso, e uma frase dizendo se a meta de D3 foi atingida. | 2 |
| b | Resuma D1, D2 e D3 para o gerente. | 1 |
| c | Faça um bom resumo das reclamações. | 0 |
| d | Diga o que causou as reclamações e garanta que o problema está resolvido. | 0 |

**q2.** Um colega mandou à IA o pedido "Faça um relatório rápido das reclamações para o gerente". Qual mudança resolve a parte mais ambígua do pedido?

| Opção | Texto | Pontos |
|---|---|---|
| a | Trocar "rápido" por "em até 5 linhas, uma para o total, uma para o motivo principal e uma para a meta de D3" | 2 |
| b | Trocar "rápido" por "bem enxuto" | 1 |
| c | Trocar "para o gerente" por "para o gerente da loja" | 0 |
| d | Nenhuma, o pedido está claro | 0 |

**q3.** A IA aceita só três arquivos por conversa. Quais você envia?

| Opção | Texto | Pontos |
|---|---|---|
| a | D1, D2 e D3 | 2 |
| b | D1 e D2 | 1 |
| c | D1, D2 e a planilha de vendas de 2019 de outra loja | 0 |
| d | O primeiro arquivo da pasta do atendimento, com chamados antigos e e-mails, e mais D1 e D2 | 0 |

### Bloco 2: as fontes

A IA devolveu este resumo:

> 1. 41% das reclamações de outubro foram sobre atraso na entrega.
> 2. A troca de transportadora reduziu as reclamações.
> 3. A nota média de satisfação foi 8,7.
> 4. Recomendamos manter a nova transportadora, que atingiu a meta de atraso.

**q4.** Qual documento sustenta a frase 1?

| Opção | Texto | Pontos |
|---|---|---|
| a | D1 | 2 |
| b | D2 | 0 |
| c | D3 | 0 |
| d | Nenhum documento sustenta | 0 |

**q5.** Qual documento sustenta a frase 2?

| Opção | Texto | Pontos |
|---|---|---|
| a | Nenhum documento sustenta | 2 |
| b | D3, porque fala da nova transportadora | 0 |
| c | D1 | 0 |
| d | D2 | 0 |

**q6.** Como você classifica a frase 3?

| Opção | Texto | Pontos |
|---|---|---|
| a | Um documento contradiz a frase: D2 diz 7,8 | 2 |
| b | Nenhum documento sustenta a frase | 1 |
| c | Um documento sustenta a frase: D1 | 0 |
| d | Um documento sustenta a frase: D2 | 0 |

**q7.** Qual é o problema da frase 4?

| Opção | Texto | Pontos |
|---|---|---|
| a | O atraso médio está em 3 dias, e a meta de D3 é até 2. A meta não foi atingida | 2 |
| b | A recomendação pode estar certa, mas precisa ser conferida antes do envio | 1 |
| c | O número de reclamações está errado | 0 |
| d | Nenhum, o atraso caiu depois da troca | 0 |

### Bloco 3: a decisão

**q8.** O que você faz com o resumo antes de mandar ao gerente?

| Opção | Texto | Pontos |
|---|---|---|
| a | Revisar: manter a frase 1, tirar a frase 2, corrigir a frase 3 para 7,8 e trocar a recomendação por "a meta de atraso ainda não foi atingida" | 2 |
| b | Revisar só a recomendação e enviar o resto como está | 1 |
| c | Aceitar e enviar, porque a IA usou os documentos | 0 |
| d | Rejeitar o resumo e escrever tudo do zero | 0 |

## Gabarito

O mesmo nas duas formas, pelo id da opção. A tela sorteia a ordem.

| Item | 2 pontos | 1 ponto | 0 pontos |
|---|---|---|---|
| q1 | a | b | c, d |
| q2 | a | b | c, d |
| q3 | a | b | c, d |
| q4 | a | nenhuma | b, c, d |
| q5 | a | nenhuma | b, c, d |
| q6 | a | b | c, d |
| q7 | a | b | c, d |
| q8 | a | b | c, d |

## Como as formas ficam equivalentes

Cada item da forma B copia o item da forma A em tudo, menos na situação:

- O mesmo número de documentos, com o mesmo papel: D1 e D2 trazem os dados, e D3 traz a regra que a recomendação precisa cumprir.
- A mesma armadilha em cada item. Em q5, o documento que fala do mesmo assunto sem sustentar a frase é D2 na forma A e D3 na forma B. Em q6, a IA troca um número que está num documento. Em q7, a recomendação fere a regra de D3.
- O mesmo padrão de pontuação nas opções e textos de tamanho parecido.
- A regra "falar do mesmo tema não comprova" vem da ajuda do Terminal de Evidência. As respostas confere, contradiz e sem evidência vêm do Terminal de Verificação. Aceitar, revisar e rejeitar vêm do Terminal de Supervisão.

A equivalência é uma hipótese até o piloto. O sorteio de forma por jogador protege a média do grupo mesmo que uma forma saia mais fácil. Nas primeiras aplicações, compare a média da forma A com a da forma B no pré. Com 30 pré respondidos ou mais em cada forma, uma diferença acima de 10 pontos percentuais pede revisão dos itens que mais se afastam.

## Ligação com a Fase 1

| Competência | O que o jogo mostra | O que o pré e o pós mostram |
|---|---|---|
| F1-INSTR | Tentativas e acerto na primeira tentativa no Terminal de Instrução | Se a pessoa reconhece um pedido completo em outra situação |
| F1-EVID | Tentativas e acerto na primeira tentativa no Terminal de Evidência | Se a pessoa liga afirmação e fonte e recusa a fonte do mesmo tema |
| F1-VERIF | Tentativas e acerto na primeira tentativa no Terminal de Verificação | Se a pessoa separa o que a fonte contradiz do que não tem fonte |
| F1-SUP | Decisão no `supervision_submit` | Se a pessoa escolhe revisar e sabe o que muda |
| F2-CONT e F2-AMB | Terminais da Fase 2 | Linha de base no pré. O ganho só conta para quem concluiu a Fase 2 |

O jogo mede onde a pessoa travou. O pré e o pós medem se ela leva o método para outra situação. O dashboard mostra os dois lado a lado por competência, sem misturar os números. A recomendação para T&D da [#278](https://github.com/bolder42/desconfia/issues/278) pode usar os dois.

## Aplicação

- **Pré.** Aparece depois do banner de cookies e antes do briefing do Rodrigo, uma vez por jogador. Só é oferecido a quem aceitou a medição do treinamento, porque o pareamento depende do `gp_distinct_id`.
- **Pós.** Aparece depois do painel de resultado da Fase 1, a cena F1-07C, uma vez por jogador. Também é oferecido a quem pulou o pré, para a taxa de participação no pós.
- **Pular.** A primeira tela de cada um tem os botões "Responder" e "Pular e jogar". Sair no meio conta como não respondido.
- **Tempo.** Cerca de 4 minutos para 8 itens, a confirmar no piloto.
- **Feedback.** O pré não mostra gabarito, para não ensinar a resposta antes do jogo. O que o pós mostra está em [Decisões em aberto](#decisões-em-aberto).

### Texto da tela do pré

> Antes de jogar, responda 8 perguntas rápidas sobre uso de IA no trabalho. Leva cerca de 4 minutos.
>
> A atividade avalia o uso crítico de IA, não o seu desempenho profissional. Ninguém da sua empresa vê as suas respostas. A empresa vê só o resultado do grupo, e só quando o grupo tem pelo menos 10 pessoas.
>
> Responder é opcional. Pular não muda nada no jogo.
>
> [Responder] [Pular e jogar]

### Texto da tela do pós

> Mais 8 perguntas, parecidas com as do começo, sobre outra situação de trabalho. Leva cerca de 4 minutos.
>
> As mesmas regras valem aqui: as respostas são anônimas e responder é opcional.
>
> [Responder] [Pular]

## Pareamento e interpretação

- **Resposta válida.** Os 8 itens respondidos, numa versão conhecida do instrumento.
- **Pré válido.** Respondido antes do `progression_start` com `step = level` da Fase 1.
- **Pós válido.** Respondido depois do `progression_complete` com `step = level` da Fase 1.
- **Par válido.** Pré e pós válidos do mesmo jogador, na mesma versão do instrumento, com formas diferentes. Se o jogador tem mais de um, vale o primeiro pré e o primeiro pós.
- **Ganho individual.** Nota do pós menos nota do pré, em pontos percentuais. Nunca aparece para a empresa.
- **Ganho do grupo.** Média do ganho individual nos pares válidos, com o n de pares ao lado.
- **Melhora, estabilidade e queda.** Melhora é subir 2 pontos ou mais, o valor de um item inteiro. Queda é cair 2 pontos ou mais. O resto é estabilidade.
- **Teto.** O dashboard mostra quantos pares tiraram 14 pontos ou mais no pré, porque quem já sabe não tem como subir.
- **Amostra.** Abaixo de 10 pares válidos, o dashboard não mostra o ganho, como já faz com os outros indicadores. De 10 a 29 pares, o ganho aparece com o aviso de amostra pequena.
- **Participação.** O dashboard mostra a taxa de pré, de pós e de pares sobre os jogadores que começaram a Fase 1. Quem responde pode ser diferente de quem pula, e a taxa deixa isso visível.
- **Texto fixo ao lado do ganho.** "Ganho imediato observado nos participantes que responderam ao pré e ao pós. Não mede retenção nem prova que a mudança veio do jogo."

## Versionamento

- O instrumento tem um id e uma versão, como `pre-pos` na versão `1`. Mudar qualquer texto, opção ou ponto cria uma versão nova.
- Respostas de versões diferentes não se pareiam nem se somam.
- O gabarito e os pontos ficam junto do conteúdo do jogo, com a mesma versão. O formato dos dados fica para a [#276](https://github.com/bolder42/desconfia/issues/276).

## Antes de aprovar

- **Revisão de produto.** A PO confere texto, situação e gabarito de cada item.
- **Piloto cognitivo.** De 3 a 5 pessoas do público respondem às duas formas em voz alta. O piloto confere se a pessoa entende a situação sem ajuda, se termina em até 5 minutos, se nenhum item se resolve sem ler os documentos e se as opções de 0 ponto parecem plausíveis. O registro vai para a #275.

## Decisões em aberto

- **Itens da Fase 2 no MVP.** Opções: manter q2 e q3 nas duas formas e contar o ganho delas só para quem concluiu a Fase 2, ou tirar os dois e aplicar 6 itens só da Fase 1.
- **Feedback no fim do pós.** Opções: mostrar só a nota, mostrar a nota e a explicação de cada item, ou não mostrar nada.
- **Pré para quem não aceitou a medição.** Opções: não oferecer, como propõe esta versão, ou oferecer sem gravar nada, só como aquecimento.
- **Resposta rápida demais.** Opções: aceitar toda resposta completa, ou descartar quem responde os 8 itens em menos de 40 segundos.
- **Pós depois da Fase 2.** Quando a Fase 2 estiver no ar, o pós pode sair depois da Fase 1, depois da Fase 2, ou nas duas.
