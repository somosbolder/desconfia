# Documentação do DesconfIA

O DesconfIA é um jogo que treina profissionais a verificar respostas de IA antes de usá-las no trabalho. É um subproduto da Rouanet (Guardião da Cultura) e herda o codebase e as mecânicas dela.

**Agora:** primeira fase jogável e demonstrável até 20/10/2026, com review da Ana em 21/10. Milestone [Primeira fase jogável](https://github.com/bolder42/desconfia/milestone/1). Épicos: conceito e escopo em [#52](https://github.com/bolder42/desconfia/issues/52), minijogos e conteúdo em [#53](https://github.com/bolder42/desconfia/issues/53), base técnica em [#54](https://github.com/bolder42/desconfia/issues/54), testes e entrega em [#55](https://github.com/bolder42/desconfia/issues/55).

Este índice é a entrada de toda a documentação. A documentação oficial fica no Google Drive. O repositório é um espelho, com foco no código e no que afeta o DesconfIA como produto. Quando os dois divergem, o Drive prevalece. Ver [Documentação](./CONTRIBUTING.md#documentação) no CONTRIBUTING.

## Por onde começar

1. [Mini-GDD da Fase 1 V1](https://drive.google.com/file/d/1SLMiYhJ2GEIHOkPO_k8jT2XHy3A-qyot/view) e [PRD da Fase 1 v1.1](https://drive.google.com/file/d/1-CGsdiTooBYGvZkO_R7siLUIQMm_1XWl/view), no Drive: a definição mais recente do que construir, com cenas, falas, reparos, pontuação e critérios de aceite. O Mini-GDD V1 segue o roteiro de 09/11 e traz o [storyboard](./design/storyboard-fase-1.md). O PRD v1.1 é anterior ao roteiro. Ainda em aprovação, ver [Em aberto](#em-aberto).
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
| [tecnico/matriz-de-assets.md](./tecnico/matriz-de-assets.md) | Autor, fonte, licença, veredito, crédito e evidência de cada arquivo de `front/public/` | Repositório (#444) |
| [tecnico/recomendacoes-de-capacitacao.md](./tecnico/recomendacoes-de-capacitacao.md) | Regras, limiares e textos das recomendações de capacitação por competência | Repositório (#278) |
| [tecnico/runner-self-hosted.md](./tecnico/runner-self-hosted.md) | Por que o CI saiu dos runners do GitHub para a VPS da Contabo e por que voltou, em uma página | Repositório |
| **Contexto** | | |
| [discovery.md](./discovery.md) | Problema, persona Rafael, achados e conceito escolhido, em uma página | Planilhas do 1º e 2º diamante (resumo) |
| [CONTRIBUTING.md](./CONTRIBUTING.md) | Como trabalhar no repositório | Repositório |
| [VERSIONING.md](./VERSIONING.md) | Números de versão, quando lançar, como publicar em produção, hotfix e rollback | Repositório |
| [CHANGELOG.md](./CHANGELOG.md) | O que mudou em cada release | Repositório |

## Em aberto

Decisões que ainda mudam o que vai ser construído:

- **Aprovação do Mini-GDD V1 e do PRD v1.1 da Fase 1** pela Ana. O Mini-GDD V1 substitui o v0.2 e traz sete decisões em aberto. Ver [#282](https://github.com/bolder42/desconfia/issues/282).
- **Quais minijogos entram.** A #43 sugere 5 minijogos em 3 blocos de dor. O PRD propõe 3 reparos em sequência, Prompt, Evidências e Verificação, seguidos da supervisão humana. Ver [decisões em aberto](./design/minijogos-blocos.md#decisões-em-aberto) e #43.
- **Formato do mapa.** O [PRD de Escopo](./produto/prd-escopo.md#gate-decisório--ana-pendente) deixava tile ou top-down em aberto. O PRD da Fase 1 propõe plataforma vertical por andares, sem vidas nem cronômetro.
- **Métricas de sucesso.** O PRD da Fase 1 propõe pontuação mínima de 80 de 100 e fluxo concluído como visitante. O produto como um todo ainda não tem métricas.

## Documentos oficiais no Drive

Tudo sob [[ISS-26] Projeto](https://drive.google.com/drive/folders/13850f5pNERkl7qYHxY5s2c-GEnI-_vfz). A coluna "No repo" diz se o conteúdo já está aqui. "Só no Drive" quer dizer que o repositório não reproduz o documento; consulte o original.

### [Discovery / 1º e 2º diamante](https://drive.google.com/drive/folders/1hqpM4_D089PQze1cJJzBBOpyrYFRU9l0)

| Documento | No repo |
|---|---|
| [PRD de Escopo](https://docs.google.com/document/d/1Oo1ra9ygFbXNCWvoARZbzH_kpbMOqpdA-4q6U5-iQN4/edit) | Resumido em [prd-escopo.md](./produto/prd-escopo.md) |
| [Rouanet, módulos reutilizáveis](https://docs.google.com/document/d/1Ta6LxWoc7RvMVokE0KamhjOyhLYz4iPUgrzxhAz_bkw/edit) | Espelhado em [reuso-rouanet-modulos.md](./tecnico/reuso-rouanet-modulos.md) |
| [Proposta de narrativa](https://docs.google.com/document/d/1iNjWajZghX2Inf3HCUxIGoF7b2SWgwpVnJb4OV9-JMY/edit) | Espelhado em [narrativa.md](./design/narrativa.md) |
| [Ideias de minijogos + IA](https://docs.google.com/document/d/17S9BKDBYJLl0fN2b-QXOq42IPa1N2pv71S63P1laoYc/edit) | Espelhado em [minijogos.md](./design/minijogos.md) |
| [Primeiro diamante, plano de pesquisa](https://docs.google.com/spreadsheets/d/1MFkOowUgKIvRyEkFJnyY9c-BtAgwYpFoMXgxHOwj0Gs/edit): Matriz CSD, hipóteses H01 a H15, roteiro e registro das entrevistas | Resumido em [discovery.md](./discovery.md) |
| [Segundo diamante, soluções e validação](https://docs.google.com/spreadsheets/d/1w1eKi8lXiz5lQVr4u78JKmdTfNmZvZC3fOCMl6xVjQU/edit): HMWs, oportunidades, benchmark, ideias, Concept Cards, hipóteses e priorização | Resumido em [discovery.md](./discovery.md) |

### [Discovery / Personas](https://drive.google.com/drive/folders/121NpZ5PwWxG8jx1gW4B9xbl8D0nj3Xn3)

| Documento | No repo |
|---|---|
| [Personas consolidadas](https://docs.google.com/document/d/1MkuMgqIXabRCrZ8HcFSoUGOZEEfW25TevHfOcFiw7Hk/edit): Marina e Rafael, com JTBD e limitações da amostra | Resumido em [discovery.md](./discovery.md) |
| [Relatório de personas](https://docs.google.com/presentation/d/1PFXHXkrywE1CMb9OgLdEbcwiVfrWluHF49yyDzIWsbg/edit) (slides) | Só no Drive |
| [Proto-personas](https://drive.google.com/file/d/1U6kmZhxlafo-3MGw1LRn8p14hEwGwZE0/view) (.docx), estado anterior às entrevistas | Só no Drive, superado |

### [Discovery / Referências](https://drive.google.com/drive/folders/1zMF4pI7rOfwIsmJo3hE42FgD3dtnyZbf)

| Documento | No repo |
|---|---|
| [Relatório Discovery IA no Trabalho 2026](https://drive.google.com/file/d/1Q3KYc9ANstC8WgyXeMay5hfmCny4tNa4/view) (.docx), fonte da escala de maturidade da BCG | Achado principal em [discovery.md](./discovery.md) |
| [Desk research sobre consumo de IA e tamanho de mercado](https://docs.google.com/document/d/1pslZ1lx9IKwvqfcZvXF93UEd7cy-RpnvzUUq-wAKAaM/edit) | Só no Drive |
| [Benchmark ISS: Iro AI e Brilliant](https://docs.google.com/document/d/1IE7pmyHAyqhZzqvMMqCF3TlL0ekZJX74Or4XVZqYOxM/edit) | Só no Drive |
| [Referências para o documento de visão de produto](https://drive.google.com/file/d/1-M7pxsUI4HsqiNs9nZ3PDZMUl_P2bMmC/view) (.pdf) | Só no Drive |
| [Entrevistas](https://drive.google.com/drive/folders/1YCFzsxDE7zvxY3isGdvoEyaiiQ4DgFs6) e [Brainstorming](https://drive.google.com/drive/folders/1BIbREUDeiiQiW5IORcdXpNYCTonubJFn) (pastas) | Só no Drive |

### [Delivery](https://drive.google.com/drive/folders/1PRe8z-RhJxhFkFgvGJfL6I2mENRPJxMV)

As entregas de task ficam na subpasta [[ISS-26] Documentação das tasks](https://drive.google.com/drive/folders/1KH5-LQHWGwxnBNatClATs3jXnpuixei9). As definições de produto da Fase 1 ficam na subpasta [[ISS-26][MVP]](https://drive.google.com/drive/folders/1sVl8roqTqaUBeQJnfdGBNhRI5TdltoPq).

| Documento | No repo |
|---|---|
| [PRD da Fase 1, Arquivo Interno, v1.1](https://drive.google.com/file/d/1-CGsdiTooBYGvZkO_R7siLUIQMm_1XWl/view) (.docx): requisitos, critérios de aceite, estado da sessão, eventos e ordem das fontes de verdade | Só no Drive, em aprovação |
| [Mini GDD da Fase 1, v0.2](https://drive.google.com/file/d/1RUeFNFxFIOrfroWrC0YvL4zpHONPS5df/view) (.docx, 28/09): narrativa, fluxo, pontuação e Definition of Done da fase | Só no Drive, substituído pelo Mini-GDD V1 |
| [Board Fase 1 - ISS GAME](https://miro.com/app/board/uXjVHBOg8_k=/) no Miro: fluxo vertical, desbloqueios e colecionáveis. O protótipo de mecânica no Lovable está linkado no PRD | Só no Miro |
| [Task 27: briefing da primeira fase e resultado de aprendizagem](https://docs.google.com/document/d/1dgNVwZKFQ3cracwCmJlx9WkzkXxsVKlCCaiO8MiolyE/edit) | Espelhado em [primeira-fase.md](./produto/primeira-fase.md) |
| [Task 28: mapeamento de componentes e assets reutilizáveis](https://docs.google.com/document/d/1hV93XYVDvcNjJdSmT7ANQr7ziY2atVoUO4fpKf8Z41Y/edit) | Espelhado em [mapeamento-componentes.md](./tecnico/mapeamento-componentes.md) |
| [Task 43: minijogos por bloco de dor](https://docs.google.com/document/d/1uEgANl3Wt_wpiOKSm9lWMywVNBhqaMWr9bEDI1ZoHs0/edit) | Espelhado em [minijogos-blocos.md](./design/minijogos-blocos.md) |
| [Task 43: fluxo da fase e dos minijogos](https://docs.google.com/document/d/1xoX2t9M_JfgSz8qm02xzgyFl9SNp2vYSs7R3edwStSI/edit) | Espelhado em [minijogos-fluxo.md](./design/minijogos-fluxo.md) |

### [[ISS-26] V1](https://drive.google.com/drive/folders/1L0g2hRPofeb_JzCV4A_IdVLTxxiw1SYX)

| Documento | No repo |
|---|---|
| [Mini-GDD da Fase 1, V1](https://drive.google.com/file/d/1SLMiYhJ2GEIHOkPO_k8jT2XHy3A-qyot/view), .docx de 11/11: storyboard, falas por cena, reparos, pontuação e decisões em aberto da Fase 1 | Storyboard espelhado em [storyboard-fase-1.md](./design/storyboard-fase-1.md) |

### Planejamento, kick-off e cerimônias

Registro de gestão do projeto. Nada disso está reproduzido no repositório.

| Documento | Pasta |
|---|---|
| [Documento de visão de produto](https://drive.google.com/file/d/1f74aQ0Jahff24sTOyui_9mObucP4-XaZ/view) (.docx, 03/08, anterior ao discovery) e [Roadmap v1](https://drive.google.com/file/d/14bVf1WdzYXsX6M14_lwZApX7jGxRFenC/view) (.xlsm) | [Planejamentos / Produto](https://drive.google.com/drive/folders/1ckgWhRJjuzK-DP5XYIj-9N7vDQer6FXd) |
| Decks de kick-off e [reaproveitamento de dados da Rouanet](https://docs.google.com/spreadsheets/d/10lnZJ884UoaoX3SS36tm8jH6uMwNAntqP-f0QuD17uY/edit) | [Kick-off](https://drive.google.com/drive/folders/1qU1CHoOR2GQEgYcTdDvWUuwBHL9MGp38) |
| Problem Statement e plannings semanais (.pptx) | [Cerimônias / Planning](https://drive.google.com/drive/folders/1EZChfMc0_GCT8LQ3GvVMCU8eEwJnq-sb) |
| Apresentação executiva (.pptx) | [Apresentação executiva](https://drive.google.com/drive/folders/1ae7UHm1llvACacR0C8DgPluxuT7OcC4g) |
| Gravação do site 42 Labs | [Marketing e divulgação](https://drive.google.com/drive/folders/1bsgWsEuFLYpI9WycwkAeq4QkUTWyo-Sm) |

### Fora da pasta do projeto

| Documento | Por que importa |
|---|---|
| [[Labs Rouanet] GDD Full](https://docs.google.com/presentation/d/1xH7OaH1OdaJa8IiABA7mDqxg8b9cPHy7ax929vsVA2M/edit) (slides) | Core loop, progressão, pistas e quiz de origem da Rouanet |
| [Transcrição da reunião de 16/09/2026](https://docs.google.com/document/d/1io_cY5RegHMUA0_Ma9L_b7UkBh7bHGMh9dg3U_CnKSg/edit) e [da daily de 16/09](https://docs.google.com/document/d/1pn8J4SKAFSje_CBl-IqbdT7Lsz2xW-VS9PkT2U5mW-k/edit) | Decisão de tornar o DesconfIA subproduto da Rouanet |
| [Anotações da daily de 28/09](https://docs.google.com/document/d/1JExSqOsS0djWsloNR8HRE0_ZpvsgWHE6uS4x2-zvqRw/edit) | Demonstração do protótipo no Lovable com os 3 reparos e a supervisão final |
| [[Bolder] To-dos pré-férias](https://docs.google.com/document/d/1nmw4uhjdfaAss-wZZ3cpqYG9Cb-thAxFYUMzhulQQmE/edit) | Responsabilidades e entregas do épico #26 |

## Como manter

- **Entra no repositório o que afeta o produto ou o código:** escopo, fluxo, mecânicas, arquitetura, telemetria. Motivação e pesquisa entram só como resumo em [discovery.md](./discovery.md).
- **Espelho de documento do Drive** começa com um bloco `>` que traz o link do original, a data de referência e a frase "o Drive prevalece". Se o original mudar, atualize o espelho no mesmo PR que usar a mudança.
- **Documento novo no Drive:** adicione uma linha na tabela da pasta certa em [Documentos oficiais no Drive](#documentos-oficiais-no-drive), mesmo que ele não seja espelhado.
- **Decisão tomada:** tire o item de [Em aberto](#em-aberto) e registre a decisão no documento que ela afeta.
