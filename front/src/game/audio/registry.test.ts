import { existsSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "../data/LevelConfig";
import { LEVEL_AUDIO_MANIFESTS } from "./registry";

describe("LEVEL_AUDIO_MANIFESTS", () => {
  it.each(
    Object.entries(LEVEL_AUDIO_MANIFESTS),
  )("%s belongs to a registered level", (id, manifest) => {
    expect(manifest.levelId).toBe(id);
    expect(LEVEL_REGISTRY[id]).toBeDefined();
  });

  it.each(
    Object.entries(LEVEL_AUDIO_MANIFESTS),
  )("%s points its music to a file in public/assets", (_id, manifest) => {
    if (!manifest.music) return;
    expect(
      existsSync(
        join(__dirname, "../../../public/assets", manifest.music.path),
      ),
    ).toBe(true);
  });

  it.each(
    Object.entries(LEVEL_AUDIO_MANIFESTS),
  )("%s points its boss music to a file in public/assets", (_id, manifest) => {
    if (!manifest.bossMusic) return;
    expect(
      existsSync(
        join(__dirname, "../../../public/assets", manifest.bossMusic.path),
      ),
    ).toBe(true);
  });

  it("plays level 1 and level 2 music and the boss music of level 2", () => {
    expect(LEVEL_AUDIO_MANIFESTS.level_01.music?.path).toBe(
      "sound/music/level1.mp3",
    );
    expect(LEVEL_AUDIO_MANIFESTS.level_02.music?.path).toBe(
      "sound/music/level2.mp3",
    );
    expect(LEVEL_AUDIO_MANIFESTS.level_02.bossMusic?.path).toBe(
      "sound/music/boss.mp3",
    );
  });

  it.each(
    Object.entries(LEVEL_AUDIO_MANIFESTS),
  )("%s points its sound effects to files in public/assets", (_id, manifest) => {
    const paths = (manifest.sfx ?? []).flatMap((sfx) =>
      "paths" in sfx ? sfx.paths : [sfx.path],
    );
    const missing = paths.filter(
      (path) => !existsSync(join(__dirname, "../../../public/assets", path)),
    );
    expect(missing).toEqual([]);
  });
});
