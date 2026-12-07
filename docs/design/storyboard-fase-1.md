# Storyboard da Fase 1

> Espelha o [Mini-GDD da Fase 1](https://drive.google.com/file/d/1SLMiYhJ2GEIHOkPO_k8jT2XHy3A-qyot/view), que é a fonte oficial. O Drive prevalece.
>
> Base: o [roteiro de 09/11](https://drive.google.com/file/d/1sHaNHyqYc8EVodoa0yCrirjKhjrTeAKC/view) e o jogo depois dos PRs [#318](https://github.com/bolder42/desconfia/pull/318) e [#322](https://github.com/bolder42/desconfia/pull/322). Aguarda aprovação da PO na [#282](https://github.com/bolder42/desconfia/issues/282).

O storyboard mostra a sequência de cenas da Fase 1, do carregamento do jogo à passagem para a Fase 2. As cenas do roteiro mantêm o ID dele. Cenas que só existem no jogo ganham uma letra no ID, como F1-03A.

## Status

- **Feito:** o jogo faz o que o roteiro pede. Borda contínua verde.
- **Difere:** o jogo tem a cena, mas diferente do roteiro. Borda contínua laranja, com "difere" no quadro.
- **Pendente:** a cena não existe no jogo e tem issue aberta. Borda tracejada cinza, com a issue no quadro.
- **Sem issue:** a cena não existe no jogo e nenhuma issue cobre a cena. Borda tracejada vermelha.

## Diagramas

O storyboard tem dois diagramas. O primeiro cobre o escritório até a entrada no Arquivo Interno. O segundo cobre os quatro andares e o encerramento.

### Escritório

```mermaid
flowchart TB
  classDef feito fill:#e6f4ea,stroke:#1e7e34,color:#0b2e13
  classDef difere fill:#fff4e5,stroke:#b26a00,color:#3d2400
  classDef pendente fill:#f1f3f5,stroke:#868e96,stroke-dasharray:6 4,color:#343a40
  classDef semissue fill:#fdecea,stroke:#c92a2a,stroke-dasharray:6 4,color:#5c0f0f
  classDef conector fill:#ffffff,stroke:#adb5bd,color:#495057

  e0["Início · tela de carregamento"]:::feito
  e1["F1-00A Cidade e título<br/>sem issue"]:::semissue
  e2["F1-00B Plantão na TV<br/>sem issue"]:::semissue
  e3["F1-01 Briefing do Rodrigo<br/>4 falas · difere"]:::difere
  e4["F1-01A Marli vai ao computador"]:::feito
  e5["F1-02 Terminal da Sof-IA<br/>alerta e Missão 1 · difere"]:::difere
  e6["F1-02A Pedido e rascunho da Sof-IA"]:::feito
  e7["F1-02B Dúvida da Marli e análise"]:::feito
  out(["Segue no diagrama do Arquivo Interno"]):::conector

  e0 -->|tela some| e3
  e0 -.->|proposta do roteiro| e1
  e1 -.-> e2
  e2 -.-> e3
  e3 -->|última fala ou ESC| e4
  e4 -->|E no computador| e5
  e5 -->|Abrir terminal · Enviar pedido| e6
  e6 -->|Algo aqui parece estranho…| e7
  e7 -->|Entrar no Arquivo Interno · círculo| out
```

### Arquivo Interno e encerramento

```mermaid
flowchart LR
  classDef feito fill:#e6f4ea,stroke:#1e7e34,color:#0b2e13
  classDef difere fill:#fff4e5,stroke:#b26a00,color:#3d2400
  classDef pendente fill:#f1f3f5,stroke:#868e96,stroke-dasharray:6 4,color:#343a40
  classDef semissue fill:#fdecea,stroke:#c92a2a,stroke-dasharray:6 4,color:#5c0f0f
  classDef conector fill:#ffffff,stroke:#adb5bd,color:#495057

  in(["Vem do escritório"]):::conector

  subgraph A12["Andares 1 e 2"]
    direction TB
    a1["F1-03 Andar 1 · Sof-IA apresenta o arquivo<br/>difere · #286"]:::difere
    a2["F1-03A Interruptores"]:::feito
    a3["F1-04 Terminal de Instrução"]:::feito
    a4["F1-04A Andar 2 · quiosque no carregador"]:::feito
    a5["F1-05 Terminal de Evidência"]:::feito
    a1 -->|fim da fala · missão no HUD| a2
    a2 -->|interruptor certo · terminal liga| a3
    a3 -->|pedido certo · portal sobe| a4
    a4 -->|carregador certo| a5
  end

  subgraph A34["Andares 3 e 4"]
    direction TB
    b1["F1-05A Andar 3 · bateria na tomada"]:::feito
    b2["F1-06 Terminal de Verificação<br/>4 trechos · difere"]:::difere
    b2t["F1-06B Elevador pede 3 tokens<br/>Sof-IA explica"]:::feito
    b3["F1-06A Andar 4"]:::feito
    b4["F1-07 Terminal de Supervisão · REVISAR"]:::feito
    b5["F1-07A Retorno ao chat · relatório revisado<br/>difere · #290"]:::difere
    b1 -->|bateria certa| b2
    b2 -->|4 trechos e 3 tokens · portal sobe| b3
    b2 -.->|menos de 3 tokens| b2t
    b2t -->|3 tokens coletados · portal sobe| b3
    b3 -->|fim da fala · Sof-IA gasta 3 tokens · terminal liga| b4
    b4 -->|Registrar decisão| b5
  end

  subgraph FIM["Encerramento"]
    direction TB
    f1["F1-07B Despedida<br/>da Sof-IA"]:::feito
    f2["F1-07C Painel de resultado e conquista<br/>difere · #290"]:::difere
    f3["F1-07D Volta ao escritório"]:::feito
    f4["F1-08 Entrega ao Rodrigo e último alerta<br/>pendente · #286 #291"]:::pendente
    f5["TR-01 Apagão e passagem à Fase 2<br/>pendente · #291"]:::pendente
    f1 -->|última fala| f2
    f2 -->|Retornar para o escritório · círculo| f3
    f3 -.-> f4
    f4 -.-> f5
  end

  tok["Tokens no percurso<br/>coleta e regra do andar 4 · difere<br/>saldo entre fases · #288"]:::difere

  in -->|círculo abre no andar 1| A12
  A12 -->|conexões certas · portal sobe| A34
  A34 -->|Concluir| FIM
  tok -.- A12
  tok -.- A34

  style A12 fill:#f8f9fa,stroke:#adb5bd
  style A34 fill:#f8f9fa,stroke:#adb5bd
  style FIM fill:#f8f9fa,stroke:#adb5bd
```

## Mapa de cenas

| ID | Cena | Gatilho de entrada | Condição de saída | Próxima | Status |
|---|---|---|---|---|---|
| Início | Tela de carregamento | Abrir o jogo | A tela some, depois de no mínimo 5 segundos | F1-01 | Feito |
| F1-00A | Cidade e título | Novo jogo, pela proposta do roteiro | Fim da animação | F1-00B | Sem issue |
| F1-00B | Plantão na TV do escritório | Fim de F1-00A, pela proposta do roteiro | Fim da notícia | F1-01 | Sem issue. Hoje a notícia aparece como alerta no terminal, em F1-02 |
| F1-01 | Briefing do Rodrigo | A tela de carregamento some, uma vez por partida | ESPAÇO na última das 4 falas, ou ESC | F1-01A | Difere. Usa as 4 falas do Lovable, sem a notificação "Solicitação urgente" e sem a cartela de objetivo |
| F1-01A | Marli vai ao computador | Fim do briefing | E perto do computador | F1-02 | Feito |
| F1-02 | Terminal da Sof-IA | E no computador | Botão "Abrir terminal Sof-IA" | F1-02A | Difere. Terminal em tela cheia, com o alerta de notícias e o card da Missão 1. A conversa avança por botões |
| F1-02A | Pedido e rascunho da Sof-IA | Botões "Abrir terminal Sof-IA" e "Enviar pedido" | Botão "Algo aqui parece estranho…" | F1-02B | Feito |
| F1-02B | Dúvida da Marli e análise | Botão "Algo aqui parece estranho…" | Botão "Entrar no Arquivo Interno". O círculo fecha | F1-03 | Feito |
| F1-03 | Andar 1: Sof-IA apresenta o Arquivo Interno | O círculo abre no andar 1 | Fim das 8 falas. A missão Andar 1 entra no HUD | F1-03A | Difere. As falas não são as do roteiro. Revisão na #286 |
| F1-03A | Andar 1: interruptores | Missão Andar 1 ativa | Interruptor da cor certa. O terminal de Instrução liga | F1-04 | Feito |
| F1-04 | Terminal de Instrução | E no terminal ligado | Um bloco certo em cada campo. O portal para o andar 2 abre | F1-04A | Feito |
| F1-04A | Andar 2: quiosque no carregador | Marli sobe pelo portal e ouve a Sof-IA | Quiosque solto perto do carregador certo | F1-05 | Feito |
| F1-05 | Terminal de Evidência | E no terminal carregado | Quatro conexões certas. O portal para o andar 3 abre | F1-05A | Feito |
| F1-05A | Andar 3: bateria na tomada | Marli sobe pelo portal e ouve a Sof-IA | Bateria certa na tomada | F1-06 | Feito |
| F1-06 | Terminal de Verificação | E no terminal com bateria | Quatro trechos resolvidos. O portal para o andar 4 abre e leva a Marli com 3 tokens coletados | F1-06A, ou F1-06B com menos de 3 tokens | Difere. O jogo tem 4 trechos, com 1 que confere, como decidido na daily de 11/11. O roteiro tem 3 |
| F1-06B | Elevador pede tokens | Seta para cima ou E no elevador do andar 3 com menos de 3 tokens | A Sof-IA aparece ao lado do elevador e diz que gastou os tokens dela. A Marli junta 3 tokens nos andares 1 a 3 e volta | F1-06A | Feito |
| F1-06A | Andar 4 | Marli sobe pelo portal | Fim das 6 falas. A Marli sobe pelas plataformas e aciona o interruptor no alto do andar. A Sof-IA gasta 3 tokens e o terminal de Supervisão liga | F1-07 | Feito |
| F1-07 | Terminal de Supervisão | E no terminal | Decisão REVISAR registrada | F1-07A | Feito |
| F1-07A | Retorno ao chat | Decisão REVISAR | Botão "Concluir" | F1-07B | Difere. As correções aparecem sobre o relatório inicial. O roteiro pede tela dividida e o relatório revisado F1-CONT-03. Revisão na #290 |
| F1-07B | Despedida da Sof-IA | Terminal fechado com a fase concluída | Fim das 3 falas, ou ESC | F1-07C | Feito |
| F1-07C | Painel de resultado e conquista | Fim da despedida | Botão "Retornar para o escritório" | F1-07D | Difere. Mostra "Fase concluída", pontos e estrelas. O roteiro pede "MISSÃO CONCLUÍDA • RELATÓRIO VALIDADO" e o saldo de tokens. Revisão na #290 |
| F1-07D | Volta ao escritório | O círculo fecha no Arquivo Interno e abre no escritório | O briefing não toca de novo. O computador reabre o terminal em F1-02 | F1-08 | Feito |
| F1-08 | Entrega ao Rodrigo e último alerta | Confirmar o relatório final, pela proposta do roteiro | Fim do diálogo e do alerta | TR-01 | Pendente, #286 e #291 |
| TR-01 | Apagão e passagem à Fase 2 | Fim de F1-08 | Controle entregue em F2-00 | F2-00 | Pendente, #291. Detalhe no Mini-GDD da Fase 2 |
| Tokens | Tokens no percurso | Contato com o token no mapa, pela seção 5.7 do roteiro | Saldo no HUD, abaixo das estrelas | Nenhuma | Difere. A coleta segue a seção 5.7, com dois tokens em cada um dos andares 1 a 3. O roteiro guarda os tokens para a Fase 2. No jogo, o elevador do andar 3 pede 3 tokens, e a Sof-IA gasta 3 no terminal de Supervisão. O saldo no fim da fase fica na #290, e a passagem à Fase 2 fica na #288 |

## Como gerar as imagens

O Google Docs não mostra Mermaid. As imagens do Mini-GDD saem dos dois blocos acima.

1. Na raiz do repositório, rode `npx -p @mermaid-js/mermaid-cli@11.17.1 mmdc -i docs/design/storyboard-fase-1.md -o /tmp/storyboard.md -e png -s 2 -w 2200 -b white`.
2. O comando gera `/tmp/storyboard-1.png`, com o escritório, e `/tmp/storyboard-2.png`, com o Arquivo Interno.
3. Troque as imagens no Mini-GDD e suba o arquivo no Drive como nova versão, em Gerenciar versões. O link continua o mesmo.
