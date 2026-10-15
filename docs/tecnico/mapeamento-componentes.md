# Mapeamento de componentes e assets reutilizáveis (Task #28)

> Espelha o [documento do Drive](https://docs.google.com/document/d/1hV93XYVDvcNjJdSmT7ANQr7ziY2atVoUO4fpKf8Z41Y/edit) produzido para a [issue #28](https://github.com/bolder42/desconfia/issues/28). Data de referência: 21/09/2026. Épico: #26 — Adaptar a base Rouanet ao ISS.
>
> **Nome:** o jogo se chama DesconfIA. O original no Drive ainda usa o nome ISS, e este espelho mantém o texto dele.
>
> Inventário Rouanet → ISS, recomendações de stack/arquitetura e checklist de validação do codebase. Complementa [reuso-rouanet-modulos.md](./reuso-rouanet-modulos.md) com o detalhamento de pontos de extensão, riscos de acoplamento e o sequenciamento técnico recomendado.

> O back do DesconfIA não tem mais os módulos Auth, Users, Admin, Progression e Scoring nem os badges por usuário. O jogo só tem modo convidado. Os eventos do jogo e o catálogo de badges continuam no back. O estado atual está em [stack.md](./stack.md).

**Status na origem:** mapeamento documental concluído; validação direta do repositório era pendente na data de referência. Ver nota de status atualizado no fim deste documento.

## 1. Recomendação executiva

Direção recomendada: partir da branch `develop` de `Labs-de-Games/gameplate`, fixar um commit de origem e preservar o monorepo, o shell web, o Phaser e os módulos genéricos. Adaptar contratos e conteúdo; substituir completamente arte, áudio, textos e marcas culturais; não reescrever a engine para a primeira fase.

- **Reutilizar**: infraestrutura, shell web, engine, EventBus, progressão, quiz, eventos e telemetria.
- **Adaptar**: pistas, mapas, personagem, diálogos, desafios, scoring e taxonomia de eventos.
- **Substituir**: arte cultural, áudio, marcas, textos, narrativa, mapas e banco de perguntas.
- **Desligar ou adiar**: login obrigatório, dashboard institucional, leaderboard amplo, IA ao vivo e módulos sem valor para a fase.
- **Primeira ação técnica**: comprovar acesso, registrar SHA de origem e executar a base em duas máquinas.

## 2. Fonte técnica de verdade

| Ordem | Fonte | Uso | Situação na data de referência |
| --- | --- | --- | --- |
| 1 | Código executável de `Labs-de-Games/gameplate` | Branch `develop` + commit fixado | Pendente de acesso |
| 2 | `docs/ARCHITECTURE.md` da mesma branch | Boundaries, contratos e comandos atuais | Pendente de acesso |
| 3 | Execução real | Instalação, teste, build e deploy comprovados | Pendente |
| 4 | [Rouanet — módulos reutilizáveis](./reuso-rouanet-modulos.md) | Síntese recente de stack e módulos | Disponível |
| 5 | Architecture Decision Document | Contexto histórico; diverge do código recente | Não usar como prova do estado atual |

O documento histórico propõe Nx, Tailwind e Auth.js; o inventário recente descreve Turborepo, Material UI/Emotion e autenticação própria com magic link/JWT. Na divergência, prevalecem o código executável e a documentação da branch.

## 3. Origem e execução da base

| Campo | Valor | Ação/observação |
| --- | --- | --- |
| Repositório | `Labs-de-Games/gameplate` | https://github.com/Labs-de-Games/gameplate |
| Branch de referência | `develop` | Confirmar proteção e estado antes da cópia. |
| Commit de origem | ~~PENDENTE~~ **`fe90016`** | Confirmado em 22/09/2026 via acesso direto pela conta `ytower-bot` — merge do PR #806. Ver nota de status. |
| Estado informado | 97 commits à frente de `master` | Informação do documento de módulos; precisa de conferência. |
| Arquitetura interna | `docs/ARCHITECTURE.md` | Ler junto do commit fixado. |
| Acesso pela conexão atual | ~~Não disponível (404)~~ **Confirmado disponível** | Acesso validado via GitHub com a conta `ytower-bot` (Yuri é membro/colaborador de `Labs-de-Games`, org distinta de `bolder42`). |

### Comandos que precisam ser comprovados

Nenhum comando foi inventado neste mapeamento — o critério de execução permanece aberto até validação no repositório.

| Etapa | Registrar | Evidência de aceite |
| --- | --- | --- |
| Instalação | Comando real do gerenciador de pacotes | Saída limpa + versão de Node/pacote |
| Configuração | Variáveis e arquivos de exemplo necessários | Lista sem segredos |
| Ambiente local | Comando que sobe front, back, banco e proxy | Aplicação acessível localmente |
| Testes | Comandos unitários/integrados existentes | Resultado e limitações |
| Build | Comando de produção para front e back | Artefatos gerados |
| Banco | Migração/seed necessários | Banco inicializável sem dados de produção |
| Deploy | Pipeline, imagem e destino de homologação | Passos e owners documentados |

## 4. Stack observada no inventário recente

> Versões desatualizadas. A stack decidida está em [stack.md](./stack.md).

| Camada | Base atual informada |
| --- | --- |
| Runtime/workspace | Node.js 24+; Turborepo |
| Frontend/jogo | Next.js 14+; React 18+; Phaser 3.70+ em `front/src/game` |
| Estado/UI | Zustand; React hooks; Material UI v9; Emotion |
| Backend/dados | NestJS 10+; PostgreSQL 16; TypeORM |
| Autenticação | Magic link; JWT de 15 min; refresh opaco rotacionado de 7 dias com hash SHA-256 |
| Analytics | PostHog no frontend e backend |
| Infra | Docker Compose; nginx; GitHub Actions; GHCR; Coolify |
| Qualidade | Biome; Jest |

## 5. Inventário de componentes

| Componente | Direção | Aplicação no ISS | Esforço/validação |
| --- | --- | --- | --- |
| Scaffold, Docker, nginx e CI/CD | Reutilizar | Estrutura de execução e entrega do ISS | M — fixar origem, segredos e destino |
| Next.js, React e Phaser | Reutilizar | Manter shell web e engine encapsulada | S/M — confirmar boundaries |
| EventBus tipado e overlays | Reutilizar + adaptar | Abrir painéis de situação, resposta, pistas e feedback | M — mapear eventos/contratos |
| Mapa/tilemap/física | Reutilizar engine; substituir conteúdo | Novo mapa ISS preservando cena, colisão e interação | M/L — validar layers, IDs e spawns |
| Personagem/controlador | Reutilizar lógica; substituir asset | Novo sprite mantendo controle, física e estados | M — atlas, dimensões e animações são contrato |
| Diálogos/narrativa | Adaptar estrutura; substituir texto | Introdução, missão, instruções e feedback ISS | M — localizar conteúdo embutido |
| Desafio/minigame | Adaptar padrão | Inspeção de resposta e coleta de evidências | M/L — escolher overlay ou cena |
| Quiz final | Reutilizar + substituir banco | Validação do método e das decisões | S/M — parametrização e feedback |
| Progression e Pistas | Adaptar | Pistas viram evidências de alucinação/baixa confiabilidade | M — schema e efeitos cruzados |
| Game events | Adaptar | Novos eventos de aprendizagem e comportamento | M — taxonomia e compatibilidade |
| Scoring/badges/leaderboard | Reutilizar seletivamente | Somente o necessário para progresso e conclusão | S — desligar o que não agrega |
| Nudge/Placeholder/Spotlight | Adaptar | Dica de trecho suspeito quando o jogador trava | S/M — cooldown e acessibilidade |
| Auth/Users/Admin | Adiar ou usar com corte | Guest/identificação opcional no MVP; preservar módulos | M — evitar bloqueio de entrada |
| Analytics/PostHog | Reutilizar + adaptar | Início, erro, revisão, nova tentativa e conclusão | S/M — LGPD e conteúdo sensível |
| TTS | Opcional | Leitura de respostas quando houver ganho de acessibilidade | S — validar fallback; não bloquear |
| Minigames culturais específicos | Descartar conteúdo | Não transportar mecânicas sem vínculo pedagógico | S — remover dependências |
| Arte, som e tema cultural | Substituir | Identidade, cenário e conteúdo próprios do ISS | L — licenças e produção |

## 6. Mapa de assets e condições de uso

| Categoria | Exemplos | Direção | Condição |
| --- | --- | --- | --- |
| Código genérico | Controladores, sistemas, módulos, infraestrutura | Reutilizar após confirmar licença interna, commit e dependências | Manter rastreabilidade da origem |
| Personagem | Sprite, atlas e animações culturais | Substituir visual; preservar contrato técnico | Validar nomes, frames, dimensões e hitbox |
| Mapa | Tilemap, tilesets, layers, spawns e objetos | Substituir conteúdo; reaproveitar loader e física | Registrar layers/IDs obrigatórios |
| UI | HUD, modais, evidence board e feedback | Reutilizar estrutura; adaptar copy e identidade | Validar acessibilidade e responsividade |
| Diálogos/textos | Narrativa, instruções, curiosidades e quizzes | Substituir integralmente | Externalizar conteúdo e versionar |
| Minigames | Figurino, dança, instrumentos, fotografia | Descartar conteúdo; reutilizar apenas padrão genérico com aderência | Não levar mecânica sem objetivo de aprendizagem |
| Áudio/SFX | Ambiência e trilhas culturais | Substituir ou licenciar explicitamente | Separar efeitos genéricos de obras/marcas |
| Marcas e obras | Rouanet, instituições, patrimônio e obras | Não transportar para o ISS | Plano de substituição obrigatório |
| Fontes/logos | Identidade visual de origem | Usar somente quando autorizado para o ISS | Confirmar brandbook e direitos |

## 7. Pontos de extensão a localizar no código

| Ponto | Pergunta de inspeção | Saída esperada |
| --- | --- | --- |
| Personagem | Onde atlas/spritesheet, animações, hitbox e controller são registrados? | Troca visual sem alterar física |
| Mapa | Quais layers, propriedades, IDs e spawns são obrigatórios? | Novo cenário carrega sem regressão |
| Minigame | É plugin/configuração ou lógica acoplada à cena? | Desafio ISS isolado e testável |
| Diálogos | Textos estão externalizados ou misturados com regras? | Copy substituível sem editar lógica |
| Quiz | Banco, critérios e feedback são configuráveis? | Perguntas ISS versionadas |
| Progressão | Quais estados dependem de estrelas/pistas/score? | Sem módulo órfão ou bloqueio de fase |
| Eventos | Quais eventos são obrigatórios para progresso e analytics? | Taxonomia mínima e tipada |
| Deploy | Quais secrets, URLs, imagens e ambientes são herdados? | Sem vazamento nem publicação no destino errado |

## 8. Acoplamentos e riscos

| Risco/acoplamento | Impacto | Mitigação |
| --- | --- | --- |
| Conteúdo embutido em cenas | Troca de texto/mapa exigir alteração de regra | Localizar e externalizar configuração |
| Contratos EventBus | Overlay React e cena Phaser divergirem | Inventariar eventos e payloads tipados |
| Tilemap por convenção | Layers ou IDs ausentes impedirem carregamento | Criar contrato de mapa e fixture mínima |
| Assets por chave | Troca de atlas/frame quebrar animações | Tabela de chaves e teste de carregamento |
| Progressão semântica | Estrelas/pistas culturais vazarem para o ISS | Renomear na UI; migrar schema só se necessário |
| Tipos front/back | Contrato compartilhado ainda não resolvido | Fixar DTOs mínimos e testes de contrato |
| Queda de frames | Base já registra problemas de performance | Baseline e teste na cena ISS |
| Plataformas móveis | Jogador pode atravessar plataformas | Evitar dependência no MVP ou corrigir antes |
| Áudio | Sincronização manual de percussão | Não carregar trilha/mecânica no MVP |
| Autenticação | Fluxo de conta bloquear a demonstração | Priorizar guest; manter auth atrás de decisão |
| Licenças/marcas | Código e conteúdo possuem condições diferentes | Separar origem, autorização e substituição |
| Derivação sem baseline | Fork/cópia sem commit inviabiliza rastreabilidade | Fixar SHA e registrar estratégia |

## 9. Recomendação para #2 — stack

Conclusão recomendada: herdar a stack executável da Rouanet para a primeira fase do ISS; não abrir nova investigação genérica de tecnologias. A decisão só muda se a branch `develop` não executar ou houver risco material comprovado.

- Node.js 24+ e Turborepo como runtime/orquestração.
- Next.js + React + Phaser no frontend; Zustand e Material UI/Emotion na interface.
- NestJS + PostgreSQL + TypeORM no backend quando progressão/eventos persistidos forem necessários.
- PostHog para telemetria, com taxonomia ISS e minimização de dados.
- Docker Compose/nginx/GitHub Actions/GHCR/Coolify como trilha de entrega, após sanitizar segredos e destinos.
- Biome e Jest como ferramentas existentes; registrar lacunas de teste em vez de trocar a stack.

## 10. Recomendação para #3 — arquitetura do repositório

Conclusão recomendada: preservar a organização real da base — `front/`, `back/` e `nginx/` — e o encapsulamento do Phaser em `front/src/game`. Não migrar para a proposta histórica de Nx/apps/libs durante a primeira entrega.

- Manter o EventBus tipado como fronteira entre gameplay Phaser e overlays React.
- Separar conteúdo ISS de regras: casos, textos, perguntas, feedbacks, assets e mapas devem ser versionáveis.
- Registrar um `ARCHITECTURE.md` do ISS após fixar o commit, descrevendo apenas o estado real.
- Definir contrato mínimo de tipos entre front/back e evitar novo pacote compartilhado sem necessidade.
- Escolher fork ou cópia controlada com rastreabilidade; não trabalhar a partir de branch móvel sem baseline.

## 11. Sequenciamento recomendado

1. Confirmar acesso ao repositório e fixar commit SHA da branch `develop`.
2. Executar instalação, ambiente local, testes e build em uma primeira máquina.
3. Repetir execução/publicação com outra pessoa e registrar os comandos reais.
4. Localizar os oito pontos de extensão: personagem, mapa, minigame, diálogos, quiz, progressão, eventos e deploy.
5. Classificar arquivos concretos em reutilizar, adaptar, substituir ou excluir.
6. Atualizar #2 e #3 com conclusões e referências ao commit.
7. Criar baseline do ISS e iniciar #32 somente após segredos, licenças e destinos estarem separados.

## 12. Status dos critérios da task #28

| Critério | Status na data de referência | Observação |
| --- | --- | --- |
| Repositório e branch | Atendido documentalmente | `Labs-de-Games/gameplate`, `develop` |
| Versão/commit de origem | Pendente → **resolvido em 22/09** | SHA `fe90016` confirmado |
| Como executar a base | Pendente | Exige comandos reais e execução comprovada |
| Inventário de módulos | Atendido para planejamento | Classificação e justificativa registradas |
| Separação código/assets | Atendido para planejamento | Condições e substituições registradas |
| Acoplamentos e riscos | Atendido documentalmente | Precisa confirmação em arquivos reais |
| Recomendação para #2/#3 | Atendido | Stack e layout recomendados |
| Aceite técnico | Pendente | Yuri/Tech Lead revisa após inspeção |
| Aceite de produto | Pendente | Ana ou Alessandro registra aceite |

**Bloqueio original:** a task não deveria ser encerrada como concluída antes de registrar o SHA de origem, os comandos comprovados e a revisão técnica.

**Nota de status (22/09/2026):** o acesso a `Labs-de-Games/gameplate` — registrado neste mapeamento como pendente/404 — foi confirmado funcional via a conta GitHub de Yuri (`ytower-bot`), que é colaborador/membro da org `Labs-de-Games`, distinta de `bolder42`. O SHA de origem da branch `develop` foi registrado: `fe90016` (merge do PR #806, 2026-09-17, por alesandroneri). Os comandos de instalação/execução comprovada (etapas 2–3 do sequenciamento acima) seguem pendentes.

## Fontes e rastreabilidade

- Task #28 — critérios de aceite e Definition of Done.
- Épico #26 — escopo, prazo e governança.
- Codebase Rouanet — repositório privado; branch `develop`.
- Arquitetura no repositório — fonte técnica principal quando o acesso for liberado.
- [Módulos reutilizáveis](./reuso-rouanet-modulos.md) — inventário recente.
- [PRD atual do ISS](../produto/prd-escopo.md) — mapeamento de mecânicas e escopo.
- GDD Guardião da Cultura — core loop e conteúdo de origem.
- Architecture Decision Document — registro histórico; validar divergências.
- Issue #2 — decisão de stack.
- Issue #3 — arquitetura e layout.
