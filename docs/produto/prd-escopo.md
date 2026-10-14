# DesconfIA: PRD de escopo

> Resume o [documento do Drive](https://docs.google.com/document/d/1Oo1ra9ygFbXNCWvoARZbzH_kpbMOqpdA-4q6U5-iQN4/edit) (16/09/2026), que é a fonte oficial. Contexto, problema e persona foram condensados; o que define escopo segue na íntegra.
>
> **Nome:** o jogo se chama DesconfIA. O original no Drive ainda usa o nome ISS, e este espelho mantém o texto dele.
>
> **Atualização:** o [briefing da primeira fase](./primeira-fase.md) (21/09) e o épico [#26](https://github.com/bolder42/desconfia/issues/26) são mais recentes e prevalecem onde divergem deste PRD. O MVP imediato é **uma fase** demonstrável até 20/10, **sem login obrigatório** e **sem leaderboard**. Não há decisão registrada sobre as 2 ou 3 fases e o prazo de dezembro citados abaixo depois dessa entrega.

O ISS é um subproduto do jogo Rouanet (Guardião da Cultura), decidido na reunião de 16/09/2026. Herda o codebase, a estrutura de fases e os sistemas já construídos, e troca o conteúdo cultural pelo treino prático de identificar erros e alucinações em respostas de IA. Prazo-alvo: dezembro/2026 (Ana). Arte e som serão gerados por IA.

Por que isso: o [discovery](../discovery.md) mostrou que o que separa quem usa IA de forma confiável é ter um mecanismo de verificação. O ISS treina esse mecanismo com a persona Rafael, que confia na IA por tarefa e volta ao manual quando ela alucina.

## Conceito do produto

O conceito do ISS foi definido a partir de três propostas apresentadas em reunião: Tamillys Pantuza avaliou a viabilidade técnica de cada uma considerando o perfil da equipe e o prazo de três meses. O conceito escolhido (Conceito 2, "Mentor IA", proposto por Yuri Faustino) foi selecionado em vez dos Conceitos 1 e 3 por ser o mais viável tecnicamente — não exige trabalho de LLM, agentes ou plugins, ao contrário das alternativas.

> "O usuário recebe uma situação ou pergunta e analisa possíveis respostas geradas por IA. Algumas podem conter informações não relacionadas, inventadas e/ou falsas. O objetivo é identificar os erros e justificar a escolha correta. O sistema deve revelar a resposta correta para cada situação, inclusive dando sinais indicativos de alucinação ou algum padrão não desejado de geração."

A proposta ensina o usuário a reconhecer erros de IA, ajuda a desenvolver senso crítico e uso mais consciente de ferramentas de IA, com abordagem interativa e prática para um problema que hoje é abstrato. Isso conecta diretamente com o achado do discovery: o degrau que falta ao mercado é o mecanismo de verificação, e é esse mecanismo que o jogo simula e treina.

## Objetivos e não-objetivos

### Objetivos

- Ensinar, de forma prática e interativa, a reconhecer erros, alucinações e padrões indesejados em respostas geradas por IA.
- Desenvolver senso crítico e uso mais consciente de ferramentas de IA, incluindo noções básicas de prompt engineering.
- Entregar um produto funcional até dezembro/2026, reaproveitando ao máximo o codebase e os sistemas já construídos para a Rouanet.
- Servir o usuário final (colaborador, persona Rafael).

### Não-objetivos (nesta fase)

- Não é um jogo sobre cultura, patrimônio ou folclore brasileiro — esse é o tema da Rouanet, não do ISS. Todo o conteúdo temático (esculturas, manifestações regionais, instituições culturais) é descartado; só a estrutura técnica e mecânica é herdada.
- Não ensina "como usar o ChatGPT" do zero — a maioria do público já usa; o gancho é verificação crítica, não introdução à ferramenta.
- Não inclui, nesta fase, dashboard institucional completo — módulo planejado no repositório da Rouanet, ainda não implementado (ver [reuso-rouanet-modulos.md](../tecnico/reuso-rouanet-modulos.md)).
- Não contempla produção de arte ou som por equipe dedicada — conteúdo visual e sonoro original será gerado por IA.

## Implicações para o design das fases

- A confiança na IA é por tarefa. Cada fase ou cenário deve representar um tipo de tarefa de trabalho (e-mail, análise de dados, código, atendimento), testando onde o jogador põe a linha de confiança, em vez de variar um tema como a Rouanet faz com lugares.
- Shadow AI é quase universal. Narrativa e copy devem posicionar o ISS como o caminho para tornar oficial o uso não homologado, não como fiscalização.

## Gate decisório — Ana (pendente)

Na reunião, ficou registrado como pendência ("precisa de mais conversa"): se o ISS deve manter a arquitetura de plataforma em mosaico (tile) da Rouanet, ou migrar para um estilo diferente, como um RPG top-down.

Argumentos levantados:

- **A favor de manter**: o time já domina o uso de tiles para criar mapas e lidar com física de plataforma; mudar exigiria gerar novos assets e animações de personagem do zero, o que colide com o prazo de dezembro e a falta de designer.
- **A favor de mudar**: Henrique argumenta que o verdadeiro gargalo do projeto é a geração de assets, não a arquitetura em si — trocar o estilo do jogo não necessariamente aumenta o esforço, porque assets teriam que ser gerados de qualquer forma.
- **Critério de decisão proposto por Alessandro**: uma mudança de arquitetura só se justifica se trouxer vantagens expressivas sobre o que já está implementado — o ônus da prova está em quem propõe a mudança.
- **Posição de Yuri**: como o ISS foi definido como subproduto da Rouanet, o padrão é reaproveitar o máximo possível; mudar a arquitetura core é possível, mas difícil de defender perante a Ana dado o prazo.

Este gate decisório segue pendente e deve ser resolvido por Ana antes do início da produção.

## Reuso da Rouanet

O levantamento completo do codebase reaproveitável — stack técnico, módulos reaproveitáveis quase 1:1 e débito técnico herdado — está em [reuso-rouanet-modulos.md](../tecnico/reuso-rouanet-modulos.md), para não sobrecarregar este documento. O módulo de Quiz Final, citado ali, já está implementado no repositório da Rouanet e será reaproveitado pelo ISS.

### Mecânicas de jogo

Observado ao vivo em guardiaodacultura.42.rio (fase Inhotim) e na demonstração da reunião de 16/09 (fases Teatro Amazonas e São João de Campina Grande).

**Mecânicas com forte encaixe conceitual para o ISS** (mantêm o padrão técnico, trocam o conteúdo):

| Mecânica na Rouanet | Como funciona hoje | Reaproveitamento proposto no ISS |
| --- | --- | --- |
| Mapa de fases | Mapa do Brasil com pinos de localização, card com foto real do local, avanço em estrelas | Mapa de cenários/tipos de tarefa de IA em vez de localização geográfica |
| Investigação com pistas ("Pistas") | Um único culpado por fase, 2 pistas coletáveis, board de evidências com cartões fixados e conexões em SVG | O encaixe mais forte: cada "pista" vira um sinal indicativo de alucinação (fonte inventada, contradição interna, dado desatualizado) coletado para justificar por que uma resposta de IA está errada |
| Quiz ao final da interação | Pergunta de múltipla escolha após completar a ação física da fase | Reaproveitável quase sem alteração de mecânica — só troca o banco de perguntas de trivia cultural por trivia de letramento em IA |
| Feedback visual de acerto | Luz fixa + partícula de confete ao completar corretamente | Reaproveitável como está — feedback é agnóstico de conteúdo |
| Progressão (estrelas, badges, leaderboard) | Sistema de recompensa já implementado no backend | Reaproveitável como está |
| Dicas por inatividade | Destaca o placeholder/spotlight mais próximo após 15s parado | Reaproveitável como está para sinalizar o trecho suspeito de uma resposta gerada quando o jogador trava |

**Mecânicas com encaixe fraco ou nulo** (conteúdo descartado, padrão técnico eventualmente reaproveitável):

| Mecânica na Rouanet | Por que não serve ao ISS |
| --- | --- |
| Vestir manequins (figurino de teatro) | Conteúdo ligado a patrimônio cultural; o padrão técnico (PlaceholderSystem, encaixar peça no lugar certo) é reaproveitável, mas sem mapeamento óbvio para letramento em IA |
| Coreografia por sequência de passos | Baixa relevância conceitual; reaproveitável só como padrão genérico de "ordenar passos corretos" (ex.: ordem de refinamento de um prompt), não prioritário |
| Desbloqueio progressivo de banda (zabumba, triângulo, sanfona) | Muito específico de música regional; sem mapeamento natural para IA — não recomendado para o MVP |
| Reconstrução de fotografia em fragmentos (ChunkSelector) | Painel React reaproveitável tecnicamente (navegação por teclado já resolvida) — pode virar "monte a resposta correta a partir de fragmentos", mas não é prioridade de MVP |
| Alavancas para consertar iluminação | Puzzle ambiental sem relação conceitual com IA; baixa prioridade |
| Tema e arte de patrimônio cultural (esculturas, teatro, festas juninas) | É o núcleo do que precisa ser trocado — nenhum conteúdo cultural é relevante ao ISS; arte, som e demais conteúdos de imagem serão gerados por IA para o ISS |

## Escopo proposto do MVP

Pendente de validação com Ana e o time.

**Dentro do escopo:**

- Reaproveitamento do monorepo Rouanet (front + back) como ponto de partida técnico.
- 2–3 fases/cenários iniciais, cada uma representando um tipo de tarefa de trabalho diferente (não um lugar geográfico), com o mecanismo de pistas/evidências de alucinação como núcleo de cada fase.
- Quiz de fechamento por fase, reaproveitando o sistema de quiz já existente na Rouanet, com banco de perguntas novo.
- Progressão com estrelas, badges e leaderboard (módulos já existentes no backend).
- Autenticação e contas (magic-link + roles player/institution), reaproveitadas do backend da Rouanet.
- Acesso público sem barreira de entrada para o jogador final, conforme requisito não funcional já definido na arquitetura da Rouanet.
- Módulo de Quiz Final (validação de conhecimento ao fim da jornada), já implementado no repositório da Rouanet e reaproveitado pelo ISS.
- Conteúdo visual e sonoro original (arte, som, imagens) gerado por IA.

**Fora do escopo desta fase:**

- Dashboard institucional completo para RH/educadores (módulo planejado na Rouanet, não implementado) — candidato para uma fase futura, fora do MVP de dezembro.
- Migração de arquitetura de jogo (plataforma em tile → outro estilo) — decisão em aberto, tratada como fora de escopo até ser resolvida (ver Gate decisório acima).
- Personas descopadas no discovery (RH/T&D, TI/Segurança, Gestor de área, público B2C fora do eixo corporativo) — não são alvo do MVP.

## Riscos, decisões confirmadas e métricas de sucesso

**Riscos**

- Prazo de dezembro/2026 é apertado (menos de 3 meses a partir de hoje) para redefinir conteúdo, cenários e banco de perguntas em cima de uma base técnica que ainda tem bugs conhecidos (queda de frame, colisão com plataformas móveis).

**Decisões confirmadas**

- A métrica de progressão de nível 2 para 3 é o índice de letramento em IA já definido no plano de pesquisa (Google Sheets).
- ~~O ISS permanece como subproduto da Rouanet, sem marca ou nome de produto independente.~~ Revogada: o jogo tem nome próprio, DesconfIA.
- A curadoria de conteúdo será feita em conjunto: os desenvolvedores implementam o conteúdo, e Yuri e Ana validam.

**Métricas de sucesso**: ainda não definidas.

## Fontes

- Transcrição da reunião de 16/09/2026 e da daily de 16/09/2026 (Google Docs, ver [índice](../INDEX.md#documentos-oficiais-no-drive))
- [Discovery](../discovery.md) e planilhas do primeiro e segundo diamante
- `Labs-de-Games/gameplate`, codebase da Rouanet (branch `develop`), incluindo `docs/ARCHITECTURE.md`
- [Guardião da Cultura](https://guardiaodacultura.42.rio/), jogo da Rouanet em produção (fase Inhotim testada ao vivo)
