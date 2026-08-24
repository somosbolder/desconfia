# Níveis de uso de IA — teste contra as entrevistas do ISS

> Testa a escala de maturidade de uso de IA do [Relatório de Discovery — IA no Trabalho](https://drive.google.com/file/d/1Q3KYc9ANstC8WgyXeMay5hfmCny4tNa4/view) (agosto/2026) contra as 8 entrevistas do discovery (E01–E08), registradas na aba "Registro de Entrevistas" do [plano de pesquisa](https://docs.google.com/spreadsheets/d/1MFkOowUgKIvRyEkFJnyY9c-BtAgwYpFoMXgxHOwj0Gs/edit).
>
> Objetivo: verificar se a escala descreve o público do ISS e se serve como recorte de mercado para o fechamento do primeiro diamante.

## A escala testada

O relatório usa a escala de maturidade da BCG (pesquisa com mais de 10.600 trabalhadores em 11 países, 2025), não uma escala de frequência:

| Nível | Modelo | Como funciona |
|---|---|---|
| 1 | Information assistance | IA como mecanismo de consulta ("explique esse assunto") |
| 2 | Task assistance | IA ajuda a executar uma tarefa ("reescreva esse e-mail") |
| 3 | Delegation | O trabalhador delega partes relevantes de um trabalho ("analise esses dados e gere três hipóteses") |
| 4 | Semiautonomous collaboration | IA participa de workflows completos enquanto o humano orienta, supervisiona e decide |

Referências do relatório: mais de 85% dos profissionais permanecem nos níveis intermediários; menos de 10% chegam ao nível 4. Diagnóstico do relatório: "grande parte do mercado ainda está presa entre os níveis 2 e 3".

## Classificação das 8 entrevistas

| Entrevista | Perfil / empresa | Nível | Base da classificação |
|---|---|---|---|
| E01 | Colaborador, Tata Consultancy (grande) | **2** | Uso muito frequente e estimulado pela empresa, mas as duas tentativas de delegar falharam: teste automatizado de API reprovado pela equipe e refatoração abandonada por alucinação. Opera de forma estável no nível 2. |
| E02 | RH/T&D, Bolder (pequena) | **2** | Uso constante e multitarefa, em paralelo. Gera primeiras versões e corrige o rumo quando percebe alucinação — assistência a tarefa, não delegação de trabalho. |
| E03 | TI/Segurança, Tempest (média) | **1–2** | Uso confirmado sem quantificação clara; trata a IA como ferramenta secundária, usada com cautela. O ponto mais baixo da amostra. |
| E04 | TI/Segurança, Itaú (grande, AI-first) | **3** | Uso frequente e cotidiano dentro de cultura institucional que incentiva o uso em todos os setores. Relatou ter usado IA cerca de 15 minutos antes da entrevista. |
| E05 | Colaborador, independente | **2** | Frequente para suporte técnico/Python; a tentativa de criar software personalizado (nível 3–4) falhou por excesso de confiança da IA em soluções incorretas e consumo excessivo de tokens. |
| E06 | Colaborador, Átomo (consultoria) | **3** | Uso diário dentro do fluxo real de trabalho, com quality gate e TDD; recusa deliberada de usar IA em mudança de infraestrutura crítica. Delegação com critério explícito. |
| E07 | Gestor de área, Vibra (grande, AI-first) | **4** | Consulta a dados que era manual em SQL virou agente de IA em linguagem natural, respeitando permissões de acesso. Observa dashboards tradicionais perdendo espaço para agentes. Único caso de workflow redesenhado. |
| E08 | RH/T&D, ALLOS (grande) | **2** | Uso operacional recorrente — transcrição, ata automática, esqueletos de treinamento — sempre com revisão manual. Assistência a tarefa. |

## Resultado

**A escala se confirma na amostra do ISS, com aderência quase exata aos números da BCG.**

| Faixa | ISS (n=8) | BCG (n>10.600) |
|---|---|---|
| Níveis 1–3 (intermediários) | 87,5% (7 de 8) | mais de 85% |
| Nível 4 (colaboração semiautônoma) | 12,5% (1 de 8) | menos de 10% |

O diagnóstico de "presos entre os níveis 2 e 3" também se sustenta: 5 das 8 entrevistas estão no nível 2, e as duas que chegaram ao 3 estão em empresas com estrutura (Itaú, AI-first) ou com método próprio (E06, quality gate e TDD).

## O achado que a escala sozinha não mostra

**Frequência de uso não prediz nível de maturidade.** E01, E02 e E05 têm uso alto ou constante e permanecem no nível 2. E06 e E07, nos níveis 3 e 4, não usam necessariamente mais — usam com outra coisa.

O que separa nível 2 de nível 3+ nesta amostra é a existência de um **mecanismo de verificação**:

- **E06 (nível 3):** quality gate e TDD, mais uma regra explícita de onde não usar IA (infraestrutura crítica).
- **E04 (nível 3):** governança institucional AI-first que define o uso permitido por setor.
- **E07 (nível 4):** processo redesenhado com permissões de acesso respeitadas pelo agente.
- **E01 e E05 (nível 2):** tentaram delegar sem nenhum mecanismo de verificação. E01 teve a automação reprovada pela equipe e abandonou a refatoração; E05 abandonou o software personalizado.

Quem tentou subir de nível sem mecanismo de verificação foi rejeitado ou desistiu. Isso não é uma leitura nova — é exatamente o que o [problem statement](https://docs.google.com/spreadsheets/d/1MFkOowUgKIvRyEkFJnyY9c-BtAgwYpFoMXgxHOwj0Gs/edit) já afirma: "quando faltam contexto, critérios de uso e formas de verificar o resultado, tentativas de aplicação podem gerar retrabalho, abandono da tarefa ou retorno ao processo manual".

A escala da BCG mede **onde** o público está. A verificação explica **por que** ele não sobe. As duas juntas formam o recorte.

## Recorte de mercado que decorre disso

O relatório aponta que 84% das organizações ainda não redesenharam funções ou workflows ao redor de IA (Deloitte, 2026). Na amostra, apenas E07 redesenhou — 1 de 8, na direção do dado.

Combinando com a segmentação do relatório (grandes empresas migrando de "adotar IA" para "extrair valor da IA"; empresas menores ainda em adoção inicial), o espaço do ISS é o **degrau do nível 2 para o 3**: nem introdução à IA, que o relatório trata como commodity em vias de perder diferenciação, nem colaboração semiautônoma, que menos de 10% do mercado alcançou.

## Limitações

- **n=8, não estatístico.** A classificação por nível é interpretativa, feita a partir da coluna "Frequência" e das situações relatadas no registro de entrevistas — não houve pergunta direta de autoclassificação na escala.
- **Nenhum participante no nível 1 puro.** O critério de recrutamento exigia uso de IA nos últimos 90 dias, o que exclui por construção a base da escala. A amostra não fala sobre não-usuários.
- **Dois casos AI-first (E04 Itaú, E07 Vibra) puxam a distribuição para cima** e são contraexemplos de mercado, não o estado típico do público-alvo — ressalva já registrada no problem statement.
- **E02 é entrevista interna (Bolder).** Vale considerar no peso dado a ela.
