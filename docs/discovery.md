# Discovery ISS-26: resumo

> Conclusões do primeiro e do segundo diamante que orientam o produto. O detalhe (entrevistas, matrizes, benchmark, ideação) vive no Drive, listado na seção [Documentos oficiais](./INDEX.md#documentos-oficiais-no-drive) do índice. As versões completas de personas, níveis de uso de IA, proto-persona e plano de slides estão no histórico do git (commit `1f3b8de`).

## Problema

Profissionais que já usam IA no trabalho não conseguem usá-la de forma confiável em tarefas reais. A fricção aparece em quatro momentos: decidir o que delegar, delimitar a tarefa com contexto suficiente, avaliar a resposta e assumir a qualidade da entrega. Sem critério nesses pontos, o uso fica superficial ou termina em retrabalho, abandono e volta ao processo manual.

Pergunta central do segundo diamante: como ajudar essas pessoas a transformar tarefas reais em aplicações de IA confiáveis, verificáveis e repetíveis, sem depender de tentativa e erro?

## Público

**Rafael**, persona primária e usuário final. Colaborador individual de 18 a 30 anos, júnior a pleno, aprendeu IA sozinho. Confia na IA por tarefa, não em geral: delega código e dúvidas pontuais, mas não validação de qualidade nem infraestrutura crítica. Quando a IA alucina, desiste ou volta ao manual. Quer resolver mais rápido sem perder controle da qualidade.

Rafael é a persona da pesquisa. Desde 25/09 ele não aparece no jogo. A protagonista é a Marli, da [narrativa](./design/narrativa.md).

Marina (RH/T&D) foi despriorizada como persona. RH continua como possível comprador, fora do MVP.

Base: 8 entrevistas (E01 a E08, agosto/2026). Rafael se apoia em 3 delas. Nenhum entrevistado tinha uso pouco frequente ou de abandono, então esse perfil não foi validado.

## Achados que afetam o produto

1. **O que separa quem avança é ter um jeito de verificar.** Na escala de maturidade da BCG, 7 de 8 entrevistados estão nos níveis 1 a 3, a maioria no 2. Frequência de uso não prediz nível. Quem chegou ao nível 3 ou 4 tinha quality gate, regra explícita de onde não usar IA ou permissões definidas. Quem tentou delegar sem isso foi reprovado ou desistiu. O DesconfIA treina esse mecanismo.
2. **Confiança é por tarefa.** Cada cenário do jogo deve representar um tipo de tarefa de trabalho, testando onde o jogador põe a linha de confiança.
3. **Autodidatismo vence curso formal.** O jogo precisa ensinar fazendo, sem aula nem textão.
4. **Shadow AI é quase universal.** O tom do DesconfIA é de absorver o uso não oficial, não de fiscalizar.
5. **Ninguém mede impacto.** Nenhuma entrevista trouxe métrica real de uso. A telemetria da fase deve registrar ações e resultados, não texto livre.

## Solução escolhida

Entre três conceitos, o time escolheu o **C02 "MentorIA em Reparo"** porque ele não depende de LLM ao vivo, agentes ou plugins. O jogador analisa respostas de IA com falhas plantadas, identifica os erros, justifica a escolha e recebe os sinais de alucinação que poderia ter notado. Em 16/09 o DesconfIA virou subproduto da Rouanet (Guardião da Cultura) e herda o codebase e as mecânicas dela.

O recorte da primeira fase está em [produto/primeira-fase.md](./produto/primeira-fase.md). As abas "Decision Gate" e "Backlog" da planilha do segundo diamante ficaram vazias; o briefing da #27 e o épico #26 ocupam esse papel.
