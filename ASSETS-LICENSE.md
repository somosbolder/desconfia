# Licença dos assets do DesconfIA

Este arquivo define os termos dos arquivos de mídia e de conteúdo do jogo. Eles ficam em `front/public/assets/`, em `front/public/images/` e no `front/public/favicon.ico`. A licença MIT do [LICENSE](./LICENSE) cobre só o código e não vale para esses arquivos.

A [matriz de assets](./docs/tecnico/matriz-de-assets.md) registra autor, fonte, licença, veredito e evidência de cada arquivo. O [CREDITS.md](./CREDITS.md) traz o texto de crédito. Os caminhos abaixo partem de `front/public/`.

## Resumo

- Os assets feitos pela equipe do DesconfIA usam a CC BY 4.0. Quem reusa dá o crédito.
- Os assets que vieram do Guardião da Cultura também usam a CC BY 4.0, com o crédito do Guardião.
- Os assets de terceiros seguem a licença de cada autor: CC BY 4.0, Apache 2.0 ou CC0.
- Quatro sons têm termos próprios e ficam fora da CC BY 4.0. Três são da Pixabay e um é de Leohpaz.
- O nome DesconfIA e o ícone da mariposa não são licenciados. O [NOTICE](./NOTICE) explica.

## 1. Assets originais do DesconfIA

A equipe do DesconfIA fez estes arquivos. Eles estão sob a [Creative Commons Atribuição 4.0 Internacional](./LICENSES/CC-BY-4.0.txt), a CC BY 4.0.

- **Arte em pixel:** sprites, retratos, insígnias, telas de carregamento, tilesets e animações. A equipe usou o Aseprite e o PixelLab. O PixelLab gera imagens com IA. Os [termos do PixelLab](https://www.pixellab.ai/termsofservice), atualizados em 30/10/2026, deixam com a pessoa usuária a propriedade das imagens e permitem distribuí-las.
- **Sons do chefe:** os arquivos `assets/sound/sfx/boss.*.mp3` foram sintetizados por código em Python, com numpy.
- **Músicas:** `assets/sound/music/level1.mp3` e `assets/sound/music/boss.mp3` também foram sintetizadas por código em Python, com numpy.
- **Vídeos da história:** a arte foi feita com Aseprite e PixelLab, e a trilha foi sintetizada por código. O `assets/videos/Introducao_fase_1.mp4` também toca o `phone.ring.mp3` da Pixabay, que segue a seção 5.
- **Vídeos do tutorial:** os arquivos de `assets/videos/tutorial/` gravam a tela do próprio jogo.
- **Conteúdo das fases:** falas, terminais, reparos e configurações em `assets/data/`, e os mapas em `assets/maps/*/map.json`.

Parte da arte mistura trabalho da equipe com assets de terceiros. O tileset do escritório usa tiles do Guardião, como diz a seção 2. Os interruptores de `assets/misc/switch/` adaptam um pacote de Jan Schneider, como diz a seção 3.

Quem compartilha ou adapta esses arquivos, para qualquer fim, dá este crédito:

> DesconfIA, equipe do DesconfIA, CC BY 4.0

A regra vale também para conteúdo adaptado. Quem reescreve as falas ou os terminais de `assets/data/` e publica o resultado faz uma adaptação, e o crédito continua.

## 2. Assets do Guardião da Cultura

Estes arquivos vieram do Guardião da Cultura, que publica a própria arte sob a CC BY 4.0.

- `assets/player/animations/climbing.png`, `carrying_north_walk.png`, `carrying_south_walk.png` e `carrying_south_idle.png`
- `assets/misc/exclamation.png`, `star.png`, `gold_star.png` e `interactive_hint_key.png`

A matriz de assets explica por que o `interactive_hint_key.png` está nesta seção.

O tileset do escritório, `assets/maps/office-mvp/spritesheet.png`, é da equipe do DesconfIA. A lua e o céu estrelado dele são tiles do tileset do Teatro Amazonas, do Guardião, com as cores trocadas. Por isso o arquivo leva o crédito do Guardião junto com o do DesconfIA.

O crédito segue o texto que o Guardião pede:

> Guardião da Cultura — Labs de Games / 42 Rio — CC BY 4.0

## 3. Assets de terceiros com crédito obrigatório

| Arquivo | Autor | Licença |
|---|---|---|
| `assets/sound/sfx/object.drop_5.mp3` | [Heavy object drop, de mokasza, no Freesound](https://freesound.org/s/810170/) | [CC BY 4.0](./LICENSES/CC-BY-4.0.txt) |
| `assets/misc/switch/`, todos os arquivos | [2D - Puzzle Elements, de Jan Schneider, no itch.io](https://jan-schneider.itch.io/color-switches) | [CC BY 4.0](./LICENSES/CC-BY-4.0.txt) |
| `images/etiqueta/icon-text-to-speech.svg` | [text_to_speech, do Material Symbols do Google](https://github.com/google/material-design-icons/blob/master/symbols/web/text_to_speech/materialsymbolsoutlined/text_to_speech_24px.svg) | [Apache 2.0](./LICENSES/Apache-2.0.txt) |

A equipe do DesconfIA trocou as cores dos interruptores. O ícone de leitura em voz alta muda o tamanho e a cor do original. O texto de crédito de cada arquivo está no CREDITS.md.

## 4. Assets de terceiros sem obrigação

Estes sons são da [Kenney](https://kenney.nl/) e estão sob a [CC0 1.0](./LICENSES/CC0-1.0.txt), que dispensa crédito. O CREDITS.md cita a Kenney mesmo assim.

- `assets/sound/sfx/puzzle.error.mp3` e `score.ogg`
- `assets/sound/sfx/star_sound.mp3`, `badge.unlock.mp3`, `player.footstep.ogg` e `object.drag_loop.mp3`
- `assets/sound/sfx/object.drop_1.mp3`, `object.drop_2.mp3`, `object.drop_3.mp3` e `object.drop_4.mp3`

O `object.drag_loop.mp3` é um som da Kenney transformado em loop com o TunePocket Loop Maker.

## 5. Assets com termos próprios

Estes arquivos ficam fora da CC BY 4.0. A licença de cada um não permite relicenciá-lo.

- **Pixabay:** `assets/sound/music/office-ambience.mp3`, `assets/sound/music/level2.mp3` e `assets/sound/sfx/phone.ring.mp3`, também tocado dentro do `assets/videos/Introducao_fase_1.mp4`. A [Pixabay Content License](https://pixabay.com/service/license-summary/) permite usar os sons dentro do jogo, sem crédito obrigatório. Ela não permite vender ou distribuir um arquivo sozinho, sem alteração. Quem quer só o som baixa o arquivo na Pixabay.
- **Leohpaz:** `assets/sound/sfx/player.jump.wav` vem da demo gratuita do [90 Retro Player Movement SFX](https://leohpaz.itch.io/90-retro-player-movement-sfx). Os termos da página permitem usar o pacote em projetos, com crédito opcional. Eles proíbem vender ou distribuir o pacote, nas palavras do autor: "You may not sell it or distribute this asset pack for free".

## 6. O que não é licenciado

O nome DesconfIA e o ícone da mariposa, em `favicon.ico`, são marcas de Instituto 42 Rio. Os nomes Instituto 42 Rio e Bolder são marcas dos seus donos. Nenhum desses itens entra na CC BY 4.0 nem na licença MIT. O [NOTICE](./NOTICE) diz o que um fork precisa trocar.

## 7. Como manter os créditos em dia

Todo PR que adiciona, troca ou remove um arquivo em `front/public/` atualiza a matriz de assets e o CREDITS.md no mesmo PR. Um arquivo só entra com autor, fonte, licença e evidência registrados.
