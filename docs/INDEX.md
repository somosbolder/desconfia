# Documentação do DesconfIA

O DesconfIA é um jogo que treina profissionais a verificar respostas de IA antes de usá-las no trabalho. É um subproduto da Rouanet (Guardião da Cultura) e herda o codebase e as mecânicas dela.

**Agora:** primeira fase jogável e demonstrável até 20/10/2026, com review de produto em 21/10. Milestone [Primeira fase jogável](https://github.com/bolder42/desconfia/milestone/1). Épicos: conceito e escopo em [#52](https://github.com/bolder42/desconfia/issues/52), minijogos e conteúdo em [#53](https://github.com/bolder42/desconfia/issues/53), base técnica em [#54](https://github.com/bolder42/desconfia/issues/54), testes e entrega em [#55](https://github.com/bolder42/desconfia/issues/55).

Este índice é a entrada de toda a documentação. A documentação oficial fica no Google Drive. O repositório é um espelho, com foco no código e no que afeta o DesconfIA como produto. Quando os dois divergem, o Drive prevalece. Ver [Documentação](./CONTRIBUTING.md#documentação) no CONTRIBUTING.

## Por onde começar

1. Mini-GDD da Fase 1 V1 e PRD da Fase 1 v1.1, no Drive da equipe: a definição mais recente do que construir, com cenas, falas, reparos, pontuação e critérios de aceite. O Mini-GDD V1 segue o roteiro de 09/11 e traz o [storyboard](./design/storyboard-fase-1.md). O PRD v1.1 é anterior ao roteiro. Ainda em aprovação, ver [Em aberto](#em-aberto).
2. [Primeira fase](./produto/primeira-fase.md): o briefing anterior ao PRD. Rubrica e resultado de aprendizagem.
3. [Mapeamento de componentes](./tecnico/mapeamento-componentes.md): o que reaproveitar, adaptar ou substituir no codebase da Rouanet.
4. [Minijogos por bloco de dor](./design/minijogos-blocos.md), [fluxo mínimo dos minijogos](./design/minijogos-fluxo.md) e [narrativa](./design/narrativa.md): a proposta de minijogos da #43 e a história da #30, ainda em aprovação.
5. [CONTRIBUTING](./CONTRIBUTING.md): branches, commits, PRs e issues.

## Documentos no repositório

| Arquivo | Responde | Fonte oficial |
|---|---|---|
| **Produto** | | |
| [produto/primeira-fase.md](./produto/primeira-fase.md) | O que entra na primeira fase e como medir se o jogador aprendeu | Briefing Task #27 (espelho) |
| [produto/prd-escopo.md](./produto/prd-escopo.md) | Conceito, objetivos, mecânicas da Rouanet que servem ao DesconfIA, escopo do MVP | PRD de Escopo (resumo) |
| **Design** | | |
| [design/minijogos.md](./design/minijogos.md) | Loop de exploração e 13 pares conceito ↔ minijogo | Ideias de minijogos (espelho) |
| [design/minijogos-blocos.md](./design/minijogos-blocos.md) | Os 13 minijogos por bloco de dor, pontos fortes e fracos, e a sugestão para a fase 1 | Task 43, espelho |
| [design/minijogos-fluxo.md](./design/minijogos-fluxo.md) | Fluxo da fase de ponta a ponta, fluxo mínimo de cada minijogo e como os sugeridos se amarram na história | Task 43, espelho |
| [design/narrativa.md](./design/narrativa.md) | Premissa, personagens e conflito | Proposta de narrativa (espelho) |
| [design/storyboard-fase-1.md](./design/storyboard-fase-1.md) | Sequência de cenas da Fase 1, do escritório à passagem para a Fase 2, com o status de cada cena | Mini-GDD da Fase 1 V1, seção Storyboard, espelho |
| **Técnico** | | |
| [tecnico/arquitetura.md](./tecnico/arquitetura.md) | Estrutura do monorepo, fronteiras entre Phaser e React, runner do CI, o que a importação traz | Repositório (#3) |
| [tecnico/stack.md](./tecnico/stack.md) | Stack do DesconfIA, com as versões reais da base herdada | Repositório (#2) |
| [tecnico/ambiente-local.md](./tecnico/ambiente-local.md) | Como subir o jogo, o back e o banco na máquina local, os testes no navegador e as verificações do CI | Repositório (#449) |
| [tecnico/deploy.md](./tecnico/deploy.md) | Como as imagens chegam à homologação e à produção, logs, login com Google, e-mail e liberação de instituições | Repositório (#449) |
| [tecnico/mapeamento-componentes.md](./tecnico/mapeamento-componentes.md) | Inventário Rouanet → DesconfIA, pontos de extensão, riscos de acoplamento, sequência técnica | Task #28 (espelho) |
| [tecnico/reuso-rouanet-modulos.md](./tecnico/reuso-rouanet-modulos.md) | Stack e módulos reaproveitáveis quase 1:1 | Rouanet, módulos reutilizáveis (espelho) |
| [tecnico/esquema-dashboard-institucional.md](./tecnico/esquema-dashboard-institucional.md) | O que volta do Guardião para o dashboard institucional, o fluxo de ponta a ponta e o esquema da v1 | Repositório (#268) |
| [tecnico/dicionario-de-dados.md](./tecnico/dicionario-de-dados.md) | Tabelas do Postgres do back, colunas, origem de cada valor e retenção proposta | Repositório (#270) |
| [tecnico/backup-postgres.md](./tecnico/backup-postgres.md) | Backup e restauração do Postgres de homologação e produção, com o teste feito com dados fictícios | Repositório (#311) |
| [tecnico/indicadores-do-dashboard.md](./tecnico/indicadores-do-dashboard.md) | Rota de indicadores do dashboard, filtros e o denominador de cada métrica | Repositório (#274) |
| [tecnico/recomendacoes-de-capacitacao.md](./tecnico/recomendacoes-de-capacitacao.md) | Regras, limiares e textos das recomendações de capacitação por competência | Repositório (#278) |
| [tecnico/runner-self-hosted.md](./tecnico/runner-self-hosted.md) | Por que o CI saiu dos runners do GitHub para a VPS da Contabo e por que voltou, em uma página | Repositório |
| **Contexto** | | |
| [discovery.md](./discovery.md) | Problema, persona Rafael, achados e conceito escolhido, em uma página | Planilhas do 1º e 2º diamante (resumo) |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Como trabalhar no repositório | Repositório |
| [VERSIONING.md](./VERSIONING.md) | Números de versão, quando lançar, como publicar em produção, hotfix e rollback | Repositório |
| [CHANGELOG.md](./CHANGELOG.md) | O que mudou em cada release | Repositório |

## Em aberto

Decisões que ainda mudam o que vai ser construído:

- **Aprovação do Mini-GDD V1 e do PRD v1.1 da Fase 1** pela gestão de produto. O Mini-GDD V1 substitui o v0.2 e traz sete decisões em aberto. Ver [#282](https://github.com/bolder42/desconfia/issues/282).
- **Quais minijogos entram.** A #43 sugere 5 minijogos em 3 blocos de dor. O PRD propõe 3 reparos em sequência, Prompt, Evidências e Verificação, seguidos da supervisão humana. Ver [decisões em aberto](./design/minijogos-blocos.md#decisões-em-aberto) e #43.
- **Formato do mapa.** O [PRD de Escopo](./produto/prd-escopo.md#gate-decisório-pendente) deixava tile ou top-down em aberto. O PRD da Fase 1 propõe plataforma vertical por andares, sem vidas nem cronômetro.
- **Métricas de sucesso.** O PRD da Fase 1 propõe pontuação mínima de 80 de 100 e fluxo concluído como visitante. O produto como um todo ainda não tem métricas.

## Documentos oficiais no Drive

Tudo fica na pasta [ISS-26] Projeto, no Drive da equipe. A coluna "No repo" diz se o conteúdo já está aqui. "Só no Drive" quer dizer que o repositório não reproduz o documento; consulte o original.

### Discovery / 1º e 2º diamante

| Documento | No repo |
|---|---|
| PRD de Escopo | Resumido em [prd-escopo.md](./produto/prd-escopo.md) |
| Rouanet, módulos reutilizáveis | Espelhado em [reuso-rouanet-modulos.md](./tecnico/reuso-rouanet-modulos.md) |
| Proposta de narrativa | Espelhado em [narrativa.md](./design/narrativa.md) |
| Ideias de minijogos + IA | Espelhado em [minijogos.md](./design/minijogos.md) |
| Primeiro diamante, plano de pesquisa: Matriz CSD, hipóteses H01 a H15, roteiro e registro das entrevistas | Resumido em [discovery.md](./discovery.md) |
| Segundo diamante, soluções e validação: HMWs, oportunidades, benchmark, ideias, Concept Cards, hipóteses e priorização | Resumido em [discovery.md](./discovery.md) |

### Discovery / Personas

| Documento | No repo |
|---|---|
| Personas consolidadas: Marina e Rafael, com JTBD e limitações da amostra | Resumido em [discovery.md](./discovery.md) |
| Relatório de personas (slides) | Só no Drive |
| Proto-personas (.docx), estado anterior às entrevistas | Só no Drive, superado |

### Discovery / Referências

| Documento | No repo |
|---|---|
| Relatório Discovery IA no Trabalho 2026 (.docx), fonte da escala de maturidade da BCG | Achado principal em [discovery.md](./discovery.md) |
| Desk research sobre consumo de IA e tamanho de mercado | Só no Drive |
| Benchmark ISS: Iro AI e Brilliant | Só no Drive |
| Referências para o documento de visão de produto (.pdf) | Só no Drive |
| Entrevistas e Brainstorming (pastas) | Só no Drive |

### Delivery

As entregas de task ficam na subpasta [ISS-26] Documentação das tasks. As definições de produto da Fase 1 ficam na subpasta [ISS-26][MVP].

| Documento | No repo |
|---|---|
| PRD da Fase 1, Arquivo Interno, v1.1 (.docx): requisitos, critérios de aceite, estado da sessão, eventos e ordem das fontes de verdade | Só no Drive, em aprovação |
| Mini GDD da Fase 1, v0.2 (.docx, 28/09): narrativa, fluxo, pontuação e Definition of Done da fase | Só no Drive, substituído pelo Mini-GDD V1 |
| Board Fase 1 - ISS GAME, no Miro: fluxo vertical, desbloqueios e colecionáveis. O protótipo de mecânica no Lovable está linkado no PRD | Só no Miro |
| Task 27: briefing da primeira fase e resultado de aprendizagem | Espelhado em [primeira-fase.md](./produto/primeira-fase.md) |
| Task 28: mapeamento de componentes e assets reutilizáveis | Espelhado em [mapeamento-componentes.md](./tecnico/mapeamento-componentes.md) |
| Task 43: minijogos por bloco de dor | Espelhado em [minijogos-blocos.md](./design/minijogos-blocos.md) |
| Task 43: fluxo da fase e dos minijogos | Espelhado em [minijogos-fluxo.md](./design/minijogos-fluxo.md) |

### [ISS-26] V1

| Documento | No repo |
|---|---|
| Mini-GDD da Fase 1, V1, .docx de 11/11: storyboard, falas por cena, reparos, pontuação e decisões em aberto da Fase 1 | Storyboard espelhado em [storyboard-fase-1.md](./design/storyboard-fase-1.md) |

### Planejamento, kick-off e cerimônias

Registro de gestão do projeto. Nada disso está reproduzido no repositório.

| Documento | Pasta |
|---|---|
| Documento de visão de produto (.docx, 03/08, anterior ao discovery) e Roadmap v1 (.xlsm) | Planejamentos / Produto |
| Decks de kick-off e reaproveitamento de dados da Rouanet | Kick-off |
| Problem Statement e plannings semanais (.pptx) | Cerimônias / Planning |
| Apresentação executiva (.pptx) | Apresentação executiva |
| Gravação do site 42 Labs | Marketing e divulgação |

### Fora da pasta do projeto

| Documento | Por que importa |
|---|---|
| [Labs Rouanet] GDD Full (slides) | Core loop, progressão, pistas e quiz de origem da Rouanet |
| Transcrição da reunião de 16/09/2026 e da daily de 16/09 | Decisão de tornar o DesconfIA subproduto da Rouanet |
| Anotações da daily de 28/09 | Demonstração do protótipo no Lovable com os 3 reparos e a supervisão final |
| [Bolder] To-dos pré-férias | Responsabilidades e entregas do épico #26 |

## Como manter

- **Entra no repositório o que afeta o produto ou o código:** escopo, fluxo, mecânicas, arquitetura, telemetria. Motivação e pesquisa entram só como resumo em [discovery.md](./discovery.md).
- **Espelho de documento do Drive** começa com um bloco `>` que traz o nome do original no Drive, a data de referência e a frase "o Drive prevalece". Se o original mudar, atualize o espelho no mesmo PR que usar a mudança.
- **Documento novo no Drive:** adicione uma linha na tabela da pasta certa em [Documentos oficiais no Drive](#documentos-oficiais-no-drive), mesmo que ele não seja espelhado.
- **Decisão tomada:** tire o item de [Em aberto](#em-aberto) e registre a decisão no documento que ela afeta.
