# Proto-persona ISS

> **Status: superado — registro histórico do estado pré-entrevistas.** As 8 entrevistas planejadas (E01–E08) foram realizadas até 18/08/2026 (issues [#14](https://github.com/bolder42/iss/issues/14) e [#15](https://github.com/bolder42/iss/issues/15)). A referência de público em vigor é **[personas-iss.md](./personas-iss.md)**.
>
> Este documento é mantido porque registra a separação original entre **Evidência** (dado com fonte), **Suposição** (hipótese não validada) e **Dúvida** (ponto desconhecido a explorar), seguindo a estrutura da Matriz CSD — e permite ver o que a pesquisa confirmou, reformulou ou derrubou. As afirmações de "ainda não validado" ao longo do texto refletem o estado de 10/08/2026, não o atual.
>
> Fonte primária: planilha "[ISS-26][Discovery] Plano de pesquisa" (Google Sheets), consolidada na issue [#9](https://github.com/bolder42/iss/issues/9).

## Como ler este documento

Cada seção segue a mesma separação da Matriz CSD:

- **Evidência** — dado com fonte externa citada (pesquisa, artigo, benchmark).
- **Suposição** — hipótese ou interpretação da equipe, ainda não validada com o público do ISS.
- **Dúvida** — ponto explicitamente desconhecido, que o roteiro de entrevistas (E01–E08) deve investigar.

Nenhuma suposição deve ser lida como fato até que apareça em pelo menos 2–3 entrevistas com corroboração entre perfis distintos (critério definido na matriz de validação de hipóteses).

## 1. Recorte inicial do público

O recorte inicial combina três perfis reaproveitados do Labs Rouanet, reenquadrados para o contexto do ISS:

| Persona | Perfil | Dor/expectativa original (Labs Rouanet) | Papel no ISS |
|---|---|---|---|
| **Ana Beatriz** — Gerente de RH | 42 anos, RH em empresa média/grande em transformação digital | Alinhar desenvolvimento de pessoas aos objetivos do negócio de forma mensurável | Compradora B2B (RH) — decide a adoção do produto na empresa |
| **Ricardo** — Gerente de Tecnologia | 34 anos, gerente de projetos em empresa de tecnologia | Evoluir como liderança sem comprometer produtividade; abandona ferramentas sem objetivo claro | Usuário final individual — quem usa a ferramenta no dia a dia |
| **Gabriel** — Universitário de baixa renda | 21 anos, universidade pública no Rio de Janeiro, periferia | Consumir aprendizado leve e acessível; precisa de plataforma leve (dispositivos limitados) | Segmento de nicho B2C, fora do eixo corporativo formal |

**Evidência de apoio:** no Brasil, 87% da Geração Z e 91% dos Millennials já usam IA no trabalho (Deloitte, 2025). Dos que usam, 15% são "superusuários", 61% fazem uso variado e 24% quase não usam (EY, 2025).

**Suposição:** mulheres jovens são um segmento crítico e subatendido no letramento em IA corporativo (gap de confiança de até 45% em ambientes universitários) — ainda não confirmado com o público específico do ISS.

**Dúvida:** todo esse recorte é baseado em desk research e nas personas herdadas do Labs Rouanet, não em validação direta com o público do ISS.

## 2. Contexto profissional

Segmentos profissionais mapeados (definidos pelas cotas de entrevista do plano de pesquisa, ainda não validados):

- **RH / T&D** — decisor(a) de compra, avalia iniciativas de capacitação (perfil Ana Beatriz)
- **TI / Segurança / Governança** — avalia risco, política de uso de ferramentas de IA
- **Gestor(a) de área** — lidera equipe, redesenha processos, cobra produtividade
- **Colaborador(a) / usuário final** — aplica IA na rotina de trabalho (perfil Ricardo)
- **Segmento B2C fora do eixo corporativo** — estudante universitário de baixa renda (perfil Gabriel)

**Evidência:** penetração de uso de IA entre classes A/B e ensino superior chega a 58% (Deloitte). 60% das empresas brasileiras já usam IA em processos de T&D, e matrículas corporativas em cursos de IA cresceram mais de 600% em um ano (Twygo, benchmarking T&D Brasil 2026).

**Suposição:** existe um gap de expectativa entre CEOs/executivos e desenvolvedores — lideranças esperam ganhos de produtividade de ~10x, mas o ganho real fica em torno de 2-3x (Thoughtworks). Isso molda a expectativa profissional de quem compra vs. quem usa.

**Dúvida:** nenhuma das cotas de entrevista (E01–E08, por segmento profissional) foi preenchida ainda — não há confirmação de que esses 5 segmentos são de fato os corretos, nem dados reais de rotina/setor/porte de empresa.

## 3. Contexto de uso de IA

**Evidência:**

- Do público que usa IA: 15% são "superusuários", 61% fazem uso variado e 24% quase não usam (EY).
- ChatGPT lidera como ferramenta preferida no Brasil (42% das menções), seguido pelo Gemini (25%) (Aláfia Lab).
- 41% usam redes sociais como primeira fonte de busca — à frente de buscadores tradicionais (32%) e chatbots de IA (11%) (Sprout Social).
- Aplicativos de companhia por IA (ex.: Character.AI) somam ~20M usuários ativos mensais, 51,8% na faixa de 18–24 anos.

**Suposição:**

- O dado de 11% de uso via chatbot como fonte primária pode estar subestimado — no cotidiano observa-se recorrência de uso de chatbots (ex.: ChatGPT) para tirar dúvidas, mas isso não foi validado diretamente com o público do ISS.
- Existe "Shadow AI" no ambiente corporativo — uso não formal/não autorizado de ferramentas de IA, sem padronização da empresa.

**Dúvida:**

- Há divergência entre fontes sobre a taxa real de adoção (51% Gallup EUA vs. 76% EY global vs. 87–90% Deloitte Brasil vs. 70% Cetic.br estudantes) — não está claro qual metodologia se aproxima mais do público-alvo específico do ISS.
- Se o público prefere aprender em formato corporativo (top-down) ou informal via redes sociais/chatbots — pode haver atrito entre canal de distribuição e hábito de consumo (ponto já incluído no roteiro de entrevistas).

## 4. Necessidades presumidas

Tudo nesta seção é **suposição** por natureza (extraída da coluna Suposições da Matriz CSD), ainda não confirmada por entrevista:

- **Segurança e controle, não novidade:** a demanda real não é "aprender a usar o ChatGPT" (a maioria já sabe), e sim aprender de um jeito que proteja a empregabilidade e reduza a ansiedade de ficar para trás. Um treinamento que só ensina técnica (prompt engineering), sem endereçar a dimensão emocional, tende a ter menor adesão/retenção.
- **Verificação crítica, não geração:** o gancho de engajamento deveria ser vender segurança e controle crítico da informação (checagem de fatos, curadoria, filtragem de fake news) em vez de apenas automação/criação de conteúdo — evita alimentar o receio de gerar desinformação.
- **Letramento ético como diferencial B2B:** empresas valorizam letramento ético e podem estar dispostas a pagar por treinamentos focados em segurança da informação e uso ético de IA, não só em ganho de velocidade/automação.
- **Visibilidade de produtividade para o gestor:** RH/gestores precisam de uma forma real de medir o ganho de produtividade do uso de IA — essa visibilidade hoje não existe de forma clara (liga com H06/H12 — métrica de automações criadas e mensuração de ROI).
- **Trilhas por função/senioridade:** tarefas, riscos e critérios de qualidade variam por área e nível de experiência — uma jornada genérica tende a ser menos relevante que trilhas contextualizadas (H14).

**Dúvida:** nenhuma dessas necessidades foi confirmada por entrevista — são inferências de desk research, ainda classificadas como Suposição/Hipótese (P0–P2) na matriz de validação, não como Certeza.

## 5. Comportamentos presumidos

Suposições focadas em comportamento observável (o que a pessoa faz), não em crença declarada — seguindo o princípio "The Mom Test" já adotado no roteiro de entrevistas:

- **Ricardo (Gerente de Tecnologia):** abandona ferramentas sem objetivo claro definido; prefere aprender no próprio ritmo em vez de treinamento imposto.
- **Gabriel (universitário):** aprende de forma "natural" ao longo do dia, de forma leve e recompensadora; se desmotiva com conteúdo puramente teórico/expositivo.
- **Uso desigual entre usuários:** 15% "superusuários" vs. 61% uso variado vs. 24% quase não usam — não é um comportamento único, é um espectro.
- **Shadow AI:** parte do público usa IA fora do processo aprovado pela empresa, sem que TI/RH saibam — comportamento de adoção "por baixo", não institucional.
- **Abandono pós-treinamento:** suposição-chave (H11) de que treinamento pontual, sem prática contextualizada no fluxo real de trabalho e sem acompanhamento, não muda comportamento sustentavelmente — a pessoa volta ao workaround antigo.
- **Concentração de uso:** suposição (H09) de que a simples disponibilização da ferramenta pela empresa não gera uso recorrente distribuído — tende a concentrar em poucos usuários engajados, com o resto abandonando ou usando superficialmente.

**Dúvida:** todos os itens acima ainda dependem de episódios concretos relatados em entrevista (nenhuma feita) — o roteiro já foi desenhado para capturar comportamento passado real ("conte a última vez que...") em vez de opinião, exatamente para evitar confundir suposição com evidência quando as entrevistas começarem.

## 6. Barreiras relacionadas à adoção de IA

Barreiras mais amplas, sobre *começar a usar* IA (acesso, confiança, ambiente):

- **Desigualdade digital:** infraestrutura limitada (conectividade ou equipamentos) ainda impede uso equitativo entre regiões e classes sociais no Brasil — molda a necessidade de arquitetura mobile-first/leve para não excluir classes C/D/E.
- **Medo do futuro profissional:** jovens da Geração Z expressam preocupação com substituição de empregos iniciais e impacto da IA na criatividade e pensamento crítico (Gallup).
- **Falta de orientação, não de acesso:** 7 em cada 10 alunos do Ensino Médio brasileiro já usam IA generativa, mas apenas 32% receberam orientação formal sobre uso ético/seguro — a barreira é letramento crítico, não disponibilidade da ferramenta.
- **Gap de confiança técnica:** mulheres jovens têm gap de confiança de até 45% em ambientes universitários — barreira de adoção diferenciada por gênero (ainda não validada com dados brasileiros).
- **Falta de governança corporativa:** ausência de política clara sobre ferramentas/dados permitidos leva a bloqueio total ou uso não autorizado (Shadow AI) — nenhum meio-termo institucional.
- **Ceticismo/saturação crescente:** nos EUA, uso semanal da Geração Z estacionou em ~51%, entusiasmo caiu de 36% para 22% e frustração subiu de 22% para 31% em um ano (Gallup) — sinal de que comunicação "hype" pode já não funcionar com esse público.

**Dúvida:** taxa de adoção fora dos eixos estudantil/corporativo formal (classes D/E, fora de escola/emprego formal) é desconhecida — os dados brasileiros mais confiáveis parecem enviesados para classes A/B.

## 7. Barreiras relacionadas à aplicação prática de IA

Diferente da seção anterior: aqui a pessoa já usa IA de alguma forma, mas trava ao tentar aplicar no fluxo real de trabalho:

- **Recursos genéricos ≠ aplicação concreta (H10):** a principal barreira não é falta de acesso à ferramenta, mas traduzir recursos genéricos de IA em aplicações concretas na própria função.
- **Treinamento sem transferência (H11):** conhecimento declarado, sem contexto, repetição e suporte pós-treinamento, dificilmente altera hábitos e processos reais.
- **Disponibilização ≠ uso recorrente (H09):** a empresa disponibilizar a ferramenta não garante integração à rotina — tende a concentrar o uso em poucos usuários engajados.
- **Falta de apoio de liderança (H13):** cobrar produtividade sem mudar fluxos de trabalho, responsabilidades e apoio organizacional dificulta a incorporação sustentável da IA.
- **Armadilha da produtividade:** a eficiência ganha com IA é acompanhada por aumento proporcional das expectativas de entrega — o profissional se sente tão ou menos produtivo apesar do ganho real.
- **Gap de expectativa de ganho:** lideranças esperam ~10x de produtividade; o ganho real medido fica em torno de 2-3x (Thoughtworks) — gera frustração na aplicação prática mesmo quando há ganho de fato.

**Dúvida:** essas são as hipóteses de maior prioridade (H09, H10, H11 são todas P0) — são o núcleo do que o roteiro de entrevistas vai investigar primeiro, mas seguem sem nenhuma evidência direta coletada até agora.

## 8. Incertezas consolidadas

- **Zero validação direta:** nenhuma das 8 entrevistas planejadas (E01–E08) foi realizada — toda a proto-persona é desk research + personas herdadas do Labs Rouanet.
- **Taxa de adoção real divergente entre fontes:** 51% (Gallup EUA) vs. 76% (EY global) vs. 87–90% (Deloitte Brasil) vs. 70% (Cetic.br estudantes) — sem clareza de qual metodologia se aplica ao público do ISS.
- **Público fora dos eixos formais é um ponto cego:** taxa de adoção de IA em classes D/E, fora de escola ou emprego formal, é desconhecida — os dados brasileiros mais confiáveis (Aláfia Lab) parecem enviesados para classes A/B.
- **Direção do medo de substituição incerta:** não está claro se o medo de substituição é maior em quem já domina IA (vê os limites) ou em quem usa pouco (vê como ameaça abstrata); também não está claro se muda entre quem já está empregado e quem busca o primeiro emprego.
- **Peso da classe social na desinformação:** não está claro se a dificuldade de identificar fake news e a preocupação ética variam por classe social/escolaridade, nem se jovens com conectividade limitada precisam de linguagem instrucional diferente.
- **Prioridade do comprador B2B incerta:** não está claro se empresas priorizam letramento ético ou majoritariamente ROI/produtividade — pode haver diferença entre startups e empresas consolidadas.
- **Canal de aprendizagem incerto:** não está claro se o público prefere aprender em formato corporativo (top-down) ou informal (redes sociais/chatbots) — risco de atrito entre canal de distribuição e hábito real de consumo.
- **Gap de gênero não confirmado no Brasil:** a suposição de gap de confiança de até 45% em mulheres jovens vem de fonte internacional antiga (Forbes, 2017) — ainda sem dado brasileiro equivalente.

Essas incertezas são as perguntas que o roteiro de entrevistas (plano de pesquisa, prazo 18/08/2026) foi desenhado para responder.

## 9. Hipóteses de persona relacionadas às entrevistas

Cada hipótese ligada ao público/persona já está conectada a uma pergunta específica do roteiro de entrevistas:

| Hipótese | Bloco da entrevista | Pergunta-base |
|---|---|---|
| H01 — Autonomia e medo | Usuário final | "Houve alguma situação recente em que a IA fez você se sentir mais seguro ou mais inseguro sobre seu trabalho?" |
| H02 — Shadow AI e governança | TI/Segurança + Usuário final | "Conte sobre o caso mais recente em que um colaborador usou IA fora do processo aprovado..." |
| H09 — Adoção efetiva | Abertura + RH/T&D | "Quando foi a última vez que você usou alguma IA no trabalho? Pode me contar o que precisava fazer, passo a passo?" |
| H10 — Aplicação no trabalho | Usuário final | "Conte sobre a última tarefa em que você pensou em usar IA, mas não usou ou desistiu no meio." |
| H11 — Transferência de aprendizagem | Usuário final + RH/T&D | "Qual foi o último curso, treinamento ou orientação sobre IA que você recebeu? O que mudou no seu trabalho na semana seguinte?" |
| H12 — Mensuração e ROI | RH/T&D | "Quais indicadores vocês usaram na última decisão de renovar ou interromper um programa de T&D?" |
| H13 — Liderança e processo | Gestor | "Conte sobre a última vez em que sua equipe tentou incorporar IA a um processo." |
| H14 — Função e senioridade | Abertura + Usuário final | "Quais tarefas da sua função parecem boas candidatas para IA e quais você não delegaria?" |
