# Créditos dos assets herdados

Os arquivos listados aqui vieram do `Labs-de-Games/gameplate`, commit `8376df17`, e continuam em `front/public/`. Os caminhos abaixo partem dessa pasta. A licença MIT do gameplate cobre só o código-fonte. Os termos de cada asset estão no [`ASSETS-LICENSE.md`](https://github.com/Labs-de-Games/guardiao-da-cultura/blob/develop/ASSETS-LICENSE.md) do gameplate. A origem de cada arquivo está na [matriz de assets](https://github.com/Labs-de-Games/guardiao-da-cultura/blob/develop/docs/en/notes/oss/asset-matrix.md) do gameplate.

Cada arquivo abaixo foi comparado byte a byte com o gameplate. Os créditos seguem o texto do gameplate sem alteração.

Este arquivo deixa de existir quando o último asset herdado for substituído.

## Assets de terceiros

### Heavy object drop

- Arquivos: `assets/sound/sfx/object.drop_1.mp3` a `object.drop_5.mp3`
- Crédito: `Heavy object drop por mokasza`
- Fonte: https://freesound.org/s/810170/
- Licença: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

### Arrow keys

- Arquivo: `assets/misc/interactive_hint_key.png`
- Crédito: `arrow keys por b farias do Noun Project`
- Fonte: https://thenounproject.com/icon/arrow-keys-1100214/
- Licença: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

### 90 Retro Player Movement SFX

- Arquivos: `assets/sound/sfx/player.jump.wav`, `player.jump_2.mp3`, `player.land.wav`
- Crédito: `Pulo por Leohpaz`
- Fonte: https://leohpaz.itch.io/90-retro-player-movement-sfx
- Licença: termos do pacote no itch.io

### Loop de arrasto

- Arquivo: `assets/sound/sfx/object.drag_loop.mp3`
- Crédito: `Loop de arrasto criado com TunePocket Loop Maker`
- Fonte: https://tunepocket.com/audio-loop-maker/
- Licença: termos da plataforma TunePocket

### iPhone câmera click

- Arquivo: `assets/sound/sfx/camera.click.wav`
- Crédito: `iPhone câmera click.wav por Nathan_Lomeli`
- Fonte: https://freesound.org/s/79190/
- Licença: [Sampling+ 1.0](https://creativecommons.org/licenses/sampling+/1.0/)

## Assets originais do Guardião da Cultura

A equipe do Guardião da Cultura produziu estes arquivos e os licencia sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). A matriz do gameplate atribui os arquivos à equipe sem registro de origem.

- Crédito: `Guardião da Cultura — Labs de Games / 42 Rio — CC BY 4.0`
- Arquivos:
  - `assets/player/animations/`, 22 arquivos
  - `assets/npcs/04_npc_female/`, 18 arquivos
  - `assets/maps/museum-mvp/spritesheet.png`
  - `assets/maps/museum-mvp/map.json`, alterado no ISS
  - `assets/data/levels/level_01/collectibles.json` e `npcs.json`, alterados no ISS
  - `assets/misc/exclamation.png`, `placeholder-spritesheet.png`, `questionmark-spritesheet.png`, `star.png`
  - `assets/ui/backpack.png`, `assets/ui/tts-icon.png` e os 6 arquivos de `assets/ui/stars/`

## Atenção para uso comercial

### Não liberado para uso comercial

O `ASSETS-LICENSE.md` do gameplate, §5, lista estes arquivos como não liberados para uso comercial.

- `assets/sound/sfx/camera.click.wav`. A licença Sampling+ não permite uso comercial do trecho sem transformação. O jogo toca o som em `front/src/game/systems/CollectibleSystem.ts` ao coletar um item.
- `hmmm.wav por agent vivid`, Sampling+. A matriz do gameplate não liga o crédito a nenhum arquivo. O som pode estar entre os `clue.inspect_*.mp3` do ISS.

### Licença não determinada

A matriz do gameplate marca estes arquivos como "Source unrecorded". Nenhuma licença foi registrada para eles.

- `assets/sound/sfx/clue.inspect_1.mp3` a `clue.inspect_7.mp3`
- `assets/sound/sfx/puzzle.succeed.ogg`, `puzzle.error.mp3`, `quiz.right.mp3`, `quiz.wrong.mp3`, `badge.unlock.mp3`, `star_sound.mp3`
- `assets/sound/sfx/player.footstep.ogg`, `player.climb.mp3`
- `assets/sound/error.mp3`, `magnifying_up.mp3`, `magnifying_down.mp3`
- `assets/sound/sfx/magnifying.up.mp3`, `magnifying.down.mp3` e `placeholder.mp3`. São cópias idênticas de `magnifying_up.mp3` e `magnifying_down.mp3`.
- `assets/sound/succeed.ogg`. O gameplate credita o arquivo como "Josefina por Quincas Moreira", CC0, sem confirmar a ligação. O arquivo é idêntico a `puzzle.succeed.ogg`, que não tem origem registrada.

Estes arquivos ficam fora de `front/public/assets/` e não aparecem na matriz do gameplate:

- `front/public/favicon.ico`
- `front/public/images/etiqueta/icon-text-to-speech.svg`

`assets/maps/museum-mvp/INSTRUCTIONS.txt` é o leia-me padrão de exportação do editor Sprite Fusion. O jogo não carrega o arquivo.

### Termos da plataforma não conferidos

O gameplate registra estes arquivos sob termos de plataforma, sem texto de licença. Os termos para uso comercial não foram conferidos.

- `assets/sound/sfx/player.jump.wav`, `player.jump_2.mp3`, `player.land.wav`, pacote de Leohpaz no itch.io
- `assets/sound/sfx/object.drag_loop.mp3`, TunePocket Loop Maker
