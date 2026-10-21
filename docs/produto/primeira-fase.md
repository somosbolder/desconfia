# Primeira fase: briefing e resultado de aprendizagem

> Espelha o [briefing da Task #27](https://docs.google.com/document/d/1dgNVwZKFQ3cracwCmJlx9WkzkXxsVKlCCaiO8MiolyE/edit), de 21/09/2026. O Drive é a fonte oficial; em caso de divergência, ele prevalece até este arquivo ser atualizado. Épico: [#52](https://github.com/bolder42/desconfia/issues/52).
>
> **Nome:** o jogo se chama DesconfIA. O original no Drive ainda usa o nome ISS, e este espelho mantém o texto dele.
>
> **Status na origem:** pronto para aprovação de produto (Ana), com riscos não testados registrados.
>
> **Atualização de 25/09:** a [narrativa da Marli](../design/narrativa.md) substituiu a persona Rafael e o cenário "Quality Gate" de comunicação executiva descritos abaixo. Continuam valendo o resultado de aprendizagem, a rubrica e o escopo. O fluxo do jogador e os eventos de instrumentação desta página são do cenário antigo e serão refeitos na [#43](https://github.com/bolder42/desconfia/issues/43) e na [#35](https://github.com/bolder42/desconfia/issues/35).
>
> Este briefing é mais recente que o [PRD de escopo](./prd-escopo.md) e prevalece onde os dois divergem: **uma fase só** (não 2 ou 3), **sem login obrigatório** e **sem leaderboard** no MVP.

## Decisão

Entregar uma fase curta e roteirizada, chamada por enquanto de **"Quality Gate: revise antes de entregar"**. O jogador recebe uma solicitação de trabalho, decide o que delegar à IA, avalia uma resposta com falhas plantadas, justifica a decisão e corrige o caminho antes da entrega.

- **Persona:** Rafael, que já usa IA no trabalho mas não tem método confiável (ver [discovery](../discovery.md)).
- **Situação:** preparar uma comunicação executiva de atualização de projeto a partir de um pacote fechado de fatos, prazos e restrições.
- **Mecanismo central:** as pistas/evidências do Guardião da Cultura viram sinais de baixa confiabilidade na resposta da IA.
- **Implementação:** respostas pré-roteirizadas, sem IA gerativa ao vivo.
- **Resultado para o usuário:** reconhecer quando a resposta da IA não está pronta para virar entrega e saber o que fazer em seguida.

## Resultado de aprendizagem

Diante de uma solicitação, um pacote de fontes e uma resposta de IA, o jogador consegue delimitar a tarefa, achar as falhas relevantes, decidir se a resposta pode ser usada e justificar a decisão com evidências.

A fase é concluída com **pelo menos 80% da rubrica**, com no máximo uma nova tentativa depois do feedback:

| Dimensão | Evidência de desempenho | Peso |
|---|---|---|
| Adequação da tarefa | Classifica se a demanda é candidata a IA e o que continua humano | 20% |
| Brief da tarefa | Registra 3 de 4 elementos: objetivo, contexto/fontes, restrições, critérios de qualidade | 25% |
| Avaliação da resposta | Encontra 2 de 3 falhas plantadas, incluindo qualquer falha crítica | 35% |
| Decisão e justificativa | Escolhe aceitar, revisar ou rejeitar e cita evidência compatível | 20% |

O feedback explica o erro, mostra o sinal que dava para ter observado e permite nova tentativa. A conclusão registra o método de verificação usado, não só o acerto.

## Fluxo do jogador

| # | Etapa | Experiência | Conteúdo mínimo |
|---|---|---|---|
| 1 | Entrada | Recebe o pedido: transformar fatos de projeto em comunicação executiva curta, sem inventar | Objetivo, público, prazo e pacote de fontes visíveis |
| 2 | Delimitação | Escolhe o que pode ser delegado e monta o brief | Objetivo, público, fontes permitidas, restrições, critério de qualidade |
| 3 | Resposta da IA | Abre uma resposta plausível com três problemas | Dado inventado, prazo divergente, afirmação sem apoio no material |
| 4 | Investigação | Compara cada trecho com as fontes e coleta sinais como pistas | Trecho suspeito, fonte correspondente, tipo de falha |
| 5 | Decisão | Justifica aceitar, revisar ou rejeitar | Evidência e ação segura |
| 6 | Feedback | Vê a resposta recomendada e o porquê | Explicação pedagógica, nova tentativa |
| 7 | Conclusão | A fase registra o progresso e entrega um método reutilizável | Checklist "delegar, delimitar, verificar, decidir" |

## Escopo

**Entra:**

- Uma fase completa: introdução, desafio, decisão, feedback, nova tentativa e conclusão.
- Um cenário de trabalho, um pacote fechado de fontes e respostas roteirizadas.
- Três categorias de falha: invenção, divergência e ausência de evidência.
- Reuso de navegação, pistas, overlays, quiz/validação, feedback e progressão da Rouanet.
- Instrumentação mínima dos passos críticos (abaixo).
- Conteúdo próprio do ISS em linguagem de contexto corporativo.

**Não entra:**

- IA gerativa ao vivo, agente, plugin de navegador ou consumo de tokens.
- Entrada livre de dados reais da empresa ou de dados pessoais.
- Múltiplas fases, múltiplas profissões ou cobertura completa de letramento em IA.
- Dashboard de RH/T&D, automação de workflow, biblioteca de prompts ou fluxos.
- Login obrigatório, leaderboard e personalização avançada.
- Reescrita da engine ou mudança da arquitetura core do jogo.

## Instrumentação

| Evento | O que comprova |
|---|---|
| `phase_started` | Início da fase |
| `delegability_decided` | Decisão sobre uso de IA |
| `brief_submitted` | Brief enviado e campos preenchidos |
| `issue_flagged` | Tipo de falha e ordem de identificação |
| `justification_submitted` | Decisão e evidência selecionadas |
| `feedback_viewed` | Feedback consultado |
| `retry_started` | Nova tentativa após erro |
| `phase_completed` | Pontuação, tentativas e tempo total |

Não registrar texto livre do usuário nem informação corporativa. Só ações e resultados.

## Decisões e hipóteses

| Tipo | Registro |
|---|---|
| Decisão | Reutilizar a base técnica do Guardião da Cultura e entregar uma fase completa |
| Decisão | Priorizar o profissional que aplica IA como usuário final |
| Decisão | Conteúdo roteirizado no MVP; IA ao vivo não é necessária para validar aprendizagem |
| Recomendação | Comunicação executiva de projeto como primeiro cenário |
| Recomendação | Rubrica de 80% com uma nova tentativa após feedback |
| Hipótese | O jogador transfere o método para tarefas reais |
| Hipótese | Três tipos de falha bastam para ensinar o quality gate inicial |
| Hipótese | A camada jogável aumenta o engajamento sem esconder o objetivo pedagógico |
| Hipótese | O cenário é reconhecido como relevante por profissionais de áreas diferentes |

## Riscos

| Risco | Mitigação | Owner |
|---|---|---|
| Divertido, mas sem transferência para o trabalho | Teste antes/depois com tarefa equivalente | Produto |
| Resposta roteirizada parecer artificial | Fontes e erros plausíveis, revisados com o público-alvo | Conteúdo |
| Mecânica demais diluir a aprendizagem | Uma decisão central; cortar interações sem função pedagógica | Produto + UX |
| Jogador acertar no chute | Exigir justificativa e evidência | Produto |
| Conteúdo incorreto ensinar prática errada | Revisão por duas pessoas e versionamento do banco de casos | Conteúdo |
| Coleta excessiva de dados | Eventos sem texto livre nem conteúdo corporativo | Tecnologia |

## Pronto para seguir quando

- Ana aprovar cenário, resultado de aprendizagem, rubrica e limites de escopo.
- O fluxo/storyboard da #29 reproduzir as sete etapas acima.
- A narrativa e os feedbacks da #30 cobrirem as três falhas e a justificativa.
- O mapeamento técnico da #28 confirmar os pontos de extensão necessários.
- O backlog tiver critério de aceite para erro, feedback, nova tentativa e conclusão.
