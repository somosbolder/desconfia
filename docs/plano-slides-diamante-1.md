# Plano dos slides — fechamento do primeiro diamante

> Plano de criação do deck de finalização do primeiro diamante do discovery ISS-26. **14 slides**, dentro do teto de 15.
>
> **Audiência:** Ana Carla (decisora de produto), time de execução, stakeholders da review.
> **Objetivo do deck:** levar o gate de 31/08 a uma decisão — quais hipóteses avançam, são reformuladas ou param. Não é relatório de pesquisa; é o material da decisão.
> **Fontes:** [personas-iss.md](./personas-iss.md), [niveis-de-uso-ia.md](./niveis-de-uso-ia.md), abas "Problem Statement", "Validação de Hipóteses" e "Registro de Entrevistas" do [plano de pesquisa](https://docs.google.com/spreadsheets/d/1MFkOowUgKIvRyEkFJnyY9c-BtAgwYpFoMXgxHOwj0Gs/edit).

## Princípio de montagem

Três blocos e um pedido. **Persona** (quem) → **problem state** (o quê) → **recorte de mercado** (onde) → **decisão** (o que precisamos da Ana). Cada slide entrega uma afirmação, não um tema. Se um slide não muda o que a audiência pensa, ele sai — o teto de 15 é folgado para este conteúdo, e a tentação vai ser encher, não cortar.

Fato e interpretação ficam visualmente separados em todos os slides de evidência. É critério de aceite do épico [#8](https://github.com/bolder42/iss/issues/8) e o time já paga esse custo na planilha; o deck não pode desfazer isso.

## Estrutura

| # | Slide | Afirmação que entrega | Fonte |
|---|---|---|---|
| 1 | Capa | Discovery ISS-26 — fechamento do primeiro diamante, 31/08/2026 | — |
| 2 | Como chegamos aqui | 8 entrevistas, 5 perfis, critério de corte explícito | Registro de Entrevistas |
| 3 | Problem statement | O problema não é acesso a IA — é traduzir capacidade genérica em aplicação confiável | Aba Problem Statement |
| 4 | Por que confiamos nele | H09 e H10 (P0) concentram o núcleo; H11 é mista e H13 contextual | Validação de Hipóteses |
| 5 | Persona 1 — Marina | Quem compra precisa provar impacto e não consegue medir | personas-iss.md |
| 6 | Persona 2 — Rafael | Quem usa quer velocidade sem perder controle de qualidade | personas-iss.md |
| 7 | A ponte B2B2C | Quem compra não é quem usa — e as duas dores se encaixam | personas-iss.md |
| 8 | Padrões transversais | O que atravessa cargo e empresa | personas-iss.md |
| 9 | Níveis de uso | A escala BCG se confirma: 87,5% nos níveis intermediários | niveis-de-uso-ia.md |
| 10 | O que trava o degrau | Frequência não prediz maturidade — mecanismo de verificação sim | niveis-de-uso-ia.md |
| 11 | Recorte de mercado | O espaço do ISS é o degrau do nível 2 para o 3 | niveis-de-uso-ia.md + relatório |
| 12 | O que a pesquisa derrubou | Duas suposições da proto-persona não se sustentaram | proto-persona-iss.md |
| 13 | Limitações | O que esta amostra não autoriza afirmar | personas-iss.md |
| 14 | Decisão | O que precisamos da Ana Carla hoje | Épico #8 |

## Detalhamento

**1. Capa.** Título, data, fase (Descobrir → Definir), quem executou. Sem conteúdo.

**2. Como chegamos aqui.** 8 entrevistas realizadas entre 13 e 20/08, cobrindo RH/T&D, TI/Segurança, gestor de área e colaboradores, em empresas de pequeno a grande porte. Declarar o critério de corte já na abertura: só vira evidência o que aparece em 2–3 entrevistas com corroboração entre perfis distintos. Isso protege todo o resto do deck — quem ouve sabe desde o início o que é fato e o que é leitura.

**3. Problem statement.** O parágrafo da aba, inteiro, sem reescrever. Ao lado: impacto MUITO ALTO, confiança ALTA (direcional). Um slide, uma frase grande. É o centro de gravidade do deck.

**4. Por que confiamos nele.** H09 e H10 com evidência e **contraevidência lado a lado** — Itaú e Vibra mostram alta adoção quando existe estrutura, então o gap não é universal. Mostrar a contraevidência aqui é o que dá credibilidade ao resto; esconder seria o erro clássico de deck de discovery.

**5. Marina.** Perfil, o job ("provar que capacitação muda comportamento, não taxa de conclusão") e a dor central: mensurar ROI é "o maior tabu organizacional" (E02). Uma citação literal, não três.

**6. Rafael.** Perfil, o job ("resolver mais rápido sem perder o controle da qualidade") e a fronteira de confiança por tarefa: sim para gerar código e entender código desconhecido, não para infraestrutura crítica (E06).

**7. A ponte B2B2C.** O slide que amarra o deck e o mais fácil de errar. Marina compra, Rafael usa, e nenhum dos dois consegue enxergar o uso real — E02 diz "eu não consigo avaliar como vocês usam no dia a dia"; E07 admite ter só percepções indiretas. A mesma cegueira dos dois lados é a articulação do modelo, não uma coincidência.

**8. Padrões transversais.** Quatro dos seis, não os seis. Sugestão: confiança é por tarefa e não geral; maturidade da empresa pesa mais que o cargo; shadow AI é quase universal e o que varia é a reação da empresa; medir impacto é o ponto cego unânime. Os dois que ficam de fora (aprendizado autodidata, gap de autopercepção) reaparecem nos slides 10 e 12.

**9. Níveis de uso.** A tabela BCG de 4 níveis e a distribuição do ISS ao lado da do mercado — 87,5% vs. mais de 85% nos intermediários, 12,5% vs. menos de 10% no nível 4. A aderência quase exata é o argumento; deixá-la visível vale mais que qualquer texto.

**10. O que trava o degrau.** E01, E02 e E05 têm uso alto e continuam no nível 2; E06 e E07 subiram. A diferença não é frequência, é mecanismo de verificação — quality gate, regra de onde não usar, permissões respeitadas. Quem tentou subir sem isso foi rejeitado pela equipe ou desistiu. É o slide mais forte do deck.

**11. Recorte de mercado.** Nem "introdução à IA", que o relatório trata como commodity perdendo diferenciação, nem colaboração semiautônoma, que menos de 10% alcançou. O espaço é o degrau do 2 para o 3. Ancorar em B2B2C: 84% das organizações não redesenharam workflows (Deloitte), e na amostra só E07 redesenhou.

**12. O que a pesquisa derrubou.** Dois itens, ditos sem rodeio. A proto-persona desenhou "Ricardo" como alguém que abandona ferramentas sem objetivo claro — nenhuma das 8 confirmou, e o único dado real mostra o oposto. E o medo de substituição não apareceu: E01 se preparou para uma entrevista de emprego com IA e saiu mais confiante. Mostrar o que caiu é o que separa discovery de justificativa.

**13. Limitações.** Amostra pequena e não estatística; dois casos AI-first puxando a distribuição para cima; E02 é entrevista interna; nenhuma métrica real de uso foi coletada — essa vem na próxima rodada, já com participantes confirmados. Slide curto, sem defensividade.

**14. Decisão.** Três perguntas fechadas para a Ana: quais hipóteses avançam, quais são reformuladas, quais param. Mais os itens que viram backlog. É o único slide com pedido explícito, e o deck existe para chegar nele.

## O que não entra

- Escala de frequência da EY (15% / 61% / 24%) — foi substituída pela escala de maturidade da BCG, que é a que discrimina o público. Manter as duas confunde.
- Personas descopadas (TI/Segurança e Gestor de Área). Se alguém perguntar, está na tabela de escopo do [personas-iss.md](./personas-iss.md).
- Qualquer proposta de solução. O problem statement é explícito: não prescreve gamificação, agente, curso, dashboard ou arquitetura. O segundo diamante começa depois do gate.
- Nomes de participantes. O deck usa os códigos E01–E08, como a planilha.
