# Changelog

As mudanças relevantes de cada release do DesconfIA ficam neste arquivo.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), e as versões seguem o [Semantic Versioning](https://semver.org/lang/pt-BR/). O processo de release está em [VERSIONING.md](./VERSIONING.md).

## [0.3.0] - 2026-10-27

### Adicionado

- Gravação das sessões no PostHog, com a imagem do jogo, na [#247](https://github.com/bolder42/desconfia/issues/247)
- Erros de JS não tratados chegam ao Error Tracking do PostHog, na [#247](https://github.com/bolder42/desconfia/issues/247)
- Tempo de cada andar e de cada reparo nos eventos do PostHog, na [#247](https://github.com/bolder42/desconfia/issues/247)
- O endereço `/game?participante=P03` liga a sessão ao participante P03 no PostHog, na [#247](https://github.com/bolder42/desconfia/issues/247)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)

## [0.2.1] - 2026-10-23

### Removido

- Sons herdados sem licença ou sem uso comercial liberado, que o jogo carregava sem tocar, na [#142](https://github.com/bolder42/desconfia/issues/142) e na [#143](https://github.com/bolder42/desconfia/issues/143)
- Sprite de interrogação herdado, que o jogo carregava sem desenhar, na [#145](https://github.com/bolder42/desconfia/issues/145)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)

## [0.2.0] - 2026-10-21

### Adicionado

- Música em loop no escritório e no Arquivo Interno
- Falas da Marli e da Maria na Fase 1
- Favicon com o ícone da mariposa

### Alterado

- Ajustes na Maria, na Marli e nos elevadores do Arquivo Interno
- A homologação abre em https://staging.desconf-ia.com

### Corrigido

- Os diálogos, as confirmações e os avisos abrem fora de HTTPS, na [#208](https://github.com/bolder42/desconfia/issues/208)
- O início do jogo e a conclusão da fase geram um evento cada no PostHog, na [#197](https://github.com/bolder42/desconfia/issues/197)

### Problemas conhecidos

- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)

## [0.1.0] - 2026-10-21

Primeira versão jogável da Fase 1.

### Adicionado

- Escritório como fase inicial, com a conversa com a Maria no computador
- Arquivo Interno com quatro andares, cada um com um desafio e um reparo: Instrução, Evidência, Verificação e Supervisão
- Tela de resultado com pontuação, estrelas e rubrica
- Insígnia da Fase 1, salva no navegador

### Problemas conhecidos

- Os diálogos não abrem fora de HTTPS, na [#208](https://github.com/bolder42/desconfia/issues/208)
- Os eventos de início do jogo e de conclusão da fase saem duplicados no PostHog, na [#197](https://github.com/bolder42/desconfia/issues/197)
- Os Fragmentos de Contexto ainda não existem, na [#105](https://github.com/bolder42/desconfia/issues/105)
- Parte dos sons e ícones ainda vem do gameplate, na [#132](https://github.com/bolder42/desconfia/issues/132)
