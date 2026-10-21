# Créditos dos assets

Este arquivo lista a origem e a licença dos assets em `front/public/`. Os caminhos abaixo partem dessa pasta.

## Assets originais do DesconfIA

A equipe do DesconfIA produziu estes arquivos e os licencia sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

- Crédito: `DesconfIA, equipe do DesconfIA, CC BY 4.0`
- Arquivos:
  - `assets/badges/primeira-manutencao.png`, a insígnia de conclusão da Fase 1
  - `favicon.ico`, o ícone da mariposa na aba do navegador

## Assets de terceiros adicionados no DesconfIA

### Office Ambience

- Arquivo: `assets/sound/music/office-ambience.mp3`
- Uso: som ambiente em loop no escritório, a fase `office`
- Crédito: `Office Ambience por Dean-Raul_DiArchangeli, publicado por freesound_community no Pixabay`
- Fonte: https://pixabay.com/sound-effects/city-office-ambience-6322/
- Licença: [Pixabay Content License](https://pixabay.com/service/license-summary/)

### Suspense Sci Fi Underscore Music Loop

- Arquivo: `assets/sound/music/suspense-sci-fi.mp3`
- Uso: música em loop no arquivo, a fase `level_01`
- Crédito: `Suspense Sci Fi Underscore Music Loop por Cyberwave-Orchestra`
- Fonte: https://pixabay.com/pt/music/ambiente-suspense-sci-fi-underscore-music-loop-300215/
- Licença: [Pixabay Content License](https://pixabay.com/service/license-summary/)

## Assets herdados do gameplate

Os arquivos desta seção vieram do `Labs-de-Games/gameplate`, commit `8376df17`. A licença MIT do gameplate cobre só o código-fonte. Os termos de cada asset estão no [`ASSETS-LICENSE.md`](https://github.com/Labs-de-Games/guardiao-da-cultura/blob/develop/ASSETS-LICENSE.md) do gameplate. A origem de cada arquivo está na [matriz de assets](https://github.com/Labs-de-Games/guardiao-da-cultura/blob/develop/docs/en/notes/oss/asset-matrix.md) do gameplate.

Cada arquivo herdado foi comparado byte a byte com o gameplate. Os créditos seguem o texto do gameplate sem alteração.

A seção sai do arquivo quando o último asset herdado for substituído.

### Assets de terceiros

#### Heavy object drop

- Arquivos: `assets/sound/sfx/object.drop_1.mp3` a `object.drop_5.mp3`
- Crédito: `Heavy object drop por mokasza`
- Fonte: https://freesound.org/s/810170/
- Licença: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

#### Arrow keys

- Arquivo: `assets/misc/interactive_hint_key.png`
- Crédito: `arrow keys por b farias do Noun Project`
- Fonte: https://thenounproject.com/icon/arrow-keys-1100214/
- Licença: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

#### 90 Retro Player Movement SFX

- Arquivos: `assets/sound/sfx/player.jump.wav`, `player.land.wav`
- Crédito: `Pulo por Leohpaz`
- Fonte: https://leohpaz.itch.io/90-retro-player-movement-sfx
- Licença: termos do pacote no itch.io

#### Loop de arrasto

- Arquivo: `assets/sound/sfx/object.drag_loop.mp3`
- Crédito: `Loop de arrasto criado com TunePocket Loop Maker`
- Fonte: https://tunepocket.com/audio-loop-maker/
- Licença: termos da plataforma TunePocket

#### iPhone câmera click

- Arquivo: `assets/sound/sfx/camera.click.wav`
- Crédito: `iPhone câmera click.wav por Nathan_Lomeli`
- Fonte: https://freesound.org/s/79190/
- Licença: [Sampling+ 1.0](https://creativecommons.org/licenses/sampling+/1.0/)

### Assets originais do Guardião da Cultura

A equipe do Guardião da Cultura produziu estes arquivos e os licencia sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A matriz do gameplate atribui os arquivos à equipe sem registro de origem.

- Crédito: `Guardião da Cultura — Labs de Games / 42 Rio — CC BY 4.0`
- Arquivos:
  - `assets/player/animations/climbing.png`, `carrying_north_walk.png`, `carrying_south_walk.png`, `carrying_south_idle.png`
  - `assets/data/levels/level_01/collectibles.json` e `npcs.json`, alterados no DesconfIA
  - `assets/misc/exclamation.png`, `questionmark-spritesheet.png`, `star.png`

### Atenção para uso comercial

#### Não liberado para uso comercial

O `ASSETS-LICENSE.md` do gameplate, §5, lista estes arquivos como não liberados para uso comercial.

- `assets/sound/sfx/camera.click.wav`. A licença Sampling+ não permite uso comercial do trecho sem transformação. O jogo toca o som em `front/src/game/systems/CollectibleSystem.ts` ao coletar um item.
- `hmmm.wav por agent vivid`, Sampling+. A matriz do gameplate não liga o crédito a nenhum arquivo. O som pode estar entre os `clue.inspect_*.mp3` do DesconfIA.

#### Licença não determinada

A matriz do gameplate marca estes arquivos como "Source unrecorded". Nenhuma licença foi registrada para eles.

- `assets/sound/sfx/clue.inspect_1.mp3` a `clue.inspect_7.mp3`
- `assets/sound/sfx/puzzle.succeed.ogg`, `puzzle.error.mp3`, `badge.unlock.mp3`, `star_sound.mp3`
- `assets/sound/sfx/player.footstep.ogg`, `player.climb.mp3`
- `assets/sound/sfx/magnifying.up.mp3`, `magnifying.down.mp3` e `placeholder.mp3`

Este arquivo fica fora de `front/public/assets/` e não aparece na matriz do gameplate:

- `front/public/images/etiqueta/icon-text-to-speech.svg`

`assets/maps/archive-mvp/INSTRUCTIONS.txt` e `assets/maps/office-mvp/INSTRUCTIONS.txt` são o leia-me padrão de exportação do editor Sprite Fusion. O jogo não carrega esses arquivos.

#### Termos da plataforma não conferidos

O gameplate registra estes arquivos sob termos de plataforma, sem texto de licença. Os termos para uso comercial não foram conferidos.

- `assets/sound/sfx/player.jump.wav`, `player.land.wav`, pacote de Leohpaz no itch.io
- `assets/sound/sfx/object.drag_loop.mp3`, TunePocket Loop Maker
