# Personas ISS-26

> **Status: personas consolidadas** — construídas sobre as 8 entrevistas de discovery (E01–E08) realizadas até 18/08/2026 e registradas na aba "Registro de Entrevistas" do [plano de pesquisa](https://docs.google.com/spreadsheets/d/1MFkOowUgKIvRyEkFJnyY9c-BtAgwYpFoMXgxHOwj0Gs/edit).
>
> Este documento substitui a [proto-persona](./proto-persona-iss.md) como referência de público para o fechamento do primeiro diamante. A proto-persona permanece no repositório como registro do estado pré-entrevistas.
>
> **Formato:** segue o padrão de personas do relatório de discovery do Labs Rouanet — seção "O Usuário" (Perfil, Objetivos e Necessidades, Dores, Motivações e Comportamentos) seguida de Job-to-be-Done.

## Escopo

Duas personas seguem adiante. As demais foram descopadas nesta rodada:

| # | Persona | Numeração na planilha | Situação |
|---|---|---|---|
| 1 | Head de Aprendizagem Corporativa (Marina) | 1 | **Segue** — consolidada (E02 + E08) |
| 2 | Colaborador Autodidata (Rafael) | 4 | **Segue** — consolidada (E01 + E05 + E06) |
| — | TI / Segurança / Governança | 2 | Descopada no decision gate. E03 e E04 permanecem no registro de entrevistas. |
| — | Gestor de Área | 3 | Descopada — sustentada por uma única entrevista (E07), nunca saiu de provisória. |

As citações trazem o ID da entrevista (E01–E08) para rastreabilidade.

---

## O Usuário

### 1. Persona: Head de Aprendizagem Corporativa (RH/T&D)

*Base de evidência: E02 (RH/People, consultoria pequena) + E08 (Coordenadora de educação corporativa, grande porte). Origem: evolução da proto-persona "Ana Beatriz — Gerente de RH". Duas entrevistas convergentes nos pontos centrais.*

**Perfil:** Marina. Coordenadora/head de educação corporativa, atuando em contextos que vão de consultorias pequenas a empresas de grande porte. Responsável pela capacitação do time e pela governança dos dados de pessoas. Não é necessariamente usuária intensiva de IA na própria rotina. Faixa etária não registrada nas entrevistas.

- **Objetivos e Necessidades:** Busca provar o valor da capacitação em termos que o negócio entenda — transformar "aprendizado contínuo" num KPI que se sustente, em vez de taxa de conclusão, já que "deixou o vídeo rodando" não significa aprendizado (E08). Precisa medir aplicação real no trabalho, não adesão. Precisa também de um caminho para transformar o uso não homologado de IA em prática oficial, em vez de proibir (E02).
- **Dores (Pain Points):** Mensurar ROI de treinamento é "o maior tabu organizacional" — é mais fácil cancelar uma iniciativa do que provar seu impacto (E02). Não consegue enxergar como as pessoas realmente usam IA no dia a dia: "eu não consigo avaliar como vocês usam no dia a dia" (E02); em E08, gasta horas puxando dados manualmente no Copilot porque NPS e turnover não refletem a realidade. Vazamento de dados por IA não homologada é risco já vivido, não hipotético — CPF e salários subidos numa IA pessoal, descobertos pelo estilo de resposta típico de IA na mensagem ao gestor (E02). Fricção de orçamento e aprovação mata iniciativas de capacitação mais do que falta de conteúdo ou de engajamento (E02). E a IA que ela usa entrega conteúdo raso e com muitos erros, de modo que o refino manual continua consumindo tempo considerável (E08).
- **Motivações e Comportamentos:** Acredita em gamificação como caminho de engajamento e tem precedente próprio — a "Jornada IALLOS", com quiz, certificação, ranking e premiação em voucher, e um jogo de tabuleiro presencial sobre IA jogado por equipes espalhadas, com alto engajamento e hoje em adaptação para rodar dentro de uma plataforma de aprendizagem (E08). Usa IA para gerar primeiras versões — esqueletos de treinamento, atas e transcrições automáticas de reunião — e sempre revisa manualmente (E08). Quando percebe alucinação, corrige o rumo da resposta em vez de abandonar a ferramenta (E02). Prefere formatos leves, curtos e síncronos (E08). *Atenção: em E08 ela afirma "não estou fazendo nada, preciso aprender a usar o Copilot" enquanto descreve uso recorrente — o gap é de autopercepção, não de adoção.*

### 2. Persona: Colaborador Autodidata (usuário geral)

*Base de evidência: E01 (Analista júnior/QA, grande porte) + E05 (compositor/artista independente) + E06 (Data Engineer Jr, consultoria técnica). Origem: reancoragem da proto-persona "Gabriel — Universitário de Baixa Renda" na evidência real de colaborador/usuário final. É a base mais robusta e diversa das duas, com o mesmo padrão em contextos de trabalho bem diferentes.*

**Perfil:** Rafael, 18–30 anos. Colaborador individual, de júnior a pleno, em contextos que vão de grande empresa a trabalho autônomo. Aprendeu a usar IA sozinho, sem curso formal.

- **Objetivos e Necessidades:** Quer ganhar autonomia e velocidade em tarefas pontuais sem depender de terceiros. Usa a IA como amplificador de inteligência para criar ferramentas que otimizam o próprio processo de trabalho (E05).
- **Dores (Pain Points):** A confiança tem limite claro e explícito — quando a tarefa exige validação de qualidade ou toca infraestrutura crítica, o controle manual volta (E01: teste automatizado de API reprovado pela equipe e refatoração abandonada por alucinação; E06: recusa deliberada de usar IA em mudança de infraestrutura crítica). Excesso de confiança da IA em soluções incorretas e consumo excessivo de tokens prejudicam a produtividade quando se tenta sair do escopo pontual (E05). Há ambivalência sob prazo: seguro para entender código rápido, inseguro para depender da IA sob prazo apertado sem entendimento completo (E06). Treinamento formal não resolve — aprendeu 100% fazendo (E06) e acompanha releases e referências por conta própria (E05).
- **Motivações e Comportamentos:** Cria uma segmentação pessoal e explícita de onde confiar: sim para geração de código, monitoramento de logs e entendimento de código desconhecido; não para infraestrutura crítica (E06). Quando a IA falha ou alucina, volta ao método manual ou pede ajuda a um colega mais experiente — não insiste sozinho (E01, E05). Não delega trabalho criativo, mantendo a execução artística humana mesmo conhecendo ferramentas de geração (E05). Usa IA também fora do trabalho, para desenvolvimento próprio: preparou-se para uma entrevista de emprego com IA e saiu mais confiante, não menos (E01).

---

## Job-to-be-Done (JTBD)

### 1. Persona: Head de Aprendizagem Corporativa (Marina)

**O "Job":** Provar, com evidência, que o investimento em capacitação muda o comportamento no trabalho — e não apenas a taxa de conclusão.

- **Job Funcional:** Medir aplicação real do aprendizado no dia a dia, não adesão nem conclusão.
- **Job Funcional:** Transformar uso não homologado de IA em prática oficial e segura, sem recorrer à proibição.
- **Job Funcional:** Produzir números apresentáveis à diretoria sem depender de coleta manual.
- **Job Emocional:** Deixar de ser a área que não consegue defender o próprio orçamento — sair da posição de "tabu organizacional".
- **Job Social:** Sustentar programas que as pessoas realmente querem fazer (gamificação, certificação, premiação, disputa saudável) e que a liderança reconheça.

### 2. Persona: Colaborador Autodidata (Rafael)

**O "Job":** Resolver a tarefa mais rápido sem perder o controle sobre a qualidade do que entrega.

- **Job Funcional:** Destravar dúvidas técnicas pontuais e entender código desconhecido em minutos, sem depender de outra pessoa.
- **Job Funcional:** Automatizar a parte repetitiva do próprio fluxo (testes, scripts, monitoramento de logs) mantendo revisão humana.
- **Job Emocional:** Sentir-se mais capaz e autônomo, não substituível — a experiência real com IA aumentou a segurança dele, não o medo.
- **Job Social:** Continuar podendo recorrer a colegas mais experientes quando a IA falha, sem que isso pareça incompetência.
- **Job de Contexto:** Aprender no próprio ritmo, fazendo, sem passar por curso formal.

---

## Padrões transversais

Padrões que atravessam as duas personas e se mostraram mais fortes do que diferenças de cargo. Referenciam todas as 8 entrevistas, inclusive as de perfis descopados — a evidência continua válida mesmo onde a persona não seguiu.

1. **A confiança na IA é por tarefa, não geral.** Existe uma linha pessoal clara entre o que se delega à IA (tarefas repetitivas, suporte técnico pontual, geração de código limitada) e o que não se delega (validação de qualidade, infraestrutura crítica, trabalho criativo) — E01, E05, E06.
2. **A maturidade da empresa pesa mais que o papel da pessoa.** Empresas "AI first" (E01, E07) têm governança e treinamento estruturados; empresas menos maduras dependem de iniciativa individual e ficam mais expostas a shadow AI.
3. **Shadow AI é quase universal — a diferença é como a empresa reage.** Em vez de reprimir, algumas empresas absorvem a iniciativa e a tornam oficial (E02: vira ferramenta homologada; E07: o colaborador vira "champion" interno). Insight de produto: o ISS pode se posicionar como o caminho dessa absorção, não como fiscalização.
4. **Medir impacto/ROI é o maior ponto cego, independente do cargo.** E02 chama de "o maior tabu organizacional"; E07 admite ter só percepções indiretas; E08 puxa dados manualmente porque as métricas disponíveis não refletem a realidade. Nenhuma das 8 entrevistas produziu uma métrica real de uso ou impacto.
5. **Aprendizado autodidata é preferido a treinamento formal.** E01 (upskilling pessoal), E05 (acompanha releases por conta própria), E06 (aprender fazendo, 100% autodidata). Tensiona diretamente qualquer proposta apoiada apenas em programa formal (H11).
6. **Gap "acha que não usa, mas usa".** A responsável por desenhar o treinamento de IA de toda a empresa diz que "não está fazendo nada" com IA e descreve, na mesma entrevista, uso operacional recorrente de Copilot (E08). O gap não é de adoção, é de autopercepção.

---

## Limitações da amostra

Registradas para acompanhar as personas em qualquer uso downstream (slides, briefing de MVP, backlog):

- **8 entrevistas, das quais 5 sustentam as duas personas que seguem.** Marina se apoia em 2 (E02, E08); Rafael em 3 (E01, E05, E06).
- **Nenhum participante com uso pouco frequente, abandono ou dificuldade de aplicação** — critério previsto na distribuição da amostra e não cumprido. É justamente o perfil que testaria H10 e H11 pelo lado negativo.
- **Não houve priorização de empresas médias e grandes**, também prevista e não cumprida.
- **Nenhuma métrica real de uso ou impacto foi coletada** — o ponto cego de mensuração aparece nas entrevistas como relato, não como dado.
- **A proto-persona "Gabriel" (estudante universitário de baixa renda, consumo cultural) segue sem qualquer validação.** As 8 entrevistas são todas de profissionais em contexto de trabalho. Se esse público continuar estratégico para o ISS, precisa de uma rodada própria.
- **E04 (banco de grande porte, "AI first" maduro) é outlier de mercado** e não representa o estado típico do público-alvo — relevante se TI/Segurança voltar ao escopo.
